// src/pages/closedesk-vs-answering-service.jsx
// Comparison page for "X vs Y" searches and AI answers ("is an AI answering service
// better than a live answering service for plumbers?").
//
// Structure for answer engines: a 50-word short answer under the H1, the comparison
// table, then question H2s each followed by a 40 to 60 word direct answer. Facts come
// only from the homepage and the owner settings; no competitor names or prices.
import Link from "next/link";
import Seo, { SITE_URL, ORG_ID } from "@/components/Essential/Seo";
import SiteLayout from "@/components/Site/SiteLayout";
import { AUDIT_PATH } from "@/components/Site/SiteHeader";
import CompareTable from "@/components/Home/CompareTable";
import { faqSchema } from "@/content/answers";

const PATH = "/closedesk-vs-answering-service";
// Bump when the copy changes (also shown on the page and sent as dateModified)
const PUBLISHED = "2026-12-02";
const UPDATED = "2026-12-02";
const UPDATED_LABEL = "December 2, 2026";

const SHORT_ANSWER =
  "An answering service takes a message so you can call the customer back. CloseDesk, an AI booking desk for home-service companies, answers phone, website chat and messaging in seconds, qualifies the job, and books the visit or pages your on-call tech during the conversation. If the goal is booked jobs, not messages, CloseDesk does more.";

// [question, direct answer, optional extra paragraph]
const SECTIONS = [
  [
    "What does an answering service do with an after-hours call?",
    "A typical answering service has a person pick up after a hold, read a generic script you wrote, and take a message. You call the customer back later. By then many customers with an urgent problem, like a burst pipe or no cooling, have already called the next company on the list and hired them.",
  ],
  [
    "What does CloseDesk do with the same call?",
    "CloseDesk answers in seconds in your company's name, asks what's wrong, how urgent it is and where the job is, and follows only the rules you approved. It then books the visit on your calendar or pages your on-call technician with the job details, and logs the whole conversation in your Pulse dashboard.",
    "In the sample on our homepage, a 1:03 AM call about a burst pipe ends with the on-call plumber paged and the job details texted to the team at 1:05 AM.",
  ],
  [
    "Does CloseDesk cover more than the phone?",
    "Yes. CloseDesk answers phone calls, website chat and messaging apps with the same rules, while most answering services cover the phone only and a contact form or voicemail covers one channel at best. A customer who messages at 9:47 PM gets the same qualified booking as one who calls.",
  ],
  [
    "Will customers mind talking to an AI instead of a person?",
    "When nobody can pick up, the alternative is a ringing phone or a voicemail box. CloseDesk answers in your company's name, says it's an AI if asked, and gets the customer help quickly, which is why they called. It does not quote prices or promise arrival times on its own.",
  ],
  [
    "Which one is cheaper?",
    "CloseDesk is one monthly rate plus a one-time setup, with no per-lead fees, so you never pay more because it worked. Answering services are often billed by the minute or by the call, so busy weeks cost more. Compare the cost per booked job, not per answered call: a message is not a booking.",
  ],
  [
    "Can I keep my answering service or office staff and add CloseDesk?",
    "Yes. CloseDesk does not replace your CRM, field-service software or office team. In overflow mode your staff always answer first and CloseDesk only takes the calls they can't get to. You can also run it after hours only, or have it answer every call first and hand the rest to your team.",
  ],
  [
    "When is an answering service the better choice?",
    "An answering service can be the better fit if you need a person on every call no matter what, or if nothing you do is urgent and a next-day callback loses no jobs. CloseDesk is also not a fit if you have no leads coming in yet, or if your crews are booked solid for months.",
  ],
];

const TITLE = "CloseDesk vs. an answering service: which one books the job?";

const ARTICLE_SCHEMA = {
  "@type": "Article",
  "@id": `${SITE_URL}${PATH}#article`,
  headline: TITLE,
  description: SHORT_ANSWER,
  datePublished: PUBLISHED,
  dateModified: UPDATED,
  inLanguage: "en-US",
  image: `${SITE_URL}/og-image-1200x630.jpg`,
  // Switch to a Person (name, url, jobTitle) once a named author is approved: stronger E-E-A-T.
  author: { "@id": ORG_ID },
  publisher: { "@id": ORG_ID },
  isPartOf: { "@id": `${SITE_URL}/#website` },
  mainEntityOfPage: { "@id": `${SITE_URL}${PATH}#webpage` },
  about: [{ "@id": `${SITE_URL}/#closedesk` }, { "@type": "Thing", name: "Answering service" }],
};

// Only questions that appear as visible headings (the short answer has no question heading).
const FAQ = SECTIONS.map(([q, a]) => [q, a]);

// The three ways to handle a call nobody can pick up (no competitor names)
const OPTIONS_SCHEMA = {
  "@type": "ItemList",
  "@id": `${SITE_URL}${PATH}#options`,
  name: "Ways to handle a call nobody on your team can pick up",
  itemListOrder: "https://schema.org/ItemListUnordered",
  numberOfItems: 3,
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "CloseDesk", item: { "@id": `${SITE_URL}/#closedesk` } },
    { "@type": "ListItem", position: 2, name: "Answering service" },
    { "@type": "ListItem", position: 3, name: "Voicemail or contact form" },
  ],
};

export default function CloseDeskVsAnsweringService() {
  return (
    <SiteLayout mainClassName="page">
      <Seo
        path={PATH}
        title="CloseDesk vs. Answering Service: Which Books More Jobs?"
        description="An answering service takes a message. CloseDesk answers phone, chat and messages in seconds and books the job or pages your on-call tech."
        breadcrumb={[{ name: "CloseDesk vs. an answering service", path: PATH }]}
        dateModified={UPDATED}
        schema={[ARTICLE_SCHEMA, OPTIONS_SCHEMA, faqSchema(`${SITE_URL}${PATH}#faq`, FAQ)]}
      />

      <article className="wrap article">
        <nav aria-label="Breadcrumb" className="small muted">
          <Link href="/">Home</Link> / CloseDesk vs. an answering service
        </nav>

        <header className="col" style={{ gap: 18 }}>
          <span className="mono">Comparison · Updated <time dateTime={UPDATED}>{UPDATED_LABEL}</time></span>
          <h1>{TITLE}</h1>
          <p className="lead answer">
            <b>Short answer:</b> {SHORT_ANSWER}
          </p>
        </header>

        <section className="col" aria-labelledby="table-h">
          <h2 id="table-h">CloseDesk, an answering service and voicemail, side by side</h2>
          <CompareTable caption="What happens to a call nobody on your team can pick up" />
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
            <Link className="btn" href={AUDIT_PATH} data-audit-section="compare-page">Get my free lead audit</Link>
            <Link className="linkbtn" href="/#demo">Watch CloseDesk take a call</Link>
          </div>
        </section>
      </article>
    </SiteLayout>
  );
}
