// src/lib/cookieSettings.js
//
// One definition of the cookie notice's configuration, shared by the Pulse
// settings page that writes it and the public banner that reads it. Keeping it
// here is what stops the two from drifting apart.
//
// NOTE on defaults: DOC_IMPLEMENTATION.md records a deliberate decision that the
// notice never blocks the page (no blur, no scroll lock, no browser location
// request). Those behaviours are configurable now, but every one of them
// defaults to OFF so an untouched site keeps the documented behaviour. Turning
// them on is an explicit operator choice.

export const COOKIE_SETTINGS_PATH = "settings/cookie_config";

// The nine anchor points the notice can be dragged to.
export const COOKIE_POSITIONS = [
  "top-left", "top-center", "top-right",
  "middle-left", "middle-center", "middle-right",
  "bottom-left", "bottom-center", "bottom-right",
];

export const COOKIE_WIDTH_MIN = 280;
export const COOKIE_WIDTH_MAX = 720;
export const COOKIE_PADDING_MIN = 8;
export const COOKIE_PADDING_MAX = 32;

export const DEFAULT_COOKIE_SETTINGS = {
  // Master switch. Off means the notice never renders.
  enabled: true,

  // Placement and size.
  position: "bottom-left",
  width: 420,
  padding: 10,

  // Page-blocking behaviours. Off by default, see the note above.
  blurBackdrop: false,
  lockScroll: false,

  // Browser geolocation prompt on accept. Off by default.
  locationRequest: false,

  // Copy.
  message: "Essential cookies run this site. With your OK we also measure visits.",
  policyLinkLabel: "Cookie policy",
  acceptLabel: "Accept",
  rejectLabel: "Reject",
};

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function cleanText(value, fallback, maxLength = 400) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLength);
}

/**
 * Coerces whatever is stored in Firebase into a complete, valid settings object.
 * Any missing or malformed field falls back to its default, so a partial write
 * or a hand-edited database node can never render a broken notice.
 */
export function normalizeCookieSettings(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    enabled: source.enabled !== false,
    position: COOKIE_POSITIONS.includes(source.position)
      ? source.position
      : DEFAULT_COOKIE_SETTINGS.position,
    width: clampNumber(source.width, COOKIE_WIDTH_MIN, COOKIE_WIDTH_MAX, DEFAULT_COOKIE_SETTINGS.width),
    padding: clampNumber(source.padding, COOKIE_PADDING_MIN, COOKIE_PADDING_MAX, DEFAULT_COOKIE_SETTINGS.padding),
    blurBackdrop: source.blurBackdrop === true,
    lockScroll: source.lockScroll === true,
    locationRequest: source.locationRequest === true,
    message: cleanText(source.message, DEFAULT_COOKIE_SETTINGS.message),
    policyLinkLabel: cleanText(source.policyLinkLabel, DEFAULT_COOKIE_SETTINGS.policyLinkLabel, 60),
    acceptLabel: cleanText(source.acceptLabel, DEFAULT_COOKIE_SETTINGS.acceptLabel, 40),
    rejectLabel: cleanText(source.rejectLabel, DEFAULT_COOKIE_SETTINGS.rejectLabel, 40),
  };
}

/** Inline style for the notice, derived from the stored placement and size. */
export function cookiePositionStyle(settings) {
  const [vertical, horizontal] = String(settings.position || "bottom-left").split("-");
  const style = {
    width: `min(${settings.width}px, calc(100vw - 24px))`,
    padding: `${settings.padding}px ${settings.padding + 2}px`,
  };
  const shift = [];

  if (vertical === "top") {
    style.top = "12px";
  } else if (vertical === "bottom") {
    style.bottom = "12px";
  } else {
    style.top = "50%";
    shift.push("translateY(-50%)");
  }

  if (horizontal === "left") {
    style.left = "12px";
  } else if (horizontal === "right") {
    style.right = "12px";
  } else {
    style.left = "50%";
    shift.push("translateX(-50%)");
  }

  if (shift.length) style.transform = shift.join(" ");
  return style;
}
