// src/Closedesk/Dashboard/Settings/CookieSetting.jsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Cookie, Move, RotateCcw } from "lucide-react";
import { db } from "../../../lib/firebase";
import { ref, get, update } from "firebase/database";
import { createPulseLogger } from "../../../lib/loggerPresets";
import {
  COOKIE_SETTINGS_PATH,
  COOKIE_POSITIONS,
  COOKIE_WIDTH_MIN,
  COOKIE_WIDTH_MAX,
  COOKIE_PADDING_MIN,
  COOKIE_PADDING_MAX,
  DEFAULT_COOKIE_SETTINGS,
  normalizeCookieSettings,
} from "../../../lib/cookieSettings";

const pulseLogger = createPulseLogger("CookieSettings");

const POSITION_LABELS = {
  "top-left": "Top left",
  "top-center": "Top centre",
  "top-right": "Top right",
  "middle-left": "Middle left",
  "middle-center": "Centre",
  "middle-right": "Middle right",
  "bottom-left": "Bottom left",
  "bottom-center": "Bottom centre",
  "bottom-right": "Bottom right",
};

/** Nearest of the nine anchors to a point given as 0..1 of the preview stage. */
function nearestPosition(xRatio, yRatio) {
  const col = xRatio < 0.34 ? "left" : xRatio > 0.66 ? "right" : "center";
  const row = yRatio < 0.34 ? "top" : yRatio > 0.66 ? "bottom" : "middle";
  return `${row}-${col}`;
}

export default function CookieSettings() {
  const [settings, setSettings] = useState(DEFAULT_COOKIE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const stageRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3500);
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const snapshot = await get(ref(db, COOKIE_SETTINGS_PATH));
        if (!cancelled && snapshot.exists()) {
          setSettings(normalizeCookieSettings(snapshot.val()));
        }
      } catch (error) {
        pulseLogger.error("settings_update", "cookie_settings_load_failed", { error });
        if (!cancelled) {
          setToast({ show: true, message: "Could not load saved cookie settings.", type: "error" });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = (field, value) =>
    setSettings((prev) => ({ ...prev, [field]: value }));

  // --- Drag placement -------------------------------------------------------
  // The notice is dragged around the preview and snaps to the nearest of nine
  // anchors. Snapping is what keeps the result responsive: a raw pixel offset
  // chosen on a desktop stage would not survive a phone viewport.
  const applyPointer = useCallback((clientX, clientY) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xRatio = (clientX - rect.left) / rect.width;
    const yRatio = (clientY - rect.top) / rect.height;
    setSettings((prev) => {
      const next = nearestPosition(xRatio, yRatio);
      return prev.position === next ? prev : { ...prev, position: next };
    });
  }, []);

  const handlePointerDown = (event) => {
    event.preventDefault();
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setIsDragging(true);
    applyPointer(event.clientX, event.clientY);
  };

  const handlePointerMove = (event) => {
    if (!isDragging) return;
    applyPointer(event.clientX, event.clientY);
  };

  const endDrag = (event) => {
    if (!isDragging) return;
    if (event.currentTarget.releasePointerCapture) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch (_) {
        // Pointer was already released; nothing to undo.
      }
    }
    setIsDragging(false);
  };

  // Keyboard equivalent, so placement is not mouse-only.
  const handleStageKeyDown = (event) => {
    const index = COOKIE_POSITIONS.indexOf(settings.position);
    if (index === -1) return;
    let next = index;
    if (event.key === "ArrowLeft") next = index % 3 === 0 ? index : index - 1;
    else if (event.key === "ArrowRight") next = index % 3 === 2 ? index : index + 1;
    else if (event.key === "ArrowUp") next = index < 3 ? index : index - 3;
    else if (event.key === "ArrowDown") next = index > 5 ? index : index + 3;
    else return;
    event.preventDefault();
    setField("position", COOKIE_POSITIONS[next]);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = normalizeCookieSettings(settings);
      await update(ref(db, COOKIE_SETTINGS_PATH), payload);
      setSettings(payload);
      pulseLogger.info("settings_update", "cookie_settings_updated", {
        context: { position: payload.position, enabled: payload.enabled },
      });
      showToast("Cookie settings saved. The site picks them up on next load.");
    } catch (error) {
      pulseLogger.error("settings_update", "cookie_settings_failed", { error });
      showToast("Failed to save cookie settings.", "error");
    }
    setIsSaving(false);
  };

  const handleReset = () => {
    setSettings(DEFAULT_COOKIE_SETTINGS);
    showToast("Reset to defaults. Save to apply.");
  };

  const positionParts = settings.position.split("-");
  const vertical = positionParts[0];
  const horizontal = positionParts[1];

  const previewAlign = {
    display: "flex",
    alignItems:
      vertical === "top" ? "flex-start" : vertical === "bottom" ? "flex-end" : "center",
    justifyContent:
      horizontal === "left" ? "flex-start" : horizontal === "right" ? "flex-end" : "center",
  };

  const ghostWidth = Math.round((settings.width / COOKIE_WIDTH_MAX) * 72) + 22;

  return (
    <div className="cd-page">
      <div className="cd-page__head">
        <div>
          <h1 className="cd-h1">Cookie Settings</h1>
          <p className="cd-sub">
            Where the cookie notice sits on the public site, how large it is, and how it behaves.
          </p>
        </div>
        <button type="button" onClick={handleReset} className="cd-btn cd-btn--ghost cd-btn--sm">
          <RotateCcw aria-hidden="true" />
          <span>Reset defaults</span>
        </button>
      </div>

      {/* ---------------- Placement and size ---------------- */}
      <section className="cd-panel">
        <div className="cd-panel__head">
          <div className="min-w-0">
            <h2 className="cd-h2">Placement and Size</h2>
            <p className="cd-meta mt-1">
              Drag the notice onto any of the nine positions, or focus the stage and use the arrow
              keys.
            </p>
          </div>
          <span className="cd-meta font-medium">{POSITION_LABELS[settings.position]}</span>
        </div>

        <div className="cd-panel__body grid gap-5 sm:grid-cols-[360px_1fr] sm:items-start">
          <div
            ref={stageRef}
            role="application"
            tabIndex={0}
            aria-label="Cookie notice placement. Use the arrow keys to move it."
            onKeyDown={handleStageKeyDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="cd-cookie-stage"
            style={previewAlign}
          >
            <div className="cd-cookie-stage__grid" aria-hidden="true">
              {COOKIE_POSITIONS.map((pos) => (
                <span
                  key={pos}
                  className={
                    settings.position === pos
                      ? "cd-cookie-stage__cell is-active"
                      : "cd-cookie-stage__cell"
                  }
                />
              ))}
            </div>

            <div
              onPointerDown={handlePointerDown}
              className={isDragging ? "cd-cookie-ghost is-dragging" : "cd-cookie-ghost"}
              style={{ width: `${ghostWidth}%`, padding: `${settings.padding}px` }}
            >
              <Move aria-hidden="true" className="h-3.5 w-3.5 shrink-0 opacity-60" />
              <span className="cd-cookie-ghost__text">{settings.message}</span>
              <span className="cd-cookie-ghost__btns">
                <span>{settings.rejectLabel}</span>
                <span className="is-primary">{settings.acceptLabel}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-2">
              <span className="cd-label">
                Box width <span className="cd-meta">({settings.width}px)</span>
              </span>
              <input
                type="range"
                min={COOKIE_WIDTH_MIN}
                max={COOKIE_WIDTH_MAX}
                step={10}
                value={settings.width}
                onChange={(e) => setField("width", Number(e.target.value))}
                className="cd-range"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="cd-label">
                Inner padding <span className="cd-meta">({settings.padding}px)</span>
              </span>
              <input
                type="range"
                min={COOKIE_PADDING_MIN}
                max={COOKIE_PADDING_MAX}
                step={1}
                value={settings.padding}
                onChange={(e) => setField("padding", Number(e.target.value))}
                className="cd-range"
              />
            </label>
          </div>
        </div>
      </section>

      {/* ---------------- Two columns of behaviour settings ---------------- */}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <section className="cd-panel">
          <div className="cd-panel__head">
            <div className="min-w-0">
              <h2 className="cd-h2">Master Switches</h2>
              <p className="cd-meta mt-1">Turn whole features off across the site.</p>
            </div>
            <Cookie aria-hidden="true" className="h-5 w-5 shrink-0 opacity-60" />
          </div>

          <div className="cd-panel__body flex flex-col gap-5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="cd-label">Cookie popup</span>
                <span className="cd-meta">
                  Off hides the notice entirely. Visitors are never asked and no consent is
                  recorded.
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Cookie popup"
                checked={settings.enabled}
                onChange={(e) => setField("enabled", e.target.checked)}
                className="cd-switch"
              />
            </label>

            <hr className="cd-divider" />

            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="cd-label">Location access request</span>
                <span className="cd-meta">
                  Off keeps today&apos;s behaviour, where location is estimated from IP alone. On
                  asks the browser for precise GPS after the visitor accepts, which shows them a
                  permission prompt.
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Location access request"
                checked={settings.locationRequest}
                onChange={(e) => setField("locationRequest", e.target.checked)}
                className="cd-switch"
              />
            </label>
          </div>
        </section>

        <section className="cd-panel">
          <div className="cd-panel__head">
            <div className="min-w-0">
              <h2 className="cd-h2">Page Behaviour</h2>
              <p className="cd-meta mt-1">How much the notice interrupts the visitor.</p>
            </div>
          </div>

          <div className="cd-panel__body flex flex-col gap-5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="cd-label">Blur background</span>
                <span className="cd-meta">
                  Dims and blurs the page behind the notice so the choice is the only thing in
                  focus.
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Blur background"
                checked={settings.blurBackdrop}
                onChange={(e) => setField("blurBackdrop", e.target.checked)}
                className="cd-switch"
              />
            </label>

            <hr className="cd-divider" />

            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="cd-label">Lock scroll</span>
                <span className="cd-meta">
                  Stops the page scrolling until a choice is made. Some privacy regimes treat a
                  forced choice as invalid consent, so check your obligations before enabling this.
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Lock scroll"
                checked={settings.lockScroll}
                onChange={(e) => setField("lockScroll", e.target.checked)}
                className="cd-switch"
              />
            </label>
          </div>
        </section>
      </div>

      {/* ---------------- Copy ---------------- */}
      <section className="cd-panel">
        <div className="cd-panel__head">
          <div className="min-w-0">
            <h2 className="cd-h2">Notice Text</h2>
            <p className="cd-meta mt-1">What the visitor reads, and what the buttons say.</p>
          </div>
        </div>

        <div className="cd-panel__body flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="cd-label">Message</span>
            <textarea
              rows={3}
              value={settings.message}
              onChange={(e) => setField("message", e.target.value)}
              className="cd-input"
              placeholder="Essential cookies run this site."
            />
            <span className="cd-meta">
              The cookie policy link always follows this text, so visitors keep a route to the full
              policy.
            </span>
          </label>

          <div className="grid gap-5 sm:grid-cols-3">
            <label className="flex flex-col gap-2">
              <span className="cd-label">Accept button</span>
              <input
                type="text"
                value={settings.acceptLabel}
                onChange={(e) => setField("acceptLabel", e.target.value)}
                className="cd-input"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="cd-label">Reject button</span>
              <input
                type="text"
                value={settings.rejectLabel}
                onChange={(e) => setField("rejectLabel", e.target.value)}
                className="cd-input"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="cd-label">Policy link text</span>
              <input
                type="text"
                value={settings.policyLinkLabel}
                onChange={(e) => setField("policyLinkLabel", e.target.value)}
                className="cd-input"
              />
            </label>
          </div>
        </div>

        <div className="cd-panel__foot">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoading}
            aria-busy={isSaving}
            className="cd-btn"
          >
            {isSaving && <span className="cd-spinner keep-motion" aria-hidden="true" />}
            {isSaving ? "Saving..." : "Save Cookie Settings"}
          </button>
        </div>
      </section>

      <div
        role="status"
        aria-live="polite"
        className={`cd-toast transition-opacity ${
          toast.show ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {toast.type === "success" ? (
          <CircleCheck aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
        ) : (
          <CircleAlert aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
        )}
        <p className="font-medium">{toast.message}</p>
      </div>
    </div>
  );
}
