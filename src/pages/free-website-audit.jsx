// src/pages/free-website-audit.jsx
// Free lead audit (design reference: #view-audit). Handoff doc, section 4:
// the existing quiz cut from 16 steps to 7, the trade picker is question 1, the email
// is asked at question 3 so a partial answer is still a lead, and no site nav here.
import { useEffect, useRef, useState } from "react";
import Seo, { SITE_URL, ORG_ID } from "../components/Essential/Seo";
import SiteLayout from "../components/Site/SiteLayout";
import { QUESTIONS, TOTAL_QUESTIONS } from "../content/auditQuiz";
import { money } from "../content/homeContent";
import { track } from "../lib/track";

const CONTACT_STEP = QUESTIONS.findIndex((q) => q.type === "contact");

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function OptionGrid({ q, value, onPick, invalid }) {
  const multi = q.type === "multi";
  return (
    <div
      className={"trades" + (q.oneColumn ? " trades--one" : "")}
      role="group"
      aria-labelledby="q-title"
      aria-invalid={invalid ? "true" : undefined}
    >
      {q.options.map((o) => {
        const pressed = multi ? (value || []).includes(o.value) : value === o.value;
        return (
          <button key={o.value} type="button" aria-pressed={pressed ? "true" : "false"} onClick={() => onPick(o.value)}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const AUDIT_PATH = "/free-website-audit";
const AUDIT_APP_ID = `${SITE_URL}${AUDIT_PATH}#app`;
const AUDIT_SCHEMA = {
  "@type": "WebApplication",
  "@id": AUDIT_APP_ID,
  name: "CloseDesk Free Lead Audit",
  url: `${SITE_URL}${AUDIT_PATH}`,
  description:
    "Answer 7 questions in about 90 seconds and get a PDF report of your coverage gap, what it is worth in dollars a month, and where leads slip away.",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  audience: { "@type": "BusinessAudience", audienceType: "US home-service companies" },
  provider: { "@id": ORG_ID },
  isPartOf: { "@id": `${SITE_URL}/#website` },
  mainEntityOfPage: { "@id": `${SITE_URL}${AUDIT_PATH}#webpage` },
};

export default function FreeLeadAudit() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ channels: [] });
  const [contact, setContact] = useState({ name: "", company: "", email: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("quiz"); // quiz | working | done | error
  const [report, setReport] = useState(null);
  const lead = useRef(null); // { leadId, token }
  const started = useRef(false);
  const titleRef = useRef(null);

  const q = QUESTIONS[step];

  // Move focus to the new question for keyboard and screen-reader users.
  useEffect(() => {
    if (status === "quiz" && step > 0 && titleRef.current) titleRef.current.focus();
  }, [step, status]);

  useEffect(() => {
    if (status === "done" && report) track("audit_complete", { trade: report.trade, tier: report.tier || "none" });
  }, [status, report]);

  const pick = (value) => {
    setErrors({});
    if (q.type === "multi") {
      setAnswers((a) => {
        const list = a[q.id] || [];
        return { ...a, [q.id]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
      });
    } else {
      setAnswers((a) => ({ ...a, [q.id]: value }));
    }
  };

  const validate = () => {
    if (q.type === "single" && !answers[q.id]) return { [q.id]: "Please pick one." };
    if (q.type === "multi" && !(answers[q.id] || []).length) return { [q.id]: "Please pick at least one." };
    if (q.type === "number") {
      const v = answers[q.id];
      if (v === undefined || v === "" || Number.isNaN(Number(v)) || Number(v) < q.min || Number(v) > q.max) {
        return { [q.id]: `Please enter a number from ${q.min} to ${q.max.toLocaleString("en-US")}.` };
      }
    }
    if (q.type === "contact") {
      const e = {};
      if (!contact.name.trim()) e.name = "Please enter your name.";
      if (!contact.company.trim()) e.company = "Please enter your company.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email.trim())) e.email = "Please enter a valid email.";
      return e;
    }
    return {};
  };

  const generate = async () => {
    setStatus("working");
    try {
      const { ok, data } = await postJson("/api/generate-audit", {
        answers,
        contact,
        leadId: lead.current?.leadId,
        token: lead.current?.token,
      });
      if (!ok || !data.success) throw new Error(data.error || "failed");
      setReport(data.report);
      setStatus("done");
    } catch (_) {
      setStatus("error");
    }
  };

  const next = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    if (step === 0 && !started.current) {
      started.current = true;
      track("audit_start", { trade: answers.industry });
    }

    if (step === CONTACT_STEP && !lead.current) {
      setBusy(true);
      try {
        const { ok, status: code, data } = await postJson("/api/audit-lead", { action: "create", ...contact, answers });
        if (ok && data.success) lead.current = { leadId: data.leadId, token: data.token };
        else if (code === 400 && data.errors) {
          setErrors(data.errors);
          setBusy(false);
          return;
        }
        // Any other failure: carry on; the report step saves the lead instead.
      } catch (_) {
        /* carry on */
      }
      setBusy(false);
    } else if (step > CONTACT_STEP && lead.current) {
      postJson("/api/audit-lead", { action: "update", ...lead.current, answers }).catch(() => {});
    }

    if (step < TOTAL_QUESTIONS - 1) setStep(step + 1);
    else generate();
  };

  const back = () => {
    setErrors({});
    if (step > 0) setStep(step - 1);
  };

  const errorText = Object.values(errors)[0];
  const fieldInvalid = (id) => (errors[id] ? "true" : undefined);

  return (
    <SiteLayout headerVariant="minimal" mainClassName="page">
      <Seo
        title="Free Lead Audit for Home-Service Companies | CloseDesk"
        description="Answer 7 questions in about 90 seconds and get a PDF report of your coverage gap, what it is worth in dollars a month, and where leads slip away. Free."
        path={AUDIT_PATH}
        about={AUDIT_APP_ID}
        breadcrumb={[{ name: "Free lead audit", path: AUDIT_PATH }]}
        schema={[AUDIT_SCHEMA]}
      />
      <div className="wrap two">
        <div className="col" style={{ gap: 22 }}>
          <span className="mono">Free lead audit · 90 seconds</span>
          <h1>Find out what your unanswered leads cost you.</h1>
          <p className="lead">Answer a few questions about your business. You get a PDF report on the spot. No call required.</p>
          <ul className="checks">
            <li><b>Your coverage gap</b><span>How many hours a week nobody can answer, during the day and after hours, and how many leads likely arrive in them.</span></li>
            <li><b>What it&apos;s worth</b><span>An estimate in dollars a month, using your own average ticket.</span></li>
            <li><b>Where they slip away</b><span>Phone, website or messages, and the fix for each.</span></li>
          </ul>
        </div>

        {status === "quiz" && (
          <form className="frame panel" onSubmit={next} noValidate>
            <div className="progress" aria-hidden="true"><i style={{ width: `${((step + 1) / TOTAL_QUESTIONS) * 100}%` }} /></div>
            <span className="mono">Question {step + 1} of {TOTAL_QUESTIONS}</span>
            <h3 id="q-title" ref={titleRef} tabIndex={-1}>{q.title}</h3>
            {q.hint && <p className="quiz__hint">{q.hint}</p>}

            {(q.type === "single" || q.type === "multi") && (
              <OptionGrid q={q} value={answers[q.id]} onPick={pick} invalid={Boolean(errors[q.id])} />
            )}

            {q.type === "contact" && (
              <div className="quiz__fields">
                <label className="field" htmlFor="a-name">Your name
                  <input id="a-name" autoComplete="name" value={contact.name} aria-invalid={fieldInvalid("name")} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                </label>
                <label className="field" htmlFor="a-company">Company
                  <input id="a-company" autoComplete="organization" value={contact.company} aria-invalid={fieldInvalid("company")} onChange={(e) => setContact({ ...contact, company: e.target.value })} />
                </label>
                <label className="field" htmlFor="a-email">Email
                  <input id="a-email" type="email" autoComplete="email" inputMode="email" value={contact.email} aria-invalid={fieldInvalid("email")} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                </label>
              </div>
            )}

            {q.type === "number" && (
              <label className="field" htmlFor={`a-${q.id}`}>{q.label}
                <input
                  id={`a-${q.id}`}
                  type="number"
                  inputMode="numeric"
                  min={q.min}
                  max={q.max}
                  step={q.step}
                  value={answers[q.id] ?? ""}
                  aria-invalid={fieldInvalid(q.id)}
                  onChange={(e) => {
                    setErrors({});
                    setAnswers((a) => ({ ...a, [q.id]: e.target.value }));
                  }}
                />
              </label>
            )}

            {errorText && <p className="err" role="alert">{errorText}</p>}

            <div className="quiz__nav">
              <button className="btn" type="submit" disabled={busy}>
                {busy ? "Saving…" : step === TOTAL_QUESTIONS - 1 ? "Get my report" : "Next"}
              </button>
              {step > 0 && <button type="button" className="linkbtn" onClick={back}>Back</button>}
            </div>
            <p className="small muted">Free. No obligation. Your answers are never shared.</p>
          </form>
        )}

        {status === "working" && (
          <div className="frame panel" role="status" aria-live="polite">
            <div className="progress" aria-hidden="true"><i style={{ width: "100%" }} /></div>
            <div className="working">
              <span className="mono">Building your report</span>
              <h3>Working out your coverage gap and what it&apos;s worth…</h3>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="frame panel" role="alert">
            <span className="mono">Something went wrong</span>
            <h3>We could not build your report just now.</h3>
            <p className="small muted">Your answers are saved. Please try again.</p>
            <div className="quiz__nav">
              <button type="button" className="btn" onClick={generate}>Try again</button>
            </div>
          </div>
        )}

        {status === "done" && report && (
          <div className="frame panel report" aria-live="polite">
            <span className="mono">Your report is ready</span>
            <h3>{contact.name.split(" ")[0] || "Here it is"}, here is what your unanswered leads cost you.</h3>

            <div>
              <span className="mono">Your coverage gap</span>
              <p><b>{report.coverage.gapHours} hours a week</b> nobody can answer.</p>
              <p className="small muted">You told us you miss about {report.coverage.missedLeads} leads a week.</p>
            </div>

            <div className="report__worth">
              <span className="mono">What it&apos;s worth</span>
              <b>{money(report.worth.monthly)} a month</b>
              <span className="muted">{money(report.worth.yearly)} a year going to whoever answered.</span>
            </div>

            {report.channels.length > 0 && (
              <div>
                <span className="mono">Where they slip away</span>
                <ul className="report__list">
                  {report.channels.map((c) => (
                    <li key={c.channel}><b>{c.channel}</b><span>{c.fix}</span></li>
                  ))}
                </ul>
              </div>
            )}

            {report.aiInsights.length > 0 && (
              <div>
                <span className="mono">Leaks we found</span>
                <ul className="report__list">
                  {report.aiInsights.map((i) => (
                    <li key={i.title}><b>{i.title}</b><span>{i.analysis} {i.fix}</span></li>
                  ))}
                </ul>
              </div>
            )}

            <div className="quiz__nav">
              <button
                type="button"
                className="btn"
                onClick={() => import("../lib/auditPdf").then((m) => m.downloadAuditPdf(report))}
              >
                Download my PDF report
              </button>
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
