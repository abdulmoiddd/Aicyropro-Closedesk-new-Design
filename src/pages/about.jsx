// src/pages/about.jsx
// Entity page: who builds and runs CloseDesk. Facts only from src/config/brand.js and the site.
// Deliberately omitted until the owner supplies them: founder bio and photo, founding year, team
// size, US address, and any data-handling detail (retention, call recording, subprocessors).
import Seo from "@/components/Essential/Seo";
import SiteLayout from "@/components/Site/SiteLayout";
import { BRAND } from "@/config/brand";

const TITLE = "About CloseDesk by Aicyro";
const UPDATED = "2026-12-04";

export default function About() {
  return (
    <SiteLayout mainClassName="page">
      <Seo
        path="/about"
        title="About CloseDesk and Aicyro Solutions"
        description="CloseDesk is built and run by Aicyro Solutions, a software and AI company in Islamabad, Pakistan, for US home-service companies. Meet the company and get in touch."
        breadcrumb={[{ name: "About", path: "/about" }]}
        dateModified={UPDATED}
        about={null}
      />

      <article className="wrap article">
        <header className="col" style={{ gap: 18 }}>
          <h1>{TITLE}</h1>
          <p className="lead answer">
            CloseDesk is built and run by {BRAND.legalName}, a software and AI company in Islamabad, Pakistan.{" "}
            {BRAND.founder.name} is the founder of Aicyro. {BRAND.oneLiner}
          </p>
        </header>

        <section className="col">
          <h2>Who builds and runs CloseDesk?</h2>
          <p>
            {BRAND.legalName} builds CloseDesk and its Pulse dashboard, sets CloseDesk up for each client and reviews its
            conversations with the client for 60 days after go-live. The team works only with US home-service companies.
          </p>
        </section>

        <section className="col">
          <h2>What does CloseDesk do?</h2>
          <p>
            CloseDesk answers phone, website chat and messaging apps with one set of rules you approve. You choose after
            hours, overflow or every call. It books the visit on your calendar or pages your on-call technician, and logs
            every conversation in your Pulse dashboard. It is not a CRM, and you own every lead, transcript and booking.
          </p>
        </section>

        <section className="col">
          <h2>Which businesses is CloseDesk for?</h2>
          <p>US home-service companies, including {BRAND.trades.map((t) => (t === "HVAC" ? t : t.toLowerCase())).join(", ")}.</p>
        </section>

        <section className="col">
          <h2>How do I contact Aicyro?</h2>
          <p>
            Email <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>. {BRAND.legalName}, Islamabad, Pakistan.
            Company profile on <a href={BRAND.sameAs[0]} rel="noopener">LinkedIn</a>, and the company site at{" "}
            <a href={BRAND.companySite} rel="noopener">{BRAND.companySite.replace("https://", "")}</a>.
          </p>
        </section>
      </article>
    </SiteLayout>
  );
}
