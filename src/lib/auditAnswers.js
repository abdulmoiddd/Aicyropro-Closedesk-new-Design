// src/lib/auditAnswers.js
// Server-side cleaning and wording of free lead audit answers.
import { TRADES, CHANNELS, COVERAGE, AFTER_HOURS, labelFor } from "../content/auditQuiz";

/** Keeps only known answers, in known shapes. */
export function sanitizeAuditAnswers(raw = {}) {
  const a = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = {};
  if (TRADES.includes(a.industry)) out.industry = a.industry;
  if (Array.isArray(a.channels)) {
    const ok = a.channels.filter((c) => CHANNELS.some((o) => o.value === c));
    if (ok.length) out.channels = [...new Set(ok)];
  }
  if (COVERAGE.some((o) => o.value === a.hours)) out.hours = a.hours;
  if (AFTER_HOURS.some((o) => o.value === a.afterHours)) out.afterHours = a.afterHours;
  const missed = Number(a.missedLeads);
  if (a.missedLeads !== "" && a.missedLeads != null && Number.isFinite(missed)) out.missedLeads = Math.min(500, Math.max(0, Math.round(missed)));
  const ticket = Number(a.avgTicket);
  if (a.avgTicket !== "" && a.avgTicket != null && Number.isFinite(ticket)) out.avgTicket = Math.min(100000, Math.max(0, Math.round(ticket)));
  return out;
}

export function describeAnswers(answers) {
  const parts = [];
  if (answers.industry) parts.push(`Trade: ${answers.industry}`);
  if (answers.channels) parts.push(`Reached by: ${answers.channels.map((c) => labelFor(CHANNELS, c)).join(", ")}`);
  if (answers.hours) parts.push(`Answering hours: ${labelFor(COVERAGE, answers.hours)}`);
  if (answers.afterHours) parts.push(`9:30 PM emergency: ${labelFor(AFTER_HOURS, answers.afterHours)}`);
  if (answers.missedLeads != null) parts.push(`Leads missed per week: ${answers.missedLeads}`);
  if (answers.avgTicket != null) parts.push(`Average ticket: $${answers.avgTicket}`);
  return parts.join(". ");
}

export function answeredCount(answers) {
  // Question 3 (contact) is always answered once a lead exists.
  return 1 + ["industry", "channels", "hours", "afterHours", "missedLeads", "avgTicket"].filter((k) => answers[k] != null).length;
}
