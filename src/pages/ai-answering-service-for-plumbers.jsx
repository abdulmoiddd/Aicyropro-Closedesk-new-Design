// src/pages/ai-answering-service-for-plumbers.jsx
// Trade page for "AI answering service for plumbers" searches and AI answers. Same structure
// as the comparison page: a short answer under the H1, then question H2s with direct answers.
// Facts come only from the homepage and its sample data (labeled as samples). No prices until
// the founder confirms them, and no results are claimed. Copy this file for other trades
// (BRAND.trades) and swap the sample scenario.
import Link from "next/link";
import Seo, { SITE_URL, ORG_ID } from "@/components/Essential/Seo";
import SiteLayout from "@/components/Site/SiteLayout";
import { AUDIT_PATH } from "@/components/Site/SiteHeader";
import { faqSchema } from "@/content/answers";

const PATH = "/ai-answering-service-for-plumbers";
const PUBLISHED = "2026-12-04";
const UPDATED = "2026-12-04";
const UPDATED_LABEL = "December 4, 2026";

const TITLE = "AI answering service for plumbers that books the job";

const SHORT_ANSWER =
  "CloseDesk is an AI booking desk for US home-service companies, including plumbing. It answers your phone, website chat and messages whenever your team can't pick up, finds out what's wrong and how urgent it is, then books the job on your calendar or pages your on-call plumber. Aicyro sets it up and runs it for you.";

const SECTIONS = [
  [
    "What happens to a burst-pipe call at 1 AM?",
    "In our sample, a 1:03 AM call about a pipe bursting under a bathroom rings six times and the customer hangs up. With CloseDesk, the call is answered in seconds in your company's name. It asks what's wrong, how urgent it is and where the job is, pages the on-call plumber and texts the job details to your team.",
    "This is sample data shown on our homepage, not a real customer.",
  ],
  [
    "When does CloseDesk answer?",
    "You choose. After hours takes over when the office closes. Overflow lets your staff answer first and CloseDesk picks up when they're busy. Every call has CloseDesk answer first all day and hand the rest to your team.",
  ],
  [
    "Does CloseDesk quote prices or promise arrival times?",
    "No. CloseDesk follows only the rules you approved. It does not quote prices or promise arrival times on its own, and it says it's an AI if asked. Every conversation is logged in your Pulse dashboard so your team can review it.",
  ],
  [
    "Is CloseDesk right for my plumbing company?",
    "It fits when leads already come in but some go unanswered at night, at lunch or on your busiest days. It is not a fit if you have no leads yet, if nothing you do is urgent, or if your crews are booked solid for months.",
  ],
  [
    "What does it cost?",
    "CloseDesk is one monthly rate plus a one-time setup fee, with no per-lead fees, so you never pay more because it worked. Your exact rate depends on your call volume and is confirmed before you commit.",
  ],
];

// Situations from the homepage sample (labeled as sample data on the page)
const SITUATIONS = [
  ["Burst pipe at 1:03 AM", "Pages the on-call plumber with the job details"],
  ["Drain backup sent through the website at 9:47 PM", "Qualifies the job and books it, or pages on-call if it is urgent"],
  ["All lines busy at 2:15 PM", "Answers as overflow so the caller doesn't hang up"],
];

const FAQ = SECTIONS.map(([q, a]) => [q, a]);

const ARTICLE_SCHEMA = {
  "@type": "Article",
  "@id": `${SITE_URL}${PATH}#article`,
  headline: TITLE,
  description: SHORT_ANSWER,
  datePublished: PUBLISHED,
  dateModified: UPDATED,
  inLanguage: "en-US",
  image: `${SITE_URL}/og-image-1200x630.jpg`,
  author: { "@id": ORG_ID },
  publisher: { "@id": ORG_ID },
  isPartOf: { "@id": `${SITE_URL}/#website` },
  mainEntityOfPage: { "@id": `${SITE_URL}${PATH}#webpage` },
  about: [{ "@id": `${SITE_URL}/#closedesk` }, { "@type": "Thing", name: "Plumbing answering service" }],
};

export default function PlumbersPage() {
  return (
    <SiteLayout mainClassName="page">
      <Seo
        path={PATH}
        title="AI Answering Service for Plumbers | CloseDesk"
        description="CloseDesk, an AI booking desk for plumbing companies, answers phone, chat and messages when your team can't, then books the job or pages your on-call plumber."
        breadcrumb={[{ name: "AI answering service for plumbers", path: PATH }]}
        dateModified={UPDATED}
        schema={[ARTICLE_SCHEMA, faqSchema(`${SITE_URL}${PATH}#faq`, FAQ)]}
      />

      <article className="wrap article">
        <nav aria-label="Breadcrumb" className="small muted">
          <Link href="/">Home</Link> / AI answering service for plumbers
        </nav>

        <header className="col" style={{ gap: 18 }}>
          <span className="mono">For plumbing companies · Updated <time dateTime={UPDATED}>{UPDATED_LABEL}</time></span>
          <h1>{TITLE}</h1>
          <p className="lead answer">
            <b>Short answer:</b> {SHORT_ANSWER}
          </p>
        </header>

        <section className="col" aria-labelledby="situations-h">
          <h2 id="situations-h">Which plumbing calls does CloseDesk take?</h2>
          <div className="tablewrap">
            <table className="cmp">
              <caption className="visually-hidden">Plumbing situations and what CloseDesk does with each (sample data)</caption>
              <thead>
                <tr>
                  <th scope="col">Situation</th>
                  <th scope="col" className="us">What CloseDesk does</th>
                </tr>
              </thead>
              <tbody>
                {SITUATIONS.map(([situation, action]) => (
                  <tr key={situation}>
                    <th scope="row">{situation}</th>
                    <td className="us">{action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">These are the sample scenarios from our homepage, not real customer data.</p>
        </section>

        {SECTIONS.map(([q, a, extra]) => (
          <section className="col" key={q}>
            <h2>{q}</h2>
            <p>{a}</p>
            {extra ? <p className="muted">{extra}</p> : null}
          </section>
        ))}

        <section className="col">
          <h2>How do I see what my missed calls cost?</h2>
          <p>
            Take the free lead audit. It asks 7 questions about your trade, hours and how leads reach you, takes about 90
            seconds, and gives you a PDF report of your coverage gap, what it is worth in dollars a month, and where leads
            slip away.
          </p>
          <div className="hero__cta">
            <Link className="btn" href={AUDIT_PATH} data-audit-section="plumbers-page">Get my free lead audit</Link>
            <Link className="linkbtn" href="/closedesk-vs-answering-service">CloseDesk vs. an answering service</Link>
          </div>
        </section>
      </article>
    </SiteLayout>
  );
}
