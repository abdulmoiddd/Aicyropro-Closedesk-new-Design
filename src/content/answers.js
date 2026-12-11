// src/content/answers.js
// Answer-first copy for AI answer engines (AEO/GEO) and voice assistants.
//
// FORMAT RULES (keep them when you edit):
//  - The question is phrased the way a buyer types or says it.
//  - The first sentence answers it on its own and names "CloseDesk", so it still
//    makes sense when an engine quotes that sentence alone.
//  - 40 to 60 words per answer. Facts only from the site and the owner's settings;
//    never invent a number (handoff doc rule). Pricing figures appear only when the
//    founder has confirmed them (settings: pricing.confirmed).
//
// Shared by the homepage FAQ, /closedesk-vs-answering-service and /llms.txt, so the
// same fact is worded the same way everywhere.
import { BRAND } from "@/config/brand";

// "HVAC, plumbing, restoration, ... and appliance repair"
const TRADE_WORDS = BRAND.trades.map((t) => (t === "HVAC" ? t : t.toLowerCase()));
const TRADES_TEXT = `${TRADE_WORDS.slice(0, -1).join(", ")} and ${TRADE_WORDS[TRADE_WORDS.length - 1]}`;

/** Pricing answer, with figures only once the founder confirmed them. */
function pricingAnswer(pricing) {
  if (pricing && pricing.confirmed && pricing.monthly && pricing.build) {
    return `CloseDesk costs ${pricing.monthly} a month plus a one-time ${pricing.build} build, with no per-lead fees. That covers phone, website chat and messaging answered 24 hours a day, calendar and software connections, the Pulse dashboard and 60 days of hands-on tuning. Your exact rate depends on your trade and call volume and is confirmed before you commit.`;
  }
  return "CloseDesk is one monthly rate plus a one-time setup fee, with no per-lead fees, so you never pay more because it worked. The rate covers phone, website chat and messaging answered 24 hours a day, calendar and software connections, the Pulse dashboard and 60 days of tuning. Your exact rate depends on your trade and call volume.";
}

function setupAnswer(daysToLive) {
  const base =
    "Aicyro does the setup for you. Your part is one call about your services, hours, service area, on-call rotation and what CloseDesk may and may not say. We build and connect your phone line, website, messaging, calendar and software, test it on your real scenarios, go live once you sign off, then review conversations with you for 60 days.";
  return daysToLive != null ? `${base} It goes live ${daysToLive} days after your kickoff call.` : base;
}

/**
 * The core buyer questions, answer first.
 * @param {{ pricing?: object, daysToLive?: number|null }} facts  owner settings slice
 * @returns {Array<[string, string]>} [question, answer]
 */
export function coreAnswers({ pricing, daysToLive } = {}) {
  return [
    [
      "What is CloseDesk?",
      "CloseDesk is an AI booking desk for US home-service companies, built and run by Aicyro. It answers your phone, website chat and messages whenever your team can't pick up, finds out what the customer needs and how urgent it is, then books the job on your calendar or pages your on-call technician in the same conversation.",
    ],
    [
      "How does CloseDesk work?",
      "You choose when CloseDesk answers: after hours, as overflow when your lines are busy, or on every call. It greets the customer in your company's name, asks about the issue, urgency and address, and follows only the rules you approved. Then it books the visit or pages the on-call tech, and logs the conversation in your Pulse dashboard.",
    ],
    ["How much does CloseDesk cost?", pricingAnswer(pricing)],
    [
      "How is CloseDesk different from an answering service?",
      "An answering service usually takes a message so you can call the customer back later, often after they have hired someone else. CloseDesk answers in seconds on phone, website chat and messaging, qualifies the job by issue, urgency and location, and books the visit or pages your on-call tech while the customer is still in the conversation.",
    ],
    [
      "Which businesses is CloseDesk for?",
      `CloseDesk is built for US home-service companies that get urgent calls, including ${TRADES_TEXT}. It fits best when leads already come in but some go unanswered at night, at lunch or on your busiest days. It is not a fit if you have no leads yet, or if your crews can't take more jobs.`,
    ],
    ["What does it take to set up CloseDesk?", setupAnswer(daysToLive)],
    [
      "Who built CloseDesk?",
      `CloseDesk is built and run by Aicyro Solutions, a software and AI company in Islamabad, Pakistan, that works only with US home-service companies. ${BRAND.founder.name} is the founder of Aicyro. Aicyro does the setup for each client and reviews CloseDesk's conversations with the client for 60 days after go-live.`,
    ],
  ];
}

/**
 * One self-contained passage (about 145 words) that defines CloseDesk end to end.
 * Written to be quoted whole by an AI engine. Used by /llms-full.txt.
 */
export const OVERVIEW_PASSAGE =
  "CloseDesk is an AI booking desk for US home-service companies, built and run by Aicyro. It answers your phone, website chat and messaging apps whenever your team can't pick up: after hours, as overflow when lines are busy, or on every call. It greets the customer in your company's name, asks about the issue, urgency and address, and follows only the rules you approved. It does not quote prices or promise arrival times on its own, and it says it is an AI if asked. Then it either books the visit on your calendar or pages your on-call technician with the job details, and logs every conversation in your Pulse dashboard. Aicyro does the setup after one call about your services, hours, service area and on-call rotation, then reviews conversations with you for 60 days. You keep your CRM and your office team, and you own every lead, transcript and booking.";

/** FAQPage JSON-LD node from [question, answer] pairs. */
export function faqSchema(id, pairs) {
  return {
    "@type": "FAQPage",
    "@id": id,
    mainEntity: pairs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
