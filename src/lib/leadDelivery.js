// src/lib/leadDelivery.js
// Server-only. Delivers website form leads (free lead audit, private offer form) to:
//  1. Pulse, the CRM: leads/{leadId}, the same collection the chatbot writes and the
//     dashboard reads, so every form lead appears in Pulse next to chat leads.
//  2. The team: an email_alerts entry, sent by the sendEmailAlert Cloud Function
//     (functions/index.js) to the address set in Pulse notification settings.
//  3. Optionally an external CRM or calendar tool: if CRM_WEBHOOK_URL is set, the lead
//     is POSTed there as JSON (for example a Make or Zapier hook into HubSpot).
import crypto from "crypto";
import { ref, push } from "firebase/database";
import { db } from "./firebase";
import { safeDbSet, safeDbUpdate } from "./safeDb";
import { sanitizeFirebasePayload, sanitizeFirebaseKey, stripCrlf } from "./sanitizer";

export const clean = (value, max = 200) => stripCrlf(String(value ?? "")).trim().slice(0, max);
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function newLeadId(prefix) {
  return sanitizeFirebaseKey(`${prefix}_${Date.now()}_${crypto.randomBytes(5).toString("hex")}`, "lead");
}

// Lets the browser that created a lead add later answers to it, without read access.
let fallbackSecret = null;
function tokenSecret() {
  const secret = process.env.SESSION_SECRET || process.env.CRON_SECRET;
  if (secret) return secret;
  if (!fallbackSecret) fallbackSecret = crypto.randomBytes(32).toString("hex");
  return fallbackSecret;
}

export function leadToken(leadId) {
  return crypto.createHmac("sha256", tokenSecret()).update(`lead:${leadId}`).digest("hex");
}

export function verifyLeadToken(leadId, token) {
  if (!leadId || !token || typeof token !== "string") return false;
  const expected = Buffer.from(leadToken(leadId), "hex");
  const given = Buffer.from(token.replace(/[^a-f0-9]/gi, ""), "hex");
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

/** Creates or updates leads/{leadId} in Pulse. */
export async function saveLead(leadId, fields) {
  const now = new Date().toISOString();
  const record = sanitizeFirebasePayload({
    ...fields,
    firebaseId: leadId,
    tenant_id: "default",
    last_interaction_at: now,
  });
  await safeDbUpdate(ref(db, `leads/${leadId}`), record, 4000);
}

/** Queues the team notification email (processed by functions/index.js). */
export async function notifyTeam(title, message, leadData) {
  const lead = { ...leadData };
  Object.keys(lead).forEach((k) => {
    if (lead[k] === "" || lead[k] === undefined) lead[k] = null;
  });
  await safeDbSet(
    push(ref(db, "email_alerts")),
    sanitizeFirebasePayload({
      title,
      message,
      event_type: "end",
      timestamp: new Date().toISOString(),
      lead_data: lead,
      status: "pending",
    }),
    4000
  );
}

/** Optional: forward to an external CRM / calendar hook. Never throws. */
export async function forwardToCrmWebhook(payload) {
  const url = process.env.CRM_WEBHOOK_URL;
  if (!url) return { skipped: true };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err?.message };
  } finally {
    clearTimeout(timer);
  }
}
