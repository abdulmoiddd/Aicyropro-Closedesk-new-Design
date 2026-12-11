#!/usr/bin/env node
// scripts/indexnow_submit.js
// Tells Bing (and the other IndexNow engines: Yandex, Seznam, Naver) that pages changed,
// so they recrawl within hours instead of weeks. Bing's index feeds ChatGPT Search
// and Microsoft Copilot.
//
//   npm run indexnow                 -> submits every URL in the live sitemap
//   npm run indexnow -- /closedesk-vs-answering-service /   -> only these paths
//
// Run it AFTER a deploy, when pages really changed. Do not run it on every build:
// repeated submissions of unchanged URLs can get a key throttled.
//
// The key is public by design: it must be served at /<key>.txt (public/<key>.txt).
// Google does not use IndexNow; for Google use Search Console (Sitemaps + URL Inspection).

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://aicyro.pro").replace(/\/+$/, "");
const KEY = "e8dd56b42513bfeef3efa0ef6ac08adf";

async function main() {
  const paths = process.argv.slice(2);
  let urls;
  if (paths.length) {
    urls = paths.map((p) => `${SITE}${p.startsWith("/") ? p : `/${p}`}`);
  } else {
    const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
    urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  }
  if (!urls.length) throw new Error("No URLs to submit");

  // The key file must be live first, or the submission is rejected (403).
  const keyRes = await fetch(`${SITE}/${KEY}.txt`);
  const keyBody = keyRes.ok ? (await keyRes.text()).trim() : "";
  if (keyBody !== KEY) throw new Error(`${SITE}/${KEY}.txt is not live yet (HTTP ${keyRes.status}). Deploy first.`);

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
  });
  console.log(`IndexNow: HTTP ${res.status} for ${urls.length} URLs`);
  urls.forEach((u) => console.log(`  ${u}`));
  // 200 = accepted, 202 = accepted (key validation pending)
  if (res.status !== 200 && res.status !== 202) {
    console.error(await res.text());
    process.exit(1);
  }
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
