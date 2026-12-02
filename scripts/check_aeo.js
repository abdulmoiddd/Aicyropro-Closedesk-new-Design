#!/usr/bin/env node
// scripts/check_aeo.js
// AEO/GEO readiness check against the RAW HTML (what AI crawlers see, no JavaScript run).
// The automated version of "View Page Source" for every page in the sitemap.
//
//   npm run check:aeo                      -> checks https://aicyro.pro
//   npm run check:aeo -- http://localhost:3000
//
// Checks: robots.txt lets the AI crawlers in, /llms.txt loads, the sitemap lists pages,
// and every page has a title, description, canonical, one H1, valid JSON-LD, and its
// FAQ answers present in the raw HTML. Exits 1 if anything fails.

const BASE = (process.argv[2] || "https://aicyro.pro").replace(/\/+$/, "");
const AI_BOTS = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "Google-Extended", "PerplexityBot", "Claude-SearchBot", "ClaudeBot", "Bingbot", "Applebot"];
const UA = "Mozilla/5.0 (compatible; AEO-check/1.0)";

let failures = 0;
let warnings = 0;
const ok = (msg) => console.log(`  ok    ${msg}`);
const fail = (msg) => { failures++; console.log(`  FAIL  ${msg}`); };
const warn = (msg) => { warnings++; console.log(`  warn  ${msg}`); };

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  return { status: res.status, type: res.headers.get("content-type") || "", robotsTag: res.headers.get("x-robots-tag") || "", body: await res.text() };
}

/** robots.txt groups: [{ agents: [..lowercase], rules: [[allow|disallow, path]] }] */
function parseRobots(txt) {
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const [k, ...rest] = line.split(":");
    const key = k.trim().toLowerCase();
    const val = rest.join(":").trim();
    if (key === "user-agent") {
      if (!lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (cur && (key === "allow" || key === "disallow")) cur.rules.push([key, val]);
    }
  }
  return groups;
}

/** Is `path` allowed for `bot`? Longest matching rule wins (RFC 9309). */
function robotsAllows(groups, bot, path) {
  const b = bot.toLowerCase();
  const group = groups.find((g) => g.agents.includes(b)) || groups.find((g) => g.agents.includes("*"));
  if (!group) return true;
  let best = null;
  for (const [kind, rule] of group.rules) {
    if (rule === "" ) continue;
    if (path.startsWith(rule) && (!best || rule.length > best[1].length || (rule.length === best[1].length && kind === "allow"))) best = [kind, rule];
  }
  return !best || best[0] === "allow";
}

const text = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const attr = (html, re) => (html.match(re) || [])[1];

async function checkPage(url) {
  console.log(`\n${url}`);
  const page = await get(url);
  if (page.status !== 200) return fail(`HTTP ${page.status}`);
  if (/noindex/i.test(page.robotsTag)) fail(`X-Robots-Tag: ${page.robotsTag}`);
  const html = page.body;
  const visible = text(html);

  const title = attr(html, /<title[^>]*>([^<]*)<\/title>/i);
  title ? ok(`title (${title.length} chars): ${title}`) : fail("no <title>");
  if (title && title.length > 65) warn("title longer than 65 characters");

  const desc = attr(html, /<meta[^>]+name="description"[^>]+content="([^"]*)"/i);
  desc ? ok(`description (${desc.length} chars)`) : fail("no meta description");

  const canonical = attr(html, /<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i);
  canonical ? ok(`canonical ${canonical}`) : fail("no canonical");
  if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) fail("meta robots noindex");

  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => text(m[1]).trim());
  h1s.length === 1 ? ok(`one H1: ${h1s[0]}`) : fail(`${h1s.length} H1 tags in raw HTML`);
  const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => text(m[1]).trim());
  const questionHeads = [...h2s, ...[...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/gi)].map((m) => text(m[1]).trim())].filter((h) => h.endsWith("?"));
  ok(`${h2s.length} H2, ${questionHeads.length} question-style H2/H3 headings`);
  ok(`${words(visible)} words of text in raw HTML`);

  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!blocks.length) return fail("no JSON-LD");
  for (const [, json] of blocks) {
    let data;
    try { data = JSON.parse(json); } catch (e) { fail(`JSON-LD does not parse: ${e.message}`); continue; }
    const nodes = data["@graph"] || [data];
    ok(`JSON-LD: ${nodes.map((n) => n["@type"]).join(", ")}`);
    for (const n of nodes) {
      if (n["@type"] !== "FAQPage") continue;
      for (const q of n.mainEntity || []) {
        const a = q.acceptedAnswer && q.acceptedAnswer.text;
        if (!a) { fail(`FAQ "${q.name}" has no answer`); continue; }
        // Schema text must also be visible on the page (Google's FAQ rule; engines check too)
        if (!visible.includes(a.slice(0, 80))) fail(`FAQ answer not visible in raw HTML: "${q.name}"`);
        const w = words(a);
        if (w > 80) warn(`FAQ answer is ${w} words (aim for 40 to 60): "${q.name}"`);
      }
      ok(`FAQPage: ${(n.mainEntity || []).length} questions, answers present in raw HTML`);
    }
  }
}

async function main() {
  console.log(`AEO check for ${BASE}\n`);

  console.log(`${BASE}/robots.txt`);
  const robots = await get(`${BASE}/robots.txt`);
  if (robots.status !== 200) fail(`HTTP ${robots.status}`);
  else {
    const groups = parseRobots(robots.body);
    for (const bot of AI_BOTS) {
      const named = groups.some((g) => g.agents.includes(bot.toLowerCase()));
      robotsAllows(groups, bot, "/") ? ok(`${bot} allowed${named ? "" : " (by the * group only)"}`) : fail(`${bot} blocked from /`);
    }
    /Sitemap:/i.test(robots.body) ? ok("Sitemap line present") : warn("no Sitemap line");
  }

  console.log(`\n${BASE}/llms.txt`);
  const llms = await get(`${BASE}/llms.txt`);
  if (llms.status !== 200) fail(`HTTP ${llms.status}`);
  else if (!/^# /.test(llms.body)) fail("does not start with an H1 (# Name)");
  else if (/<html/i.test(llms.body)) fail("returns HTML, not plain text");
  else ok(`${llms.body.split("\n").length} lines, ${llms.type}`);

  console.log(`\n${BASE}/sitemap.xml`);
  const sm = await get(`${BASE}/sitemap.xml`);
  const locs = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (sm.status !== 200 || !locs.length) return fail(`sitemap HTTP ${sm.status}, ${locs.length} URLs`);
  ok(`${locs.length} URLs`);

  // Sitemap URLs carry the production origin; check them on BASE so local runs work too.
  for (const loc of locs) {
    const u = new URL(loc);
    await checkPage(`${BASE}${u.pathname}`);
  }

  console.log(`\n${failures} failed, ${warnings} warnings`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
