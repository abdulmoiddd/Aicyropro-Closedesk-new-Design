// src/lib/alertRules.js
// Which log entries raise a smart alert. Kept apart from alertManager (which needs
// Firebase) so the logger can decide without loading Firebase into public pages.
export const CRITICAL_EVENTS = [
  "lead_routing_failed",
  "booking_failed",
  "chatbot_engine_failure",
  "voice_service_unavailable",
  "database_unavailable",
  "cross_tenant_access_attempt"
];

export function isCriticalLog(level, eventType, eventName) {
  return level === "CRITICAL" || CRITICAL_EVENTS.includes(eventName) || eventType === "security_audit";
}
