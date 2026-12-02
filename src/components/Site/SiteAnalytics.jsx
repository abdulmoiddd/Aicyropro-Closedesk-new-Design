// src/components/Site/SiteAnalytics.jsx
// Public pages only. Loads GA4 after cookie consent, records scroll depth
// (25/50/75/100 %) once per page view, and records audit_click for every
// "Get my free lead audit" link, with the section it sits in (data-audit-section).
import { useEffect, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/router";
import { GA_MEASUREMENT_ID, ensureGtagQueue, track } from "@/lib/track";
import { getStrictCookie, CONSENT_COOKIE_NAME } from "@/lib/cookiePersonalization";

export const CONSENT_EVENT = "cd-consent-change";
const DEPTHS = [25, 50, 75, 100];

function hasAnalyticsConsent() {
  const consent = getStrictCookie(CONSENT_COOKIE_NAME);
  return Boolean(consent && consent.status === "accepted");
}

export default function SiteAnalytics() {
  const router = useRouter();
  const [consented, setConsented] = useState(false);

  // Consent: read once, then follow the banner.
  useEffect(() => {
    setConsented(hasAnalyticsConsent());
    const onChange = () => setConsented(hasAnalyticsConsent());
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  // GA4 config + page views (the queue exists before the script so nothing is lost).
  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return;
    ensureGtagQueue();
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID, { anonymize_ip: true });
  }, []);

  // audit_click: any element marked with data-audit-section.
  useEffect(() => {
    const onClick = (e) => {
      const target = e.target.closest && e.target.closest("[data-audit-section]");
      if (target) track("audit_click", { section: target.getAttribute("data-audit-section") });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Scroll depth, reset on every route change.
  useEffect(() => {
    let reached = new Set();
    let queued = false;

    const measure = () => {
      queued = false;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const percent = scrollable <= 0 ? 100 : Math.round((window.scrollY / scrollable) * 100);
      DEPTHS.forEach((d) => {
        if (percent >= d && !reached.has(d)) {
          reached.add(d);
          track("scroll_depth", { percent: d, page: window.location.pathname });
        }
      });
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(measure);
    };
    const onRoute = () => {
      reached = new Set();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    router.events.on("routeChangeComplete", onRoute);
    return () => {
      window.removeEventListener("scroll", onScroll);
      router.events.off("routeChangeComplete", onRoute);
    };
  }, [router.events]);

  if (!GA_MEASUREMENT_ID || !consented) return null;
  return (
    <Script
      id="ga4"
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
      strategy="afterInteractive"
    />
  );
}
