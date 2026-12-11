// src/lib/consentTracking.js
// Visitor record for the Pulse cookie map, written after the visitor answers the
// cookie notice. Loaded on demand by CookieConsentBanner, so Firebase is not part
// of the first page load.
//
// Handoff doc, section 2: do not request browser location on load. Location still
// comes from the visitor's IP address (city level) by default, and the Geolocation
// API is never touched unless an operator turns on "Location access request" in
// Pulse (Settings -> Cookie Settings). That option is off by default, so the
// documented behaviour is what an unconfigured site does.
import { ref, set } from "firebase/database";
import { db } from "./firebase";
import { setStrictCookie, getOrCreateAnonId, ANON_ID_COOKIE } from "./cookiePersonalization";
import { createWebsiteLogger } from "./loggerPresets";
import { generateCorrelationId } from "./tracer";

const baseLogger = createWebsiteLogger("CookieConsentBanner");

function getReadableDeviceName() {
  if (typeof window === "undefined") return "Unknown Device";
  const ua = navigator.userAgent;
  let os = "Unknown OS";
  let type = "Desktop";

  if (/Windows/i.test(ua)) os = "Windows PC";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "Macintosh";
  else if (/Android/i.test(ua)) {
    os = "Android";
    type = "Mobile";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = "iOS Device";
    type = "Mobile";
  } else if (/Linux/i.test(ua)) os = "Linux";

  if (/Tablet|iPad/i.test(ua)) type = "Tablet";

  return `${os} (${type})`;
}

/**
 * Public IPv4 address and the location based on that IP.
 * Dual-provider fallback (ipinfo.io -> freeipapi.com) with timeout protection.
 */
async function getIpAndLocation(txLogger = baseLogger) {
  try {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = setTimeout(() => controller && controller.abort(), 4000);
    const response = await fetch("https://ipinfo.io/json", {
      signal: controller ? controller.signal : undefined,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      let lat = null;
      let lng = null;
      if (data.loc) {
        const [parsedLat, parsedLng] = data.loc.split(",");
        lat = parseFloat(parsedLat);
        lng = parseFloat(parsedLng);
      }
      if (data.ip) {
        return {
          ip: data.ip || "unknown",
          city: data.city || "Unknown",
          region: data.region || "Unknown",
          country: data.country || "Unknown",
          lat: isNaN(lat) ? null : lat,
          lng: isNaN(lng) ? null : lng,
        };
      }
    }
  } catch (error) {
    txLogger.warn("network_request", "ipinfo_fetch_failed", { error: error?.message });
  }

  try {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = setTimeout(() => controller && controller.abort(), 4000);
    const response = await fetch("https://freeipapi.com/api/json", {
      signal: controller ? controller.signal : undefined,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const fallback = await response.json();
      return {
        ip: fallback.ipAddress || "unknown",
        city: fallback.cityName || "Unknown",
        region: fallback.regionName || "Unknown",
        country: fallback.countryName || "Unknown",
        lat: fallback.latitude ? parseFloat(fallback.latitude) : null,
        lng: fallback.longitude ? parseFloat(fallback.longitude) : null,
      };
    }
  } catch (error) {
    txLogger.warn("network_request", "freeipapi_fetch_failed", { error: error?.message });
  }

  return { ip: "unknown", city: "Unknown", region: "Unknown", country: "Unknown", lat: null, lng: null };
}

/**
 * @param {string} consentStatus "accepted" or "rejected".
 * @param {{precisePromise?: Promise<{lat:number,lng:number,accuracy:number}|null>|null}} options
 *   precisePromise is started by the caller inside the visitor's own click, so
 *   the geolocation prompt keeps its user activation. This function must not
 *   start it: by the time it runs the activation is long gone.
 */
export async function recordConsentVisit(consentStatus, options = {}) {
  const txId = generateCorrelationId();
  const txLogger = baseLogger.child({ correlation: { correlation_id: txId } });

  const anonId = getOrCreateAnonId();
  const deviceName = getReadableDeviceName();
  const storedAppUser = typeof window !== "undefined" ? localStorage.getItem("aicyro_username") : null;
  const username = storedAppUser || `Visitor_${anonId ? anonId.substring(0, 8) : "Guest"}`;

  const ipData = await getIpAndLocation(txLogger);
  const accepted = consentStatus === "accepted";

  // Only honour coordinates when the visitor accepted. Recording a location for
  // someone who just rejected cookies would be indefensible, whatever the
  // browser handed back.
  let precise = null;
  if (accepted && options.precisePromise) {
    precise = await options.precisePromise.catch(() => null);
    if (!precise) {
      txLogger.info("consent", "precise_location_unavailable");
    }
  }

  const activeTenant =
    typeof window !== "undefined" ? localStorage.getItem("currentTenant") || "default" : "default";

  const payload = {
    username,
    deviceName,
    anonId: anonId || "unknown",
    consentStatus,
    ipAddress: ipData.ip,
    ipLocation: ipData,
    language: typeof window !== "undefined" ? navigator.language : "unknown",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    updatedAt: new Date().toISOString(),
    rawUserAgent: typeof window !== "undefined" ? navigator.userAgent : "unknown",
    // Three honest states, and no fourth one that guesses.
    //   gps_exact : the visitor granted GPS and these are their real coordinates.
    //   no_gps    : they accepted cookies but gave no GPS. No coordinates at all.
    //   rejected  : they declined cookies. No coordinates at all.
    //
    // The IP estimate is NOT promoted into `location` any more. It was being
    // written as though it were the visitor's position, which put a marker on
    // the map that nobody had consented to and that was often a datacentre or a
    // carrier exchange hundreds of miles away. The IP reading is still kept
    // verbatim in `ipLocation` below, where it is plainly labelled as such.
    location: {
      status: !accepted ? "rejected" : precise ? "allowed" : "no_gps",
      lat: precise ? precise.lat : null,
      lng: precise ? precise.lng : null,
      exactLat: precise ? precise.lat : null,
      exactLng: precise ? precise.lng : null,
      accuracy: precise ? precise.accuracy : null,
      source: !accepted ? "rejected" : precise ? "gps_exact" : "no_gps",
    },
    tenant_id: activeTenant,
  };

  try {
    // 1. Ingest via API route for server sanitization, logging, and tenant partitioning
    const response = await fetch("/api/cookie-consent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(activeTenant && activeTenant !== "default" ? { "x-tenant-id": activeTenant } : {}),
      },
      body: JSON.stringify(payload),
    }).catch((fetchErr) => {
      txLogger.warn("network_request", "cookie_consent_api_failed", { error: fetchErr?.message });
      return null;
    });

    // The server merges a re-issued visitor ID into this device's existing record;
    // adopt that ID so this browser keeps updating one entry from now on.
    const result = response ? await response.json().catch(() => null) : null;
    let recordId = anonId;
    if (result && result.anonId && result.anonId !== anonId) {
      recordId = result.anonId;
      setStrictCookie(ANON_ID_COOKIE, recordId, 30);
    }

    // 2. Direct client RTDB sync for real-time reactivity (written to the resolved record)
    if (db && recordId) {
      const syncedPayload = { ...payload, id: recordId, anonId: recordId };
      await set(ref(db, "user_cookies/" + recordId), syncedPayload);
      if (activeTenant && activeTenant !== "default") {
        await set(ref(db, "tenants/" + activeTenant + "/user_cookies/" + recordId), syncedPayload);
      }
    }
  } catch (error) {
    txLogger.error("database", "tracking_save_failed", { error });
  }
}
