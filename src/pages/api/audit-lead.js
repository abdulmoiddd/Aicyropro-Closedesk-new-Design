// src/pages/api/audit-lead.js
// Free lead audit: the visitor becomes a lead at question 3 (handoff doc, section 4).
//
// POST { action: "create", name, company, email, answers }
//   -> { success, leadId, token }   lead saved in Pulse + team notified
// POST { action: "update", leadId, token, answers }
//   -> { success }                  later answers added to the same lead
import { withApiLogger } from "../../lib/apiMiddleware";
import { validateRequestMethod, validateRequestBodySize } from "../../lib/publicEndpointGuard";
import { checkRateLimit, recordFailedAttempt, getClientIp } from "../../lib/persistentRateLimiter";
import { sanitizeFirebaseKey } from "../../lib/sanitizer";
import {
  clean,
  EMAIL_REGEX,
  newLeadId,
  leadToken,
  verifyLeadToken,
  saveLead,
  notifyTeam,
  forwardToCrmWebhook,
} from "../../lib/leadDelivery";
import { sanitizeAuditAnswers, describeAnswers, answeredCount } from "../../lib/auditAnswers";

export const config = { api: { bodyParser: { sizeLimit: "8kb" } } };

const RATE_OPTIONS = { maxAttempts: 8, windowMs: 10 * 60 * 1000, lockoutMs: 10 * 60 * 1000 };

async function handleCreate(req, res, apiLogger, body) {
  const rateKey = `audit_lead_${getClientIp(req)}`;
  const rate = await checkRateLimit(rateKey, RATE_OPTIONS);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfter || 60));
    return res.status(429).json({ success: false, error: "Too many requests from this connection. Please wait a few minutes.", code: "RATE_LIMIT_EXCEEDED" });
  }

  const name = clean(body.name, 80);
  const company = clean(body.company, 120);
  const email = clean(body.email, 160).toLowerCase();
  const errors = {};
  if (!name) errors.name = "Please enter your name.";
  if (!company) errors.company = "Please enter your company.";
  if (!EMAIL_REGEX.test(email)) errors.email = "Please enter a valid email.";
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors, code: "INVALID_PAYLOAD" });

  await recordFailedAttempt(rateKey, RATE_OPTIONS).catch(() => {});

  const answers = sanitizeAuditAnswers(body.answers);
  const leadId = newLeadId("audit");
  const now = new Date().toISOString();
  const lead = {
    name,
    email,
    business_name: company,
    business_type: answers.industry || null,
    service_requested: "Free lead audit",
    lead_source: "Free lead audit",
    source_page: "/free-website-audit",
    booking_status: "Audit started",
    requested_action: "Free lead audit",
    lead_score: "Medium",
    audit_answers: answers,
    audit_step: answeredCount(answers),
    conversation_summary: `Started the free lead audit. ${describeAnswers(answers)}`.trim(),
    timestamp: now,
    conversation_started_at: now,
  };

  try {
    await saveLead(leadId, lead);
  } catch (err) {
    apiLogger.error("lead_lifecycle", "audit_lead_save_failed", { error: err, context: { lead_id: leadId } });
    return res.status(502).json({ success: false, error: "We could not save your details. Please try again.", code: "PERSISTENCE_FAILED" });
  }

  notifyTeam(
    "New lead: free lead audit",
    `${name} from ${company} (${email}) started the free lead audit. ${describeAnswers(answers)}`,
    { ...lead, lead_id: leadId }
  ).catch((err) => apiLogger.warn("notification", "audit_lead_alert_failed", { error: err }));
  forwardToCrmWebhook({ type: "free_lead_audit_started", lead_id: leadId, ...lead }).catch(() => {});

  apiLogger.info("lead_lifecycle", "audit_lead_created", { context: { lead_id: leadId } });
  return res.status(200).json({ success: true, leadId, token: leadToken(leadId) });
}

async function handleUpdate(req, res, apiLogger, body) {
  const leadId = sanitizeFirebaseKey(body.leadId, "invalid");
  if (!verifyLeadToken(leadId, body.token)) {
    return res.status(403).json({ success: false, error: "Lead reference is not valid.", code: "FORBIDDEN" });
  }
  const answers = sanitizeAuditAnswers(body.answers);
  try {
    await saveLead(leadId, {
      audit_answers: answers,
      audit_step: answeredCount(answers),
      conversation_summary: `Free lead audit in progress. ${describeAnswers(answers)}`.trim(),
    });
  } catch (err) {
    apiLogger.warn("lead_lifecycle", "audit_lead_update_failed", { error: err, context: { lead_id: leadId } });
    return res.status(502).json({ success: false, code: "PERSISTENCE_FAILED" });
  }
  return res.status(200).json({ success: true });
}

async function handler(req, res, apiLogger) {
  if (!validateRequestMethod(req, res, ["POST"])) return;
  if (!validateRequestBodySize(req, res, 8192)) return;
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : null;
  if (!body) return res.status(400).json({ success: false, error: "Request body must be a JSON object.", code: "INVALID_PAYLOAD" });

  if (body.action === "update") return handleUpdate(req, res, apiLogger, body);
  return handleCreate(req, res, apiLogger, body);
}

export default withApiLogger(handler, "AuditLead-API");
