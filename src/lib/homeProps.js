// src/lib/homeProps.js
// Builds the homepage props from the site settings. Server-only (getStaticProps), so
// the settings themselves never reach the browser: each page gets only what it shows.
import { getSiteSettings, SETTINGS_REVALIDATE_SECONDS } from "@/config/siteSettings";

export async function getHomeStaticProps(variant) {
  const s = await getSiteSettings();
  const exp = s.experiment || {};
  const testing = Boolean(exp.active && exp.id && exp.b && exp.b.headline);

  const hero = { ...s.hero };
  if (testing && variant === "b") {
    hero.headline = exp.b.headline;
    if (exp.b.subheadline) hero.subheadline = exp.b.subheadline;
    if (exp.b.image) hero.image = exp.b.image;
  }

  const pricing = s.pricing && s.pricing.confirmed
    ? { confirmed: true, monthly: s.pricing.monthly, build: s.pricing.build }
    : { confirmed: false };

  return {
    props: {
      hero: { headline: hero.headline, subheadline: hero.subheadline, image: hero.image || null },
      experiment: testing ? { id: exp.id, variant: variant === "b" ? "b" : "a" } : null,
      integrations: Array.isArray(s.integrations) ? s.integrations : [],
      recording: s.recording || null,
      pulseScreenshot: s.pulseScreenshot || null,
      proof: s.proof || null,
      pricing,
      guarantee: s.guarantee || null,
      daysToLive: s.daysToLive ?? null,
      callRecordingQuestionApproved: Boolean(s.callRecordingQuestionApproved),
    },
    revalidate: SETTINGS_REVALIDATE_SECONDS,
  };
}
