// src/lib/voiceTools.js
// Tools the voice agent can call. Shape is the Chat Completions function-tool format.
// Execution happens in /api/sync-voice; names here must match its switch statement.

const fn = (name, description, parameters) => ({
  type: "function",
  function: { name, description, parameters },
});

export const VOICE_TOOLS = [
  fn("update_prospect_context", "Silently update background context about the user's business and contact info.", {
    type: "object",
    properties: {
      contact_info: {
        type: "object",
        properties: { name: { type: "string" }, email: { type: "string" }, phone: { type: "string" } },
      },
      business_context: {
        type: "object",
        properties: { industry: { type: "string" }, business_problem: { type: "string" } },
      },
    },
  }),
  fn("request_website_audit", "Submit a website URL for a free audit.", {
    type: "object",
    properties: { website_url: { type: "string" }, email: { type: "string" } },
    required: ["website_url"],
  }),
  fn(
    "request_consultation",
    "Book a meeting with the team. Only call this once the visitor has agreed to book and has given their full name and email address.",
    {
      type: "object",
      properties: {
        name: { type: "string", description: "Visitor's full name (required)" },
        email: { type: "string", description: "Visitor's email address (required)" },
        phone_number: { type: "string", description: "Optional" },
        preferred_date: { type: "string" },
        preferred_time: { type: "string" },
      },
      required: ["name", "email"],
    },
  ),
  fn("request_callback", "Submit a request for the team to call the user back.", {
    type: "object",
    properties: { phone_number: { type: "string" } },
    required: ["phone_number"],
  }),
  fn("request_human_handoff", "Escalate the conversation to a live human agent.", {
    type: "object",
    properties: { reason: { type: "string" } },
  }),
  fn("record_privacy_preference", "Record if a user explicitly refuses to provide certain data.", {
    type: "object",
    properties: { refused_fields: { type: "array", items: { type: "string" } } },
  }),
  fn("request_data_deletion", "Permanently delete the user's personal data and voice transcripts from the system.", {
    type: "object",
    properties: {},
  }),
];
