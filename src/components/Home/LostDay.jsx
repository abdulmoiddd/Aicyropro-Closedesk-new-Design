// src/components/Home/LostDay.jsx
// The dark "lost day" section. Each ticket is stamped LOST as it passes the middle of
// the screen and the total counts up; on a phone the total sticks under the header.
// Calculator: missed leads per week x average ticket x 52, shown monthly and yearly.
// Tickets live in src/content/homeContent.js (TICKETS); the total and rows rebuild from it.
import { useEffect, useRef, useState } from "react";
import { TICKETS, money } from "@/content/homeContent";
import { track } from "@/lib/track";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Calculator({ calcRef }) {
  const [leads, setLeads] = useState("4");
  const [ticket, setTicket] = useState("500");
  const reported = useRef(null);

  const l = Math.max(0, Number(leads) || 0);
  const t = Math.max(0, Number(ticket) || 0);
  const yearly = l * t * 52;

  // calculator_used: once the visitor pauses after changing either field.
  const onChange = (setter, field) => (e) => {
    setter(e.target.value);
    clearTimeout(reported.current);
    reported.current = setTimeout(() => track("calculator_used", { field }), 800);
  };
  useEffect(() => () => clearTimeout(reported.current), []);

  return (
    <div className="calc" ref={calcRef}>
      <div className="col">
        <h3 style={{ fontSize: 26 }}>Now use your numbers.</h3>
        <div className="calc__inputs">
          <label htmlFor="calc-leads">
            Leads you miss in a week
            <input id="calc-leads" type="number" min="0" max="200" value={leads} inputMode="numeric" onChange={onChange(setLeads, "leads")} />
          </label>
          <label htmlFor="calc-ticket">
            Your average ticket ($)
            <input id="calc-ticket" type="number" min="0" max="50000" step="50" value={ticket} inputMode="numeric" onChange={onChange(setTicket, "ticket")} />
          </label>
        </div>
      </div>
      <div className="calc__out" aria-live="polite">
        <span className="mono">That is about</span>
        <b>{money(yearly / 12)}</b>
        <span className="muted">a month going to whoever answered. <span>{money(yearly)}</span> a year.</span>
      </div>
    </div>
  );
}

export default function LostDay() {
  const cardRefs = useRef([]);
  const calcRef = useRef(null);
  const amtRef = useRef(null);
  const [lost, setLost] = useState(() => TICKETS.map(() => false));
  const [clock, setClock] = useState("12:40 PM");
  const [progress, setProgress] = useState(0);
  const [hasLoss, setHasLoss] = useState(false);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    let shown = 0;
    let target = 0;
    let raf = null;
    let queued = false;

    const tick = () => {
      const d = target - shown;
      if (Math.abs(d) < 1 || reduce) {
        shown = target;
        raf = null;
      } else {
        shown += d * 0.2;
        raf = requestAnimationFrame(tick);
      }
      if (amtRef.current) amtRef.current.textContent = money(shown);
    };

    const update = () => {
      queued = false;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      let sum = 0;
      let c = "12:40 PM";
      let p = 0;
      const flags = TICKETS.map((t, i) => {
        const card = cardRefs.current[i];
        if (!card) return false;
        const top = card.getBoundingClientRect().top;
        const isLost = top < vh * 0.42;
        if (top < vh * 0.85) {
          c = t.time;
          p = t.progress;
        }
        if (isLost) sum += t.value;
        return isLost;
      });
      if (calcRef.current && calcRef.current.getBoundingClientRect().top < vh * 0.9) {
        c = "7:02 AM";
        p = 1;
      }
      setLost((prev) => (prev.every((v, i) => v === flags[i]) ? prev : flags));
      setClock(c);
      setProgress(p);
      setHasLoss(sum > 0);
      if (sum !== target) {
        target = sum;
        if (!raf) raf = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="night band" id="night">
      <div className="wrap">
        <div className="night__open">
          <div className="col">
            <span className="mono">Without it</span>
            <h2>Here is the same day with nobody free to answer.</h2>
            <p className="lead">
              Someone with water on the floor contacts a few companies and hires the first one that answers. Your phone
              shows a couple of missed calls. It doesn&apos;t show what they were worth.
            </p>
          </div>
          <div className="phone" role="img" aria-label="A phone lock screen at 7:02 AM showing missed calls and an unanswered website form from overnight">
            <div className="phone__clock">7:02</div>
            <div className="phone__date">Tuesday morning</div>
            <div className="note"><div className="note__top"><b>Missed call</b><span>1:03 AM</span></div><p>(817) •••-••42. No voicemail.</p></div>
            <div className="note"><div className="note__top"><b>Website form</b><span>9:47 PM</span></div><p>&quot;Sink is backing up, can someone come tonight?&quot;</p></div>
            <div className="note"><div className="note__top"><b>Missed call</b><span>2:15 PM</span></div><p>(682) •••-••77. Hung up on hold.</p></div>
          </div>
        </div>

        <div className="night__grid">
          <ol className="night__list">
            {TICKETS.map((t, n) => (
              <li key={t.time} className={"ticket" + (lost[n] ? " is-lost" : "")} ref={(el) => (cardRefs.current[n] = el)}>
                <div className="ticket__top">
                  <span className="mono"><b>{t.time}</b>{t.via ? "  " + t.via : ""}</span>
                  <span className="mono">Lead {n + 1} of {TICKETS.length}</span>
                </div>
                <p className="ticket__msg">{t.msg}</p>
                <div className="ticket__foot">
                  <span className="mono ticket__state">{t.job} · {lost[n] ? "hired someone else" : "waiting for a reply"}</span>
                  <span className="ticket__val">{money(t.value)}</span>
                </div>
                <span className="ticket__stamp">LOST</span>
              </li>
            ))}
          </ol>
          <aside className={"total" + (hasLoss ? " has-loss" : "")} aria-live="polite">
            <span className="mono">Lost in one day</span>
            <p className="total__amt" ref={amtRef}>$0</p>
            <div className="total__clock mono"><span>12:40 PM</span><b>{clock}</b><span>7:02 AM</span></div>
            <div className="total__bar"><i style={{ width: `${progress * 100}%` }} /></div>
            <ul className="total__rows">
              {TICKETS.map((t, n) => (
                <li key={t.time} className={lost[n] ? "is-lost" : undefined}>
                  <span>{t.time} · {t.job}</span>
                  <span>{money(t.value)}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
        <p className="small muted" style={{ marginTop: 20 }}>Example day. Ticket values are typical repair prices, not client data.</p>
        <Calculator calcRef={calcRef} />
      </div>
    </section>
  );
}
