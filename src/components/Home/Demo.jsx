// src/components/Home/Demo.jsx
// "See it handle a lead, start to finish." Two tabs: Phone call (call screen with
// waveform and transcript) and Website chat. The lead card
// fills in as the conversation plays. Complete on page load; animates only on a tab
// click or Replay (handoff doc, section 3). Content lives in src/content/homeContent.js.
import { useCallback, useEffect, useRef, useState } from "react";
import { SCRIPTS, CHANNELS } from "@/content/homeContent";
import { track } from "@/lib/track";
import { RecordingPlayer } from "./MediaPlayers";

const STEP_MS = 1200;

function mmss(s) {
  return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + (s % 60)).slice(-2);
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

const WAVE_BARS = Array.from({ length: 40 }, (_, i) => i);

function CallStage({ s, shown, timer, recording }) {
  return (
    <div className="call">
      <div className="call__head">
        <div className="call__icon"><PhoneIcon /></div>
        <div className="call__who">
          <b>Live call · answered by CloseDesk</b>
          <span className="small muted">{s.num} · {s.time}</span>
        </div>
        <span className="call__timer">{timer}</span>
      </div>
      <div className="wave" aria-hidden="true">
        {WAVE_BARS.map((i) => <i key={i} />)}
      </div>
      <span className="mono">Live transcript</span>
      <div className="caps">
        {s.msgs.slice(0, shown).map(([who, text], i) => (
          <p key={i} className={who === "us" ? "us" : undefined}>
            <b>{who === "us" ? "CloseDesk" : s.them}</b>
            <span>{text}</span>
          </p>
        ))}
      </div>
      {/* Pilot recording when supplied; otherwise the slot line is removed (section 5). */}
      <RecordingPlayer recording={recording} />
    </div>
  );
}

function ThreadStage({ s, shown }) {
  return (
    <div className="thread">
      <div className="thread__head">
        <span className="thread__dot">YC</span>
        <div>
          <b>Your Company</b>
          <div className="small muted">{"Website chat · " + s.time}</div>
        </div>
      </div>
      {s.msgs.slice(0, shown).map(([who, text], i) => (
        <p key={i} className={"msg msg--" + who}>
          {text}
        </p>
      ))}
    </div>
  );
}

export default function Demo({ recording }) {
  const [ch, setCh] = useState("phone");
  const s = SCRIPTS[ch];
  // Complete on load (the design calls show("phone", false) on start).
  const [shown, setShown] = useState(s.msgs.length);
  const [filled, setFilled] = useState(s.fields.length);
  const [timer, setTimer] = useState("01:12");
  const stepTimer = useRef(null);
  const clockTimer = useRef(null);

  const stop = () => {
    clearTimeout(stepTimer.current);
    clearInterval(clockTimer.current);
  };
  useEffect(() => stop, []);

  const play = useCallback((channel, animate) => {
    stop();
    const script = SCRIPTS[channel];
    setCh(channel);

    if (!animate || prefersReducedMotion()) {
      setShown(script.msgs.length);
      setFilled(script.fields.length);
      setTimer("01:12");
      return;
    }

    setShown(0);
    setFilled(0);
    if (script.kind === "call") {
      let sec = 0;
      setTimer("00:00");
      clockTimer.current = setInterval(() => {
        sec += 1;
        setTimer(mmss(sec * 6));
      }, 600);
    }

    let i = 0;
    const next = () => {
      if (i < script.msgs.length) {
        i += 1;
        setShown(i);
        setFilled(Math.min(script.fields.length - 2, Math.floor((i * (script.fields.length - 2)) / script.msgs.length)));
        stepTimer.current = setTimeout(next, STEP_MS);
      } else {
        setFilled(script.fields.length);
        clearInterval(clockTimer.current);
      }
    };
    next();
  }, []);

  const onTab = (channel) => {
    track("demo_tab", { channel });
    play(channel, true);
  };
  const onReplay = () => {
    track("demo_tab", { channel: ch, replay: true });
    play(ch, true);
  };

  const onTabKey = (e) => {
    const idx = CHANNELS.indexOf(ch);
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % CHANNELS.length;
    if (e.key === "ArrowLeft") nextIdx = (idx - 1 + CHANNELS.length) % CHANNELS.length;
    if (nextIdx === null) return;
    e.preventDefault();
    onTab(CHANNELS[nextIdx]);
    document.getElementById(`tab-${CHANNELS[nextIdx]}`)?.focus();
  };

  return (
    <div className="frame" style={{ overflow: "hidden" }}>
      <div className="demo__bar">
        <div className="tabs" role="tablist" aria-label="Channel" onKeyDown={onTabKey}>
          {CHANNELS.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              id={`tab-${c}`}
              aria-selected={ch === c ? "true" : "false"}
              aria-controls="stage"
              tabIndex={ch === c ? 0 : -1}
              onClick={() => onTab(c)}
            >
              {SCRIPTS[c].label}
            </button>
          ))}
        </div>
        <button type="button" className="linkbtn" onClick={onReplay}>Replay</button>
      </div>
      <div className="demo__body">
        <div className="pane" id="stage" role="tabpanel" aria-labelledby={`tab-${ch}`} aria-live="polite">
          {s.kind === "call" ? (
            <CallStage s={s} shown={shown} timer={timer} recording={recording} />
          ) : (
            <ThreadStage s={s} shown={shown} />
          )}
        </div>
        <div className="pane">
          <div className="pane__head">
            <span className="mono">Lead captured</span>
            <span className="small muted">What your team gets</span>
          </div>
          <div className="leadcard">
            <div className="leadcard__top">
              <h3>{s.job}</h3>
              <span className="pill">{s.pill}</span>
            </div>
            <dl className="fields">
              {s.fields.map(([label, value, isKey], i) => {
                const isFilled = i < filled;
                return [
                  <dt key={`t${i}`}>{label}</dt>,
                  <dd key={`d${i}`} className={isFilled ? (isKey ? "is-key" : undefined) : "is-empty"}>
                    {isFilled ? value : "listening"}
                  </dd>,
                ];
              })}
            </dl>
          </div>
          <p className="small muted">{s.note}</p>
        </div>
      </div>
    </div>
  );
}
