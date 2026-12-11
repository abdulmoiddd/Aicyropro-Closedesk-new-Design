// src/components/Essential/CookieConsentBanner.jsx
//
// The notice is configured from Pulse (Settings -> Cookie Settings), stored at
// settings/cookie_config in Firebase and read once per page load.
//
// DOC_IMPLEMENTATION.md section 2 records the original decision: a small notice
// at the bottom, no blur, no scroll lock, no browser location request. That is
// still exactly what an unconfigured site does, because every blocking feature
// defaults to off in lib/cookieSettings.js. An operator can now turn them on,
// which is a deliberate choice rather than the shipped behaviour.
//
// The choice closes the notice at once; the visitor record is written in the
// background by lib/consentTracking.js, loaded only when needed.
import { useEffect, useState } from "react";
import Link from "next/link";
import { setStrictCookie, getStrictCookie, CONSENT_COOKIE_NAME } from "../../lib/cookiePersonalization";
import { isInternalPath } from "../../lib/routeScopes";
import { CONSENT_EVENT } from "../Site/SiteAnalytics";
import {
  COOKIE_SETTINGS_PATH,
  DEFAULT_COOKIE_SETTINGS,
  normalizeCookieSettings,
  cookiePositionStyle,
} from "../../lib/cookieSettings";

/**
 * Reads precise coordinates. Resolves to null on refusal or failure.
 *
 * Two things here are deliberate and were wrong before:
 *
 * 1. No `timeout` in the options. Browsers count the seconds the permission
 *    prompt sits on screen against that timeout, so a visitor who took longer
 *    than it to press Allow got a TIMEOUT error despite having said yes. The
 *    spec default is no timeout; the outer guard below bounds it instead.
 * 2. High accuracy is retried at low accuracy. Desktops without GPS frequently
 *    fail outright on the high-accuracy pass but resolve fine from Wi-Fi.
 */
function readPosition(highAccuracy) {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      () => resolve(null),
      { enableHighAccuracy: highAccuracy, maximumAge: 0 },
    );
  });
}

function requestPreciseLocation() {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);

  const attempt = readPosition(true).then((result) => result || readPosition(false));

  // Bound the wait so a prompt the visitor never answers cannot hold the
  // consent record open forever. Generous, because this is the visitor's own
  // reaction time plus a GPS fix, not a network call.
  const guard = new Promise((resolve) => setTimeout(() => resolve(null), 45000));
  return Promise.race([attempt, guard]);
}

/**
 * Only reads location without a click when the visitor has already granted the
 * permission, so a returning visitor is never prompted out of nowhere on load.
 */
async function preciseLocationIfAlreadyGranted() {
  if (typeof navigator === "undefined" || !navigator.permissions || !navigator.permissions.query) {
    return null;
  }
  const status = await navigator.permissions.query({ name: "geolocation" }).catch(() => null);
  if (!status || status.state !== "granted") return null;
  return requestPreciseLocation();
}

function recordInBackground(status, settings, precisePromise) {
  const run = () =>
    import("../../lib/consentTracking")
      .then((m) => m.recordConsentVisit(status, { precisePromise }))
      .catch(() => {});
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 4000 });
  } else {
    setTimeout(run, 1500);
  }
}

// Settings are not worth blocking first paint for. The notice simply stays
// hidden until they resolve, and falls back to the defaults if Firebase is slow
// or unreachable, so a database problem can never leave the site unusable.
async function loadSettings() {
  try {
    const [{ db }, { ref, get }] = await Promise.all([
      import("../../lib/firebase"),
      import("firebase/database"),
    ]);
    const snapshot = await get(ref(db, COOKIE_SETTINGS_PATH));
    if (snapshot.exists()) return normalizeCookieSettings(snapshot.val());
  } catch (_) {
    // Fall through to defaults.
  }
  return DEFAULT_COOKIE_SETTINGS;
}

export default function CookieConsentBanner() {
  const [show, setShow] = useState(false);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    // Never ask for cookies or run visitor tracking on operator/engine routes.
    if (isInternalPath(window.location.pathname)) return;

    const existing = getStrictCookie(CONSENT_COOKIE_NAME);
    let cancelled = false;

    loadSettings().then((loaded) => {
      if (cancelled) return;
      setSettings(loaded);

      // Master switch off: never ask, never record.
      if (!loaded.enabled) return;

      if (existing && existing.status === "accepted") {
        recordInBackground(
          "accepted",
          loaded,
          loaded.locationRequest ? preciseLocationIfAlreadyGranted() : null,
        );
      } else if (!existing || (existing.status !== "accepted" && existing.status !== "rejected")) {
        setShow(true);
      }
      // Rejected: the visitor already said no; do not ask again on every load.
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Scroll lock is applied to the document, so it has to be undone on unmount
  // as well as on choice. Leaving a locked <html> behind would freeze the site.
  useEffect(() => {
    if (!show || !settings || !settings.lockScroll) return undefined;
    document.documentElement.classList.add("cd-consent-locked");
    return () => document.documentElement.classList.remove("cd-consent-locked");
  }, [show, settings]);

  const decide = (status) => {
    const active = settings || DEFAULT_COOKIE_SETTINGS;

    // Started synchronously, inside the click. getCurrentPosition must run while
    // the page still has transient user activation: Safari refuses it outright
    // without one, and deferring this into the idle callback below lost it.
    const precisePromise =
      status === "accepted" && active.locationRequest ? requestPreciseLocation() : null;

    setStrictCookie(CONSENT_COOKIE_NAME, { status, timestamp: Date.now() });
    setShow(false);
    window.dispatchEvent(new Event(CONSENT_EVENT));
    recordInBackground(status, active, precisePromise);
  };

  if (!show || !settings) return null;

  return (
    <>
      {settings.blurBackdrop && <div className="cd-consent__backdrop" aria-hidden="true" />}
      <div
        className="cd-consent cd-consent--placed"
        style={cookiePositionStyle(settings)}
        role="region"
        aria-label="Cookie notice"
      >
        <p>
          {settings.message} <Link href="/cookie">{settings.policyLinkLabel}</Link>
        </p>
        <div className="cd-consent__actions">
          <button type="button" onClick={() => decide("rejected")}>
            {settings.rejectLabel}
          </button>
          <button type="button" className="is-primary" onClick={() => decide("accepted")}>
            {settings.acceptLabel}
          </button>
        </div>
      </div>
    </>
  );
}
