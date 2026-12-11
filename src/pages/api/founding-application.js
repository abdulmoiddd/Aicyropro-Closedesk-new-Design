// src/pages/api/founding-application.js
// Private offer form (/founding25). Handoff doc, section 4: four fields only (name,
// company, phone, trade), delivered to the CRM (Pulse leads) with a notification to
// the team, and a real confirmation for the visitor.
//
// POST { name, company, phone, trade } -> { success, firstName }
import { withApiLogger } from "../../lib/apiMiddleware";
import { validateRequestMethod, validateRequestBodySize } from "../../lib/publicEndpointGuard";
import { checkRateLimit, recordFailedAttempt, getClientIp } from "../../lib/persistentRateLimiter";
import { clean, newLeadId, saveLead, notifyTeam, forwardToCrmWebhook } from "../../lib/leadDelivery";

export const config = { api: { bodyParser: { sizeLimit: "4kb" } } };

export const FOUNDING_TRADES = ["HVAC", "Plumbing", "Restoration", "Roofing", "Electrical", "Other"];
const RATE_OPTIONS = { maxAttempts: 5, windowMs: 10 * 60 * 1000, lockoutMs: 10 * 60 * 1000 };

function validate(body) {
  const data = {
    name: clean(body.name, 80),
    company: clean(body.company, 120),
    phone: clean(body.phone, 40),
    trade: clean(body.trade, 40),
  };
  const errors = {};
  if (!data.name) errors.name = "Please enter your name.";
  if (!data.company) errors.company = "Please enter your company.";
  const digits = data.phone.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15 || !/^[\d\s()+.-]+$/.test(data.phone)) errors.phone = "Please enter a valid phone number.";
  if (!FOUNDING_TRADES.includes(data.trade)) errors.trade = "Please pick your trade.";
  return { data, errors };
}

async function handler(req, res, apiLogger) {
  if (!validateRequestMethod(req, res, ["POST"])) return;
  if (!validateRequestBodySize(req, res, 4096)) return;
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : null;
  if (!body) return res.status(400).json({ success: false, error: "Request body must be a JSON object.", code: "INVALID_PAYLOAD" });

  const rateKey = `founding_app_${getClientIp(req)}`;
  const rate = await checkRateLimit(rateKey, RATE_OPTIONS);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfter || 60));
    return res.status(429).json({ success: false, error: "Too many requests from this connection. Please wait a few minutes.", code: "RATE_LIMIT_EXCEEDED" });
  }

  const { data, errors } = validate(body);
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors, code: "INVALID_PAYLOAD" });
  await recordFailedAttempt(rateKey, RATE_OPTIONS).catch(() => {});

  const leadId = newLeadId("founding");
  const now = new Date().toISOString();
  const lead = {
    name: data.name,
    phone: data.phone,
    business_name: data.company,
    business_type: data.trade,
    service_requested: "Founding client spot",
    lead_source: "Founding 25 page",
    source_page: "/founding25",
    booking_status: "Callback Requested",
    requested_action: "Callback Requested",
    lead_score: "High",
    conversation_summary: `${data.name} from ${data.company} (${data.trade}) asked to claim a founding client spot. Call within one business day, in their business hours.`,
    timestamp: now,
    conversation_started_at: now,
  };

  try {
    await saveLead(leadId, lead);
  } catch (err) {
    apiLogger.error("lead_lifecycle", "founding_application_save_failed", { error: err, context: { lead_id: leadId } });
    return res.status(502).json({ success: false, error: "We could not send your request. Please try again.", code: "PERSISTENCE_FAILED" });
  }

  try {
    await notifyTeam(
      "New founding client request: Callback within one business day",
      `${data.name} from ${data.company} (${data.trade}) wants a founding client spot. Phone: ${data.phone}.`,
      { ...lead, lead_id: leadId }
    );
  } catch (err) {
    apiLogger.warn("notification", "founding_alert_failed", { error: err, context: { lead_id: leadId } });
  }
  forwardToCrmWebhook({ type: "founding_client_request", lead_id: leadId, ...lead }).catch(() => {});

  apiLogger.info("lead_lifecycle", "founding_application_received", { context: { lead_id: leadId, trade: data.trade } });
  return res.status(200).json({ success: true, firstName: data.name.split(" ")[0] });
}

export default withApiLogger(handler, "FoundingApplication-API");
