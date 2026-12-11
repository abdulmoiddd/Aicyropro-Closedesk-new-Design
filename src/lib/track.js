// src/lib/track.js
// Site event tracking (handoff doc, section 6).
//
// Every event goes to two places:
//  1. Google Analytics 4 through gtag, when a measurement ID is configured
//     (NEXT_PUBLIC_GA_MEASUREMENT_ID, else the Firebase/GA4 NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID).
//     gtag.js itself only loads after the visitor accepts cookies (see SiteAnalytics.jsx);
//     events fired before that wait in dataLayer.
//  2. The analytics tool already in use: POST /api/analytics as a "site_event",
//     stored in Firebase under site_events.
//
// While the hero split test runs, every event carries experiment_id and hero_variant,
// so audit_start can be compared between the two headlines.

export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "";

export const HERO_VARIANT_COOKIE = "cd_hero";
export const EXPERIMENT_COOKIE = "cd_exp";

export const SITE_EVENTS = [
  "audit_click",
  "audit_start",
  "audit_complete",
  "demo_tab",
  "calculator_used",
  "video_play",
  "recording_play",
  "founding_submit",
  "scroll_depth",
];

function readCookie(name) {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

export function writeCookie(name, value, days = 30) {
  if (typeof document === "undefined") return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? ";Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires};path=/;SameSite=Lax${secure}`;
}

export function clearCookie(name) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;SameSite=Lax`;
}

/** Experiment fields to attach to events, only while a test is running. */
function experimentContext() {
  const experimentId = readCookie(EXPERIMENT_COOKIE);
  const variant = readCookie(HERO_VARIANT_COOKIE);
  if (!experimentId || (variant !== "a" && variant !== "b")) return {};
  return { experiment_id: experimentId, hero_variant: variant };
}

function anonId() {
  try {
    return (
      localStorage.getItem("closedesk_anon_id") ||
      localStorage.getItem("aicyro_anonymous_id") ||
      null
    );
  } catch (_) {
    return null;
  }
}

/** Defines window.gtag as a queue so events can be recorded before gtag.js loads. */
export function ensureGtagQueue() {
  if (typeof window === "undefined" || !GA_MEASUREMENT_ID) return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
}

export function track(event, params = {}) {
  if (typeof window === "undefined") return;
  if (!SITE_EVENTS.includes(event)) return;

  const payload = { ...params, ...experimentContext() };

  // 1. GA4
  if (GA_MEASUREMENT_ID) {
    ensureGtagQueue();
    window.gtag("event", event, payload);
  }

  // 2. Existing analytics endpoint (fire and forget)
  try {
    const body = JSON.stringify({
      event_type: "site_event",
      name: event,
      params: payload,
      pagePath: window.location.pathname,
      anonId: anonId() || undefined,
    });
    const sent =
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
    if (!sent) {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch (_) {
    /* tracking must never break the page */
  }
}
