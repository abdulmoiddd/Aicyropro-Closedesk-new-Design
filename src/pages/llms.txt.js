// /llms.txt: a plain-Markdown summary of the site for AI systems (llmstxt.org format:
// H1 name, blockquote summary, details, then H2 lists of links).
//
// Generated per request from the owner settings (settings/site_public, cached a minute),
// so it never states a price, guarantee or go-live time the founder hasn't confirmed.
// Add a link here when you add a public page (and to the sitemap).
import { SITE_URL } from "../components/Essential/Seo";
import { BRAND } from "@/config/brand";
import { coreAnswers } from "@/content/answers";
import { getSiteSettingsCached } from "@/config/siteSettings";

function buildLlmsTxt(settings) {
  const s = settings || {};
  const pricing = s.pricing && s.pricing.confirmed ? s.pricing : { confirmed: false };
  const integrations = Array.isArray(s.integrations) ? s.integrations : [];
  const answers = coreAnswers({ pricing, daysToLive: s.daysToLive ?? null });

  const facts = [
    `Product: ${BRAND.product}, made by ${BRAND.legalName} (${BRAND.companySite}). Dashboard: ${BRAND.dashboard}.`,
    `Category: ${BRAND.category}.`,
    `For: ${BRAND.audience}, including ${BRAND.trades.join(", ")}.`,
    "Channels answered: phone calls, website chat and messaging apps.",
    "Coverage modes: after hours (nights, weekends, holidays), overflow (staff answer first; CloseDesk takes what they can't), or every call.",
    "Outcome of a conversation: the job is booked on the company's calendar, or the on-call technician is paged with the job details.",
    "Safety: it uses only information the company approved, does not quote prices or promise arrival times on its own, says it is an AI if asked, and logs every conversation.",
    "It does not replace the company's CRM, field-service software or office staff.",
    "Ownership: the company owns every lead, transcript and booking, in writing.",
    "Pricing model: one monthly rate plus a one-time build, no per-lead fees." +
      (pricing.confirmed ? ` Monthly: ${pricing.monthly}. Build: ${pricing.build}.` : ""),
    "Setup: done for the client by Aicyro after one call, then 60 days of hands-on tuning." +
      (s.daysToLive != null ? ` Live ${s.daysToLive} days after the kickoff call.` : ""),
    integrations.length ? `Works with: ${integrations.join(", ")}.` : null,
    s.guarantee && s.guarantee.leads != null
      ? `Guarantee: if CloseDesk captures fewer than ${s.guarantee.leads} leads in the first 30 days, the first month is free.`
      : null,
    `Team: ${BRAND.legalName}, a software and AI company based in ${BRAND.teamLocation}. The CloseDesk team works only with US home-service companies.`,
    "Not a fit for: businesses with no incoming leads, nothing urgent, or crews that can't take more jobs.",
    BRAND.contactEmail ? `Contact: ${BRAND.contactEmail}` : null,
  ].filter(Boolean);

  return [
    `# ${BRAND.siteName}`,
    "",
    `> ${BRAND.oneLiner}`,
    "",
    "## Key facts",
    "",
    ...facts.map((f) => `- ${f}`),
    "",
    "## Common questions",
    "",
    ...answers.flatMap(([q, a]) => [`### ${q}`, "", a, ""]),
    "## Pages",
    "",
    `- [Home](${SITE_URL}/): what CloseDesk does, coverage modes, a sample call and chat, setup steps, pricing model and FAQ`,
    `- [CloseDesk vs. an answering service](${SITE_URL}/closedesk-vs-answering-service): side-by-side comparison and when each one fits`,
    `- [Free lead audit](${SITE_URL}/free-website-audit): 7 questions, about 90 seconds, a PDF report of what unanswered leads cost a business`,
    `- [AI answering service for plumbers](${SITE_URL}/ai-answering-service-for-plumbers): what happens to a plumbing call nobody can pick up, and what CloseDesk does with it`,
    `- [About CloseDesk and Aicyro](${SITE_URL}/about): who builds and runs CloseDesk, who it is for, and how to reach us`,
    "",
    "## Optional",
    "",
    `- [Full text of this site](${SITE_URL}/llms-full.txt): the overview, every question and answer, and the comparison table in one file`,
    `- [${BRAND.legalName}](${BRAND.companySite}): the company behind CloseDesk`,
    "",
    "## Policies",
    "",
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Terms of use](${SITE_URL}/terms)`,
    `- [Cookie policy](${SITE_URL}/cookie)`,
    "",
    ...(BRAND.sameAs.length ? ["## Official profiles", "", ...BRAND.sameAs.map((u) => `- [LinkedIn](${u})`), ""] : []),
  ].join("\n");
}

export async function getServerSideProps({ res }) {
  const settings = await getSiteSettingsCached();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.setHeader("X-Robots-Tag", "noindex");
  res.write(buildLlmsTxt(settings));
  res.end();
  return { props: {} };
}

export default function LlmsTxt() {
  return null;
}
