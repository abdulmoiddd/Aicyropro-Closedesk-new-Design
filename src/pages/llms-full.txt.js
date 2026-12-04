// /llms-full.txt: the full-text companion to /llms.txt for AI systems.
// One H1, a blockquote, a self-contained overview passage, every Q&A, the comparison table
// as Markdown, setup steps and who it is not for. Facts only from the site and owner settings;
// prices appear only once the founder confirms them (settings: pricing.confirmed).
import { SITE_URL } from "../components/Essential/Seo";
import { BRAND } from "@/config/brand";
import { coreAnswers, OVERVIEW_PASSAGE } from "@/content/answers";
import { COMPARE_ROWS } from "@/components/Home/CompareTable";
import { getSiteSettingsCached } from "@/config/siteSettings";

const SETUP_STEPS = [
  ["Audit", "We look at how leads reach you now and where they slip away."],
  ["Your rules", "Services, hours, service area, who's on call, and what it may and may not say."],
  ["Build and connect", "Phone line, website, messaging, calendar and your software. Tested on your real scenarios."],
  ["Live, then tuned", "You sign off and it starts answering. We review conversations with you for 60 days."],
];

function buildLlmsFull(settings) {
  const s = settings || {};
  const pricing = s.pricing && s.pricing.confirmed ? s.pricing : { confirmed: false };
  const answers = coreAnswers({ pricing, daysToLive: s.daysToLive ?? null });
  const table = [
    "| | CloseDesk | Answering service | Voicemail or contact form |",
    "|---|---|---|---|",
    ...COMPARE_ROWS.map((r) => `| ${r.join(" | ")} |`),
  ];

  return [
    `# ${BRAND.siteName}: full text`,
    "",
    `> ${BRAND.oneLiner}`,
    "",
    "## What is CloseDesk and how does it work?",
    "",
    OVERVIEW_PASSAGE,
    "",
    "## Common questions",
    "",
    ...answers.flatMap(([q, a]) => [`### ${q}`, "", a, ""]),
    "## CloseDesk, an answering service and voicemail, side by side",
    "",
    ...table,
    "",
    "## How setup works",
    "",
    ...SETUP_STEPS.map(([name, text], i) => `${i + 1}. **${name}.** ${text}`),
    "",
    "## Who CloseDesk is not for",
    "",
    "- Businesses with no incoming leads yet.",
    "- Businesses where nothing is urgent and a next-day callback loses no jobs.",
    "- Companies whose crews are booked solid for months.",
    "",
    "## Company and contact",
    "",
    `- ${BRAND.legalName}, a software and AI company in Islamabad, Pakistan (${BRAND.companySite}).`,
    `- Founder: ${BRAND.founder.name}.`,
    BRAND.contactEmail ? `- Contact: ${BRAND.contactEmail}` : null,
    `- Short summary and page list: ${SITE_URL}/llms.txt`,
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export async function getServerSideProps({ res }) {
  const settings = await getSiteSettingsCached();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.setHeader("X-Robots-Tag", "noindex");
  res.write(buildLlmsFull(settings));
  res.end();
  return { props: {} };
}

export default function LlmsFullTxt() {
  return null;
}
