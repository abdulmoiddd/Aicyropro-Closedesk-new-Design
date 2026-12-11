// src/config/brand.js
// The brand "entity": the facts AI answer engines (ChatGPT Search, Perplexity,
// Google AI Overviews) use to recognise Aicyro and CloseDesk as one consistent thing.
// Used by the JSON-LD graph (Seo.jsx), /llms.txt and the content pages.
//
// Safe to ship to the browser: public facts only.
// RULE FROM THE HANDOFF DOC: never invent a value. Leave a list empty or a value null
// until the owner supplies it.

export const BRAND = {
  company: "Aicyro",
  // The parent company as it names itself on its own site. CloseDesk (this site,
  // aicyro.pro) is one of its products. Keep in step with the Organization schema on
  // https://aicyro.com so engines see one company, not two.
  legalName: "Aicyro Solutions",
  companySite: "https://aicyro.com",
  companyRegion: "Islamabad Capital Territory",
  product: "CloseDesk",
  dashboard: "Pulse",
  siteName: "CloseDesk by Aicyro",

  // One sentence that defines the product. Keep it word-for-word the same everywhere
  // (site, LinkedIn, Crunchbase, G2, directory listings) so engines see one entity.
  oneLiner:
    "CloseDesk is an AI booking desk for US home-service companies: it answers the phone, website chat and messages when the team can't, then books the job or pages the on-call technician.",

  category: "AI answering and booking service for home-service businesses",
  audience: "US home-service companies",
  // Same list as the trade picker in the free audit (src/content/auditQuiz.js).
  trades: ["HVAC", "Plumbing", "Restoration", "Roofing", "Electrical", "Pest control", "Appliance repair"],
  areaServed: "US",
  teamLocation: "Pakistan",

  // Official profiles of Aicyro Solutions, e.g. its LinkedIn company page.
  // Each URL added here becomes a sameAs link in the Organization schema, the
  // strongest single signal that ties the brand's profiles together.
  // OPEN EVERY URL BEFORE ADDING IT: a wrong page merges you with another company.
  // (Checked 2026-12-02: /company/aicyro007 is the real page, website field aicyro.com.
  // NOT /company/aicyros, an unrelated EU cybersecurity project at aicyros.eu, and NOT
  // /company/aicyro-solutions, the URL in aicyro.com's schema, which returns 404.)
  sameAs: ["https://www.linkedin.com/company/aicyro007"],

  // The person who built CloseDesk. Published as a schema.org Person and as the
  // SoftwareApplication's creator: a named expert behind a product is a strong
  // E-E-A-T signal for AI engines.
  creator: {
    name: "Abdul Moid",
    jobTitle: "Full Stack Developer and Lead AI Engineer",
    linkedin: "https://www.linkedin.com/in/abdulmoiddd/",
  },

  // Founder of Aicyro, supplied by the owner (2026-12-04). Published as a Person and as the
  // Organization's founder. Add a `linkedin` URL here once it has been opened and verified.
  founder: { name: "Muhammad Saadullah", jobTitle: "Founder" },

  // Public contact for sales questions. null = left out.
  contactEmail: "info@aicyro.com",
};
