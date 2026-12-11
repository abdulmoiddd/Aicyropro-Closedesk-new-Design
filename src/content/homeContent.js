// src/content/homeContent.js
// Editable homepage content (handoff doc, section 4 "Wiring").
//
// SCRIPTS: the demo conversations. Edit the text here, one entry per channel.
//   msgs:   [who, text]  who = "us" (CloseDesk) or "them" (the customer)
//   fields: [label, value, isKey]  isKey highlights the outcome row
// Rules (section 5): keep the "sample" captions, keep phone numbers masked in the
// form (817) •••-••42.
export const SCRIPTS = {
  phone: {
    kind: "call", label: "Phone call", time: "1:03 AM", num: "(817) •••-••42", them: "Caller",
    job: "Burst pipe", pill: "Emergency", note: "Sample call. Not a real customer.",
    msgs: [
      ["us", "Thanks for calling. This is the after-hours assistant. What's going on?"],
      ["them", "A pipe burst under the bathroom. Water's coming through the ceiling."],
      ["us", "Okay. Is the water still running right now?"],
      ["them", "Yes."],
      ["us", "I'm paging our on-call plumber now. What's the address?"],
      ["them", "412 Alder Court, Arlington."],
    ],
    fields: [
      ["Caller", "Marcus T."],
      ["Phone", "(817) •••-••42"],
      ["Address", "412 Alder Ct, Arlington, TX"],
      ["Issue", "Burst pipe, active leak through ceiling"],
      ["Outcome", "On-call tech paged", true],
      ["Team", "Job details texted, 1:05 AM"],
    ],
  },
  chat: {
    kind: "chat", label: "Website chat", time: "9:47 PM", them: "Visitor",
    job: "Drain backup", pill: "Tonight", note: "Sample chat. Not a real customer.",
    msgs: [
      ["them", "Sink is backing up into the dishwasher, can someone come tonight?"],
      ["us", "Yes, we have a plumber on call. Is water spilling onto the floor, or staying in the sink?"],
      ["them", "Staying in the sink for now."],
      ["us", "Good. I can send someone tonight at the after-hours rate, or book 8:00 AM. Which works?"],
      ["them", "Tonight."],
    ],
    fields: [
      ["Name", "Dana R."],
      ["Phone", "(817) •••-••19"],
      ["Address", "Fort Worth, TX"],
      ["Issue", "Kitchen drain backing up, contained"],
      ["Outcome", "Visit booked, tonight", true],
      ["Team", "Added to your calendar"],
    ],
  },
};

export const CHANNELS = ["phone", "chat"];

// TICKETS: the lost-day section. Edit times, messages and values here; the total,
// the clock and the summary rows rebuild from this list. Values are typical repair
// prices, not client data: do not raise them. (These four add up to $2,390.)
// progress: how far along the day's bar this ticket sits (0 to 1).
export const TICKETS = [
  { time: "12:40 PM", job: "Leaking tank", value: 850, progress: 0.05, msg: "“Water heater is leaking in the garage. Can someone come today?” Office was at lunch." },
  { time: "2:15 PM", via: "Phone call", job: "AC not cooling", value: 740, progress: 0.15, msg: "All three lines busy. Held for 40 seconds, then hung up." },
  { time: "9:47 PM", via: "Website form", job: "Drain backup", value: 300, progress: 0.5, msg: "“Sink is backing up into the dishwasher, can someone come tonight?”" },
  { time: "1:03 AM", via: "Phone call", job: "Burst pipe", value: 500, progress: 0.7, msg: "Pipe burst under the bathroom. Rang six times. Hung up." },
];

export function money(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}
