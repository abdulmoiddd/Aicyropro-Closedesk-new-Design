// /robots.txt, generated so the Sitemap line always matches the deployed domain.
//
// AI crawlers are named explicitly and allowed, so CloseDesk can be cited in AI
// answers (ChatGPT Search, Perplexity, Google AI Overviews, Claude, Copilot, Siri).
// A crawler that matches a named group ignores the "*" group entirely, so every group
// repeats the same Disallow list (PRIVATE_PATHS).
//
// To opt out of model TRAINING only, while staying visible in AI search, move GPTBot,
// Google-Extended, ClaudeBot, Applebot-Extended and CCBot into a "Disallow: /" group.
// The search/answer bots (OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot,
// Bingbot, Googlebot) must stay allowed or the site drops out of AI answers.
import { SITE_URL } from "../components/Essential/Seo";

// /variant-b: the hero split-test page, only meant to be seen at / (see src/proxy.js)
// /variant-b is NOT listed: Google must be able to crawl it to read its canonical to "/".
// Do not add a noindex header to it (the proxy rewrites / to /variant-b, so it could leak
// onto the homepage).
const PRIVATE_PATHS = ["/api/", "/lg", "/logs", "/embed/", "/e2e-report"];

// [group comment, user agents]
const AI_CRAWLERS = [
  ["OpenAI: ChatGPT Search index, user-triggered fetches, training", ["OAI-SearchBot", "ChatGPT-User", "GPTBot"]],
  ["Perplexity: answer index and user-triggered fetches", ["PerplexityBot", "Perplexity-User"]],
  ["Anthropic: Claude search, user-triggered fetches, training", ["Claude-SearchBot", "Claude-User", "ClaudeBot"]],
  ["Google: Gemini and AI training control (AI Overviews use Googlebot)", ["Google-Extended"]],
  ["Microsoft Copilot and Bing", ["Bingbot"]],
  ["Apple: Siri, Spotlight and Apple Intelligence", ["Applebot", "Applebot-Extended"]],
  ["Other answer engines and open datasets", ["DuckAssistBot", "MistralAI-User", "CCBot"]],
];

// Stated AI-use preference (Cloudflare-originated Content-Signal, a preference not enforcement).
// Training is allowed, matching the per-bot Allow rules above. To opt out of training, set
// ai-train=no AND move the training bots into a "Disallow: /" group.
const CONTENT_SIGNAL = "Content-Signal: search=yes, ai-input=yes, ai-train=yes";

function group(agents) {
  return [
    ...agents.map((a) => `User-agent: ${a}`),
    CONTENT_SIGNAL,
    "Allow: /",
    ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`),
  ].join("\n");
}

const ROBOTS = [
  "# CloseDesk by Aicyro",
  `# Plain-language summary for AI systems: ${SITE_URL}/llms.txt`,
  "",
  "# All crawlers",
  group(["*"]),
  "",
  ...AI_CRAWLERS.flatMap(([comment, agents]) => [`# ${comment}`, group(agents), ""]),
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  "",
].join("\n");

export async function getServerSideProps({ res }) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  res.write(ROBOTS);
  res.end();
  return { props: {} };
}

export default function Robots() {
  return null;
}
