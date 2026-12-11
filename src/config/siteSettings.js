// src/config/siteSettings.js
// One place for every fact the business owner supplies (handoff doc, section 5),
// plus the hero copy and the hero split test (section 6).
//
// HOW TO EDIT WITHOUT A CODE CHANGE
// Any key below can be overridden in Firebase Realtime Database at
//   settings/site_public
// with the same shape. Pages re-read it at most once a minute (ISR), so a change
// shows on the live site within about 60 seconds, with no deploy.
//
// RULE FROM THE HANDOFF DOC
// Never invent a value. Leave a value as null until the owner supplies it; the
// page then applies the doc's "if missing at launch" rule for that block.
//
// This module is only imported from getStaticProps / API routes, so none of it is
// shipped to the browser. Pages receive only the slice they render.

export const DEFAULT_SITE_SETTINGS = {
  hero: {
    headline: "Every call gets answered. At 1 AM, at lunch, and when every line is busy.",
    subheadline:
      "CloseDesk is an AI booking desk for home-service companies. It picks up your phone, website chat and messages whenever your team can't, finds out what's wrong, and books the job or pages your on-call tech. We set it up and run it for you.",
    // Optional image in place of the live-call card: { src, width, height, alt }
    image: null,
  },

  // One test at a time, 50/50, measured on audit_start. Variant A is the hero above.
  // Set active: false to stop the test (everyone then sees variant A).
  experiment: {
    active: true,
    id: "hero-headline-1",
    b: { headline: "The 1 AM call gets answered. The job gets booked. You stay asleep." },
  },

  // Strip under the hero. Product team: only systems connected today, by name.
  // If missing at launch: show the calendar only.
  integrations: ["Google Calendar"],

  // Demo, phone tab. Pilot recording with customer details removed: { src, type }
  // e.g. { src: "/media/pilot-call.mp3", type: "audio/mpeg" }. If missing: no player.
  recording: null,

  // Pulse section. Real screenshot: { src, width, height, alt }.
  // If missing: keep the illustration and its "sample data" caption.
  pulseScreenshot: null,

  // Proof section. Needs the client's written permission. If missing: whole section removed.
  // {
  //   tradeCity: "Plumbing, Fort Worth TX",
  //   quote: "The owner's own words",
  //   name: "Name", role: "Owner", company: "Company",
  //   photo: { src, width, height } | null, logo: { src, width, height } | null,
  //   stats: [{ value: "312", label: "calls and messages answered" },
  //           { value: "41", label: "jobs booked or dispatched" }],
  //   video: { src: "/media/walkthrough.mp4" | embedUrl: "https://...", poster: { src, width, height } } | null
  // }
  proof: null,

  // Pricing box. Founder must confirm before prices are shown.
  pricing: {
    confirmed: false,
    monthly: "$400 to $500",
    build: "$2,000",
  },

  // Guarantee (pricing box and private page). Founder decides whether to offer it.
  // e.g. { leads: 10 }. If missing: the guarantee block is removed.
  guarantee: null,

  // "Live N days after your kickoff call." If missing: the line is removed.
  daysToLive: null,

  // Private page: spots left out of the total. If missing: the count is removed.
  privateOffer: {
    spotsLeft: null,
    totalSpots: 25,
  },

  // Questions section. Add the "Are calls recorded?" entry once legal approves the wording.
  callRecordingQuestionApproved: false,
};

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function deepMerge(base, override) {
  if (!isPlainObject(override)) return base;
  const out = { ...base };
  for (const [key, value] of Object.entries(override)) {
    out[key] = isPlainObject(value) && isPlainObject(base[key]) ? deepMerge(base[key], value) : value;
  }
  return out;
}

/**
 * Reads settings/site_public over the Realtime Database REST API (no socket, so
 * builds never hang) and merges it over the defaults. Falls back to the defaults on
 * any error or after 2.5 seconds.
 */
export async function getSiteSettings() {
  const dbUrl = (process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "").replace(/\/+$/, "");
  if (!dbUrl) return DEFAULT_SITE_SETTINGS;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${dbUrl}/settings/site_public.json`, { signal: controller.signal });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const remote = await res.json();
    return deepMerge(DEFAULT_SITE_SETTINGS, remote);
  } catch (_) {
    return DEFAULT_SITE_SETTINGS;
  } finally {
    clearTimeout(timer);
  }
}

export const SETTINGS_REVALIDATE_SECONDS = 60;

// Same settings for API routes (e.g. the chatbot rule book), cached for a minute.
let cached = null;
let cachedAt = 0;
export async function getSiteSettingsCached() {
  if (cached && Date.now() - cachedAt < SETTINGS_REVALIDATE_SECONDS * 1000) return cached;
  cached = await getSiteSettings();
  cachedAt = Date.now();
  return cached;
}
