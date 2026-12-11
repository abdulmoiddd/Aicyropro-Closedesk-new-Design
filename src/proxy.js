// src/proxy.js (Next 16 name for middleware)
// Hero split test (handoff doc, section 6): one test at a time, 50/50, measured on
// audit_start. Each new visitor to / is put in half "a" or "b" and keeps it (cookie).
// Half "b" is served the /variant-b page at the same URL. Both pages are static (ISR),
// so the split costs nothing in page speed. Stopping the test is a setting
// (experiment.active = false), after which both halves render the same hero.
import { NextResponse } from "next/server";

const COOKIE = "cd_hero";

export const config = {
  matcher: ["/"],
};

// Crawlers and speed tools always get variant A with no cookie: deterministic HTML for
// indexing, and a cookie-free response the CDN can cache.
const BOT_UA = /bot|crawl|spider|slurp|bingpreview|lighthouse|pagespeed|gtmetrix|facebookexternalhit|embedly|quora link preview|whatsapp|telegram|discord|linkedinbot|twitterbot|chatgpt-user|claude-user|perplexity-user|mistralai-user|meta-externalagent|cohere|headless|python-requests|curl|wget/i;

export function proxy(request) {
  if (BOT_UA.test(request.headers.get("user-agent") || "")) return NextResponse.next();
  let variant = request.cookies.get(COOKIE)?.value;
  const isNew = variant !== "a" && variant !== "b";
  if (isNew) variant = Math.random() < 0.5 ? "a" : "b";

  const response =
    variant === "b"
      ? NextResponse.rewrite(new URL("/variant-b", request.url))
      : NextResponse.next();

  if (isNew) {
    response.cookies.set(COOKIE, variant, {
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
      sameSite: "lax",
    });
  }
  return response;
}
