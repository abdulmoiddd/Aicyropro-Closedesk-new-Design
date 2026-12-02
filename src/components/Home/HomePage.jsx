// src/components/Home/HomePage.jsx
// The homepage, rebuilt from the design reference (closedesk-site.html, #view-home).
// Copy is word for word. Owner-supplied facts come from src/config/siteSettings.js;
// when one is missing, the block follows the handoff doc's "if missing at launch" rule.
import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Seo, { SITE_URL } from "@/components/Essential/Seo";
import SiteLayout from "@/components/Site/SiteLayout";
import { AUDIT_PATH } from "@/components/Site/SiteHeader";
import { EXPERIMENT_COOKIE, writeCookie, clearCookie } from "@/lib/track";
import Demo from "./Demo";
import LostDay from "./LostDay";
import { VideoEmbed } from "./MediaPlayers";
import CompareTable from "./CompareTable";
import { coreAnswers, faqSchema } from "@/content/answers";

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

const HERO_WAVE = Array.from({ length: 32 }, (_, i) => i);

function HeroCard() {
  return (
    <div className="frame herocard" role="img" aria-label="CloseDesk answering a phone call at 1:03 AM and paging the on-call technician">
      <div className="call__head">
        <div className="call__icon"><PhoneIcon /></div>
        <div className="call__who">
          <b>Call answered by CloseDesk</b>
          <span className="small muted">(817) •••-••42 · 1:03 AM</span>
        </div>
        <span className="call__timer">02:14</span>
      </div>
      <div className="wave" aria-hidden="true">
        {HERO_WAVE.map((i) => <i key={i} />)}
      </div>
      <div className="caps">
        <p><b>Caller</b><span>A pipe burst under the bathroom. Water&apos;s coming through the ceiling.</span></p>
        <p className="us"><b>CloseDesk</b><span>I&apos;m paging our on-call plumber now. What&apos;s the address?</span></p>
      </div>
      <div className="outcome"><span><b>On-call tech paged</b> · job details sent</span><span className="mono">1:05 AM</span></div>
    </div>
  );
}

const DOUBTS = [
  ["Will my customers mind talking to an AI?", "When nobody can pick up, the alternative is a ringing phone. It answers in your company's name, says it's an AI if asked, and gets them help quickly, which is why they called."],
  ["What if it says something wrong?", "It only uses what you approved. It doesn't quote prices or promise arrival times on its own. Every conversation is logged in Pulse."],
  ["I already have an answering service.", "They take a message and you call back later, after the customer has hired someone. CloseDesk books the job or pages the tech during the call."],
  ["Does it replace my software or staff?", "No. You keep your CRM, your field-service software and your office team. In overflow mode your staff always answer first, and CloseDesk only takes what they can't."],
  ["Who are you?", "Aicyro, a product team based in Pakistan that works only with US home-service companies. Our working day is your night. Every call with you happens in your business hours."],
  ["Who owns the leads and recordings?", "You do, in writing. Every lead, transcript and booking belongs to your business."],
];
// Covered in more detail by the answer-first entry from src/content/answers.js.
const SUPERSEDED_DOUBTS = new Set(["I already have an answering service."]);
// Added only once legal approves the wording (handoff doc, section 5).
const RECORDING_DOUBT = ["Are calls recorded?", "Callers are told at the start and can opt out."];

// Setup steps: rendered in the "You approve it" rail and as HowTo JSON-LD.
const STEPS = [
  ["Step 1 · Us", "Audit", "We look at how leads reach you now and where they slip away."],
  ["Step 2 · You, 1 call", "Your rules", "Services, hours, service area, who's on call, and what it may and may not say."],
  ["Step 3 · Us", "Build and connect", "Phone line, website, messaging, calendar and your software. Tested on your real scenarios."],
  ["Step 4 · Both", "Live, then tuned", "You sign off and it starts answering. We review conversations with you for 60 days."],
];

const HOWTO_SCHEMA = {
  "@type": "HowTo",
  "@id": `${SITE_URL}/#setup`,
  name: "How a home-service company gets CloseDesk set up",
  description: "Setup is done for you by Aicyro. Your part is one call about how you run your shop.",
  step: STEPS.map(([, name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text, url: `${SITE_URL}/#setup` })),
};

export default function HomePage({
  hero,
  experiment,
  integrations,
  recording,
  pulseScreenshot,
  proof,
  pricing,
  guarantee,
  daysToLive,
  callRecordingQuestionApproved,
}) {
  // Tell analytics which hero this visitor saw while a test runs (measured on audit_start).
  useEffect(() => {
    if (experiment && experiment.id) writeCookie(EXPERIMENT_COOKIE, experiment.id, 90);
    else clearCookie(EXPERIMENT_COOKIE);
  }, [experiment]);

  // Answer-first buyer questions come first (what AI engines and voice assistants quote),
  // then the objections from the design.
  const doubts = [
    ...coreAnswers({ pricing, daysToLive }),
    ...DOUBTS.filter(([q]) => !SUPERSEDED_DOUBTS.has(q)),
    ...(callRecordingQuestionApproved ? [RECORDING_DOUBT] : []),
  ];

  return (
    <SiteLayout onHome>
      <Seo path="/" schema={[faqSchema(`${SITE_URL}/#faq`, doubts), HOWTO_SCHEMA]} />

      {/* Hero: headline, subheadline and image come from settings (swappable, split-tested) */}
      <section className="hero">
        <div className="wrap">
          <div className="col" style={{ gap: 22 }}>
            <h1>{hero.headline}</h1>
            <p className="lead">{hero.subheadline}</p>
            <div className="hero__cta">
              <Link className="btn" href={AUDIT_PATH} data-audit-section="hero">Get my free lead audit</Link>
              <a className="linkbtn" href="#demo">Watch it take a call</a>
            </div>
          </div>
          {hero.image && hero.image.src ? (
            <Image
              className="frame shot"
              src={hero.image.src}
              width={hero.image.width}
              height={hero.image.height}
              alt={hero.image.alt || ""}
              priority
              sizes="(max-width: 900px) 100vw, 520px"
            />
          ) : (
            <HeroCard />
          )}
        </div>
      </section>

      <div className="strip">
        <div className="wrap">
          <span><b>Answers on</b> phone, website chat and other messaging apps</span>
          {integrations && integrations.length > 0 && (
            <span><b>Works with</b> {integrations.join(", ")}</span>
          )}
        </div>
      </div>

      <section className="band" id="modes">
        <div className="wrap col" style={{ gap: 32 }}>
          <div className="col intro">
            <h2>You decide when it answers.</h2>
            <p className="lead">Your office team stays exactly where they are. CloseDesk covers whatever they can&apos;t get to.</p>
          </div>
          <ul className="modes">
            <li><span className="mono">Mode 1</span><h3>After hours</h3><p>It takes over when the office closes: nights, weekends and holidays.</p></li>
            <li><span className="mono">Mode 2</span><h3>Overflow</h3><p>Your staff answer first. CloseDesk picks up when they&apos;re on another line, at lunch, or buried on your busiest day.</p></li>
            <li><span className="mono">Mode 3</span><h3>Every call</h3><p>It answers first, all day, handles what it can, and hands the rest to your team with the details already taken.</p></li>
          </ul>
        </div>
      </section>

      <section className="band" id="demo" style={{ paddingTop: 0 }}>
        <div className="wrap col" style={{ gap: 32 }}>
          <div className="col intro">
            <h2>See it handle a lead, start to finish.</h2>
            <p className="lead">Pick how the customer reached you. On the left is the conversation. On the right is what lands with your team.</p>
          </div>
          <Demo recording={recording} />
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap col" style={{ gap: 32 }}>
          <div className="col intro">
            <h2>Whenever you look, it&apos;s all in Pulse.</h2>
            <p className="lead">Pulse is your dashboard. Every conversation, every lead and what happened to it, without asking anyone.</p>
          </div>
          {pulseScreenshot && pulseScreenshot.src ? (
            <Image
              className="frame shot"
              src={pulseScreenshot.src}
              width={pulseScreenshot.width}
              height={pulseScreenshot.height}
              alt={pulseScreenshot.alt || "The Pulse dashboard"}
              sizes="(max-width: 1140px) 100vw, 1108px"
            />
          ) : (
            <>
              <div className="frame" style={{ overflow: "hidden" }}>
                <div className="pulse__bar"><b>Pulse · Last 24 hours</b><span className="mono">Mon 7:00 AM to Tue 7:00 AM</span></div>
                <div className="pulse__kpis">
                  <div><b>4</b><span className="small muted">leads answered</span></div>
                  <div><b>3</b><span className="small muted">visits booked</span></div>
                  <div><b>1</b><span className="small muted">tech paged</span></div>
                  <div><b>0</b><span className="small muted">missed</span></div>
                </div>
                <div className="tablewrap">
                  <table>
                    <thead><tr><th scope="col">Time</th><th scope="col">Channel</th><th scope="col">Why CloseDesk took it</th><th scope="col">Issue</th><th scope="col">Outcome</th></tr></thead>
                    <tbody>
                      <tr><td className="num">1:03 AM</td><td>Phone call</td><td>After hours</td><td>Burst pipe, active leak</td><td><span className="tag tag--urgent">On-call tech paged</span></td></tr>
                      <tr><td className="num">9:47 PM</td><td>Website chat</td><td>After hours</td><td>Kitchen drain backup</td><td><span className="tag">Booked tonight</span></td></tr>
                      <tr><td className="num">2:15 PM</td><td>Phone call</td><td>All lines busy</td><td>AC not cooling</td><td><span className="tag">Booked 4:30 PM</span></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="small muted">Illustration with sample data.</p>
            </>
          )}
        </div>
      </section>

      <LostDay />

      {/* Proof: only with the pilot client's content and written permission; otherwise the whole section is removed */}
      {proof && proof.quote && (
        <section className="band" aria-label="Proof">
          <div className="wrap proofgrid">
            {proof.video && <VideoEmbed video={proof.video} />}
            <figure className="col">
              {proof.tradeCity && <span className="mono">Our first client · {proof.tradeCity}</span>}
              <blockquote className="quote">{proof.quote}</blockquote>
              <figcaption className="small muted proof__who">
                {proof.photo && proof.photo.src && (
                  <Image src={proof.photo.src} width={proof.photo.width || 48} height={proof.photo.height || 48} alt="" />
                )}
                <span>{[proof.name, proof.role, proof.company].filter(Boolean).join(", ")}</span>
                {proof.logo && proof.logo.src && (
                  <Image src={proof.logo.src} width={proof.logo.width} height={proof.logo.height} alt={proof.company || ""} style={{ width: "auto", height: 28 }} />
                )}
              </figcaption>
              {Array.isArray(proof.stats) && proof.stats.length > 0 && (
                <div className="stats">
                  {proof.stats.map((st) => (
                    <div key={st.label}><b>{st.value}</b><span className="small muted">{st.label}</span></div>
                  ))}
                </div>
              )}
            </figure>
          </div>
        </section>
      )}

      {/* After the proof band the design drops this band's top padding; after the dark section it keeps it. */}
      <section className="band" id="setup" style={proof && proof.quote ? { paddingTop: 0 } : undefined}>
        <div className="wrap col" style={{ gap: 36 }}>
          <div className="col intro">
            <h2>You approve it. We do the rest.</h2>
            <p className="lead">Setup is our job. Your part is answering questions about how you run your shop.</p>
          </div>
          <ol className="rail">
            {STEPS.map(([who, name, text]) => (
              <li key={name}><span className="mono">{who}</span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band" id="faq" style={{ paddingTop: 0 }}>
        <div className="wrap col" style={{ gap: 28 }}>
          <h2 className="intro">Fair questions, straight answers.</h2>
          <div className="doubts">
            {doubts.map(([q, a]) => (
              <div className="doubt" key={q}><h3>{q}</h3><p>{a}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="offer band" id="offer">
        <div className="wrap">
          <div className="col intro">
            <h2>What you get, and what it costs.</h2>
            <p className="lead">One monthly rate and no per-lead fees. We build it, connect it and keep tuning it.</p>
          </div>
          <div className="offer__grid">
            <ul className="stackrows">
              <li><div><b>Done-for-you build</b><span>Audit, setup for your trade and service area, install, testing.</span></div><em>One-time setup</em></li>
              <li><div><b>Phone, website chat and messaging</b><span>All answered, 24 hours a day.</span></div><em>Included</em></li>
              <li><div><b>Connected to what you already use</b><span>Your calendar and your field-service software or CRM.</span></div><em>Included</em></li>
              <li><div><b>Your Pulse dashboard</b><span>Your own login, plus reports from our team.</span></div><em>Included</em></li>
              <li><div><b>60 days of hands-on tuning</b><span>We review real conversations and tighten the flow.</span></div><em>Included</em></li>
              <li><div><b>No per-lead fees</b><span>You never pay more because it worked.</span></div><em>Ever</em></li>
            </ul>
            <div className="pricebox">
              {pricing && pricing.confirmed ? (
                <>
                  <span className="mono">Monthly rate</span>
                  <p className="price">{pricing.monthly} <small>a month</small></p>
                  <p className="small muted">
                    Plus a one-time {pricing.build} build. One recovered job a month covers it. Your exact rate depends on your trade and call volume, and is confirmed before you commit.
                  </p>
                </>
              ) : (
                // Pricing not confirmed by the founder yet: no figures (handoff doc, section 5).
                <p className="small muted">Your exact rate depends on your trade and call volume, and is confirmed before you commit.</p>
              )}
              {guarantee && guarantee.leads != null && (
                <div className="guarantee">
                  <b>The guarantee</b>
                  If CloseDesk hasn&apos;t captured at least {guarantee.leads} leads in your first 30 days, you don&apos;t pay for the first month.
                </div>
              )}
              {daysToLive != null && <p className="small muted">Live {daysToLive} days after your kickoff call.</p>}
              <Link className="btn" href={AUDIT_PATH} data-audit-section="pricing">Get my free lead audit</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="band" id="compare">
        <div className="wrap col" style={{ gap: 28 }}>
          <h2 className="intro">What happens to a call nobody can pick up.</h2>
          <CompareTable caption="CloseDesk compared with an answering service and with voicemail or a contact form" />
          <p className="small">
            <Link href="/closedesk-vs-answering-service">Full comparison: CloseDesk vs. an answering service</Link>
          </p>
          <div className="col" style={{ marginTop: 28 }}>
            <h3>Who we turn away</h3>
            <ul className="notfor">
              <li><b>No leads coming in</b><span>CloseDesk converts the calls and visitors you already get. Fix traffic first.</span></li>
              <li><b>Nothing is ever urgent</b><span>If every job is scheduled weeks out, you don&apos;t have this problem.</span></li>
              <li><b>You can&apos;t take more jobs</b><span>If crews are booked solid for months, come back when you&apos;re hiring.</span></li>
            </ul>
          </div>
        </div>
      </section>

      <section className="final night">
        <div className="wrap">
          <h2>The next call you can&apos;t pick up is coming today. Who answers?</h2>
          <p className="lead">Start with the free audit. In 90 seconds you&apos;ll see where your leads slip away and what they&apos;re worth.</p>
          <Link className="btn btn--paper" href={AUDIT_PATH} data-audit-section="closing">Get my free lead audit</Link>
        </div>
      </section>
    </SiteLayout>
  );
}
