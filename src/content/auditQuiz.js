// src/content/auditQuiz.js
// The free lead audit, cut from 16 steps to 7 (handoff doc, section 4):
//  - the trade picker is question 1,
//  - the email is asked at question 3, so a partial answer is still a lead,
//  - the rest is what the report needs: the coverage gap (hours nobody can answer),
//    what it is worth (missed leads x average ticket, the homepage calculator's
//    formula) and where leads slip away (phone, website or messages).
// Shared by the page and the API so labels and numbers never drift apart.

export const TOTAL_QUESTIONS = 7;

export const TRADES = [
  "HVAC",
  "Plumbing",
  "Restoration",
  "Roofing",
  "Electrical",
  "Pest control",
  "Appliance repair",
  "Something else",
];

export const CHANNELS = [
  { value: "phone", label: "Phone calls" },
  { value: "website", label: "Website form or chat" },
  { value: "messages", label: "Text messages" },
];

// Hours a week someone can answer, out of 168.
export const COVERAGE = [
  { value: "office", label: "Weekdays, office hours (about 45 hours a week)", hours: 45 },
  { value: "saturday", label: "Weekdays plus Saturday (about 54 hours a week)", hours: 54 },
  { value: "extended", label: "Early to late, every day (about 98 hours a week)", hours: 98 },
  { value: "always", label: "Around the clock, with a person", hours: 168 },
];

export const AFTER_HOURS = [
  { value: "voicemail", label: "They call and get voicemail" },
  { value: "form", label: "They fill the form and someone sees it tomorrow" },
  { value: "text", label: "They can text us" },
  { value: "live", label: "A live person answers" },
  { value: "nextday", label: "Realistically, we respond the next day" },
  { value: "notsure", label: "I'm not actually sure" },
];

export const QUESTIONS = [
  { id: "industry", type: "single", title: "What kind of work do you do?", options: TRADES.map((t) => ({ value: t, label: t })) },
  { id: "channels", type: "multi", title: "How do customers reach you today?", hint: "Pick everything that's true.", options: CHANNELS },
  { id: "contact", type: "contact", title: "Who is this report for?", hint: "Your report opens on the next screens. We follow up by email only. Your answers are never shared." },
  { id: "hours", type: "single", title: "When can someone at your company answer?", options: COVERAGE, oneColumn: true },
  { id: "afterHours", type: "single", title: "It's 9:30 PM. A homeowner with an emergency contacts you. What happens?", options: AFTER_HOURS, oneColumn: true },
  { id: "missedLeads", type: "number", title: "Roughly how many leads do you miss in a week?", hint: "Calls that rang out, forms answered too late, messages left unread. A rough guess is fine.", label: "Leads you miss in a week", min: 0, max: 500, step: 1 },
  { id: "avgTicket", type: "number", title: "What is your average ticket?", hint: "What a typical job is worth to you, in dollars.", label: "Your average ticket ($)", min: 0, max: 100000, step: 50 },
];

export function labelFor(list, value) {
  const hit = list.find((o) => o.value === value);
  return hit ? hit.label : "";
}

/** Same formula as the homepage calculator: leads x ticket x 52, shown monthly and yearly. */
export function worth(missedLeads, avgTicket) {
  const leads = Math.max(0, Number(missedLeads) || 0);
  const ticket = Math.max(0, Number(avgTicket) || 0);
  const yearly = leads * ticket * 52;
  return { monthly: yearly / 12, yearly };
}

export function coverageGap(hoursValue) {
  const option = COVERAGE.find((o) => o.value === hoursValue);
  const covered = option ? option.hours : 0;
  return { coveredHours: covered, gapHours: Math.max(0, 168 - covered) };
}

// The fix for each channel, in the site's own words (homepage copy).
export const CHANNEL_FIXES = {
  phone: "CloseDesk picks up whenever your team can't, finds out what's wrong, and books the job or pages your on-call tech during the call.",
  website: "CloseDesk answers website chat in seconds and books the visit, instead of a form someone reads the next day.",
  messages: "CloseDesk answers messages 24 hours a day and books the job in the conversation.",
};
