// src/pages/founding25.jsx
// Private offer page (design reference: #view-founding25). Handoff doc, section 4:
// - direct link only: no link from any public page, header, footer or sitemap,
//   and not listed in robots.txt (that file is public and would reveal the address);
// - <meta name="robots" content="noindex, nofollow"> (Seo noindex) plus the
//   X-Robots-Tag header (next.config.js);
// - the form goes to the CRM (Pulse) with a team notification and a real confirmation;
// - spots left is one editable setting (privateOffer.spotsLeft in site settings).
import { useState } from "react";
import Seo from "../components/Essential/Seo";
import SiteLayout from "../components/Site/SiteLayout";
import { getSiteSettings, SETTINGS_REVALIDATE_SECONDS } from "../config/siteSettings";
import { track } from "../lib/track";

const TRADES = ["HVAC", "Plumbing", "Restoration", "Roofing", "Electrical", "Other"];

export default function FoundingClients({ spotsLeft, totalSpots, guarantee, pricing }) {
  const [form, setForm] = useState({ name: "", company: "", phone: "", trade: "HVAC" });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null); // { firstName }
  const [failure, setFailure] = useState("");

  const set = (key) => (e) => {
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Please enter your name.";
    if (!form.company.trim()) found.company = "Please enter your company.";
    if (form.phone.replace(/\D/g, "").length < 7) found.phone = "Please enter a valid phone number.";
    setErrors(found);
    setFailure("");
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      const res = await fetch("/api/founding-application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        track("founding_submit", { trade: form.trade });
        setSent({ firstName: data.firstName || form.name.split(" ")[0] });
      } else if (data.errors) {
        setErrors(data.errors);
      } else {
        setFailure(data.error || "We could not send your request. Please try again.");
      }
    } catch (_) {
      setFailure("We could not send your request. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const errorText = Object.values(errors).find(Boolean) || failure;
  const invalid = (key) => (errors[key] ? "true" : undefined);

  return (
    <SiteLayout mainClassName="page">
      <Seo title="CloseDesk Founding 25" description="" noindex />
      <div className="wrap two">
        <div className="col" style={{ gap: 22 }}>
          <span className="mono">
            Private invitation · Founding 25
            {spotsLeft != null ? ` · ${spotsLeft} of ${totalSpots} spots left` : ""}
          </span>
          <h1>You&apos;re invited to be a founding client.</h1>
          <p className="lead">
            This page isn&apos;t on our public site. We&apos;re taking 25 founding clients who help us build a public track record. In
            return you pay less than everyone after you, for as long as you stay.
          </p>
          <ul className="checks">
            <li>
              <b>$250 to $350 a month, locked for life</b>
              <span>{pricing.confirmed ? `Public pricing is ${pricing.monthly}. ` : ""}Your rate never goes up.</span>
            </li>
            <li>
              <b>{pricing.confirmed ? `The ${pricing.build} build, included` : "The build, included"}</b>
              <span>Audit, setup for your trade and service area, install and testing.</span>
            </li>
            <li><b>Phone, website chat and messaging</b><span>Connected to your calendar and software, with your own Pulse login.</span></li>
            <li><b>60 days of hands-on tuning</b><span>We review real conversations with you and tighten the flow.</span></li>
            {guarantee && guarantee.leads != null && (
              <li>
                <b>The guarantee</b>
                <span>If CloseDesk hasn&apos;t captured at least {guarantee.leads} leads in your first 30 days, you don&apos;t pay for the first month.</span>
              </li>
            )}
            <li><b>Nothing to pay on this page</b><span>You commit only after the call.</span></li>
          </ul>
        </div>

        {sent ? (
          <div className="frame panel" role="status" aria-live="polite">
            <div className="confirm">
              <b>Thanks, {sent.firstName}. Your spot request is in.</b>
              We call within one business day, in your business hours, and tell you plainly if CloseDesk isn&apos;t a fit.
            </div>
            <p className="small muted">Nothing to pay. You commit only after the call.</p>
          </div>
        ) : (
          <form className="frame panel" onSubmit={submit} noValidate>
            <label className="field" htmlFor="f-name">Your name
              <input id="f-name" autoComplete="name" value={form.name} onChange={set("name")} aria-invalid={invalid("name")} />
            </label>
            <label className="field" htmlFor="f-co">Company
              <input id="f-co" autoComplete="organization" value={form.company} onChange={set("company")} aria-invalid={invalid("company")} />
            </label>
            <label className="field" htmlFor="f-phone">Best phone number
              <input id="f-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} aria-invalid={invalid("phone")} />
            </label>
            <label className="field" htmlFor="f-trade">Trade
              <select id="f-trade" value={form.trade} onChange={set("trade")} aria-invalid={invalid("trade")}>
                {TRADES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            {errorText && <p className="err" role="alert">{errorText}</p>}
            <button className="btn" type="submit" disabled={sending}>{sending ? "Sending…" : "Claim my spot"}</button>
            <p className="small muted">Four fields. We call within one business day, in your business hours, and tell you plainly if CloseDesk isn&apos;t a fit.</p>
          </form>
        )}
      </div>
    </SiteLayout>
  );
}

export async function getStaticProps() {
  const s = await getSiteSettings();
  const offer = s.privateOffer || {};
  return {
    props: {
      spotsLeft: offer.spotsLeft ?? null,
      totalSpots: offer.totalSpots ?? 25,
      guarantee: s.guarantee || null,
      pricing: s.pricing && s.pricing.confirmed
        ? { confirmed: true, monthly: s.pricing.monthly, build: s.pricing.build }
        : { confirmed: false },
    },
    revalidate: SETTINGS_REVALIDATE_SECONDS,
  };
}
