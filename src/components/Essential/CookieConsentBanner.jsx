// src/components/Essential/CookieConsentBanner.jsx
// Handoff doc, section 2: never block the page. A small notice at the bottom, no
// blur, no scroll lock, no waiting state, and no browser location request.
// The choice closes the notice at once; the visitor record is written in the
// background by lib/consentTracking.js, loaded only when needed.
import { useEffect, useState } from "react";
import Link from "next/link";
import { setStrictCookie, getStrictCookie, CONSENT_COOKIE_NAME } from "../../lib/cookiePersonalization";
import { isInternalPath } from "../../lib/routeScopes";
import { CONSENT_EVENT } from "../Site/SiteAnalytics";

function recordInBackground(status) {
  const run = () =>
    import("../../lib/consentTracking")
      .then((m) => m.recordConsentVisit(status))
      .catch(() => {});
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 4000 });
  } else {
    setTimeout(run, 1500);
  }
}

export default function CookieConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Never ask for cookies or run visitor tracking on operator/engine routes
    if (isInternalPath(window.location.pathname)) return;

    const existing = getStrictCookie(CONSENT_COOKIE_NAME);
    if (existing && existing.status === "accepted") {
      recordInBackground("accepted");
    } else if (!existing || (existing.status !== "accepted" && existing.status !== "rejected")) {
      setShow(true);
    }
    // Rejected: the visitor already said no; do not ask again on every page load.
  }, []);

  const decide = (status) => {
    setStrictCookie(CONSENT_COOKIE_NAME, { status, timestamp: Date.now() });
    setShow(false);
    window.dispatchEvent(new Event(CONSENT_EVENT));
    recordInBackground(status);
  };

  if (!show) return null;

  return (
    <div className="cd-consent" role="region" aria-label="Cookie notice">
      <p>
        Essential cookies run this site. With your OK we also measure visits. <Link href="/cookie">Cookie policy</Link>
      </p>
      <div className="cd-consent__actions">
        <button type="button" onClick={() => decide("rejected")}>Reject</button>
        <button type="button" className="is-primary" onClick={() => decide("accepted")}>Accept</button>
      </div>
    </div>
  );
}
