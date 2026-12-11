# AEO / GEO Audit: CloseDesk by Aicyro

Audit date: 2026-12-02. Scope: the public marketing site in this folder (Next.js 16, pages router).
Goal: get CloseDesk cited and recommended in Google AI Overviews, ChatGPT Search, Perplexity, Claude, Copilot and voice assistants.

---

## 1. Audit summary

### Already strong (keep it)

| Area | Status |
|---|---|
| Rendering | Homepage and audit page are static (getStaticProps + ISR). AI crawlers get full HTML with no JS needed. |
| Value proposition | Hero subheadline is a clean definition: "CloseDesk is an AI booking desk for home-service companies..." Ideal for quoting. |
| Canonicals and robots meta | One canonical per page, `max-snippet:-1`, private routes `noindex` by header. |
| JSON-LD | Organization, WebSite, SoftwareApplication, WebPage and FAQPage, linked by `@id`. |
| Comparison table | Homepage `#compare` is a real HTML table (engines quote tables well). |
| Honesty signals | "Who we turn away", "says it's an AI if asked", "you own the leads". These raise trust for AI answers. |

### Gaps found

| # | Gap | Impact |
|---|---|---|
| 1 | robots.txt had no rules for AI crawlers (allowed only by the `*` wildcard). | Medium |
| 2 | No `/llms.txt`. | Medium |
| 3 | Organization schema had no `sameAs`, `areaServed`, location or `knowsAbout`; no Service node. | High |
| 4 | Only one indexable content page. No "X vs Y" or "best for" pages to rank for comparison prompts. | High |
| 5 | FAQ answered objections (20 to 35 words) but not the definitional questions engines are asked ("What is CloseDesk?", "How much does it cost?"). | High |
| 6 | `site.webmanifest` called CloseDesk a "CRM", while the site says it is not one. Mixed entity signal. | Low |
| 7 | No About page, no named people, no off-site profiles linked. Weak E-E-A-T and entity recognition. | High (needs owner input) |
| 8 | No proof (case study, numbers) live yet: `proof` is `null` in settings. | High (needs owner input) |
| 9 | Hero A/B test serves a random headline to crawlers too. Both variants share one canonical and the same body, so this is safe, but engines may quote either headline. | Low |

---

## 2. What was changed in this pass

| File | Change |
|---|---|
| `src/config/brand.js` (new) | One source for entity facts: one-liner, category, trades, area served, `sameAs` list, contact email. |
| `src/pages/robots.txt.js` | Explicit allow groups for OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, ClaudeBot, Google-Extended, Bingbot, Applebot(-Extended), DuckAssistBot, MistralAI-User, CCBot. Each group repeats the private Disallow list (a named group ignores `*`). Comment explains how to opt out of training only. |
| `src/pages/llms.txt.js` (new) | `/llms.txt` in llmstxt.org format: summary, key facts, 6 Q&As, page links. Built from live owner settings, so prices, guarantee and go-live days appear only once confirmed. |
| `src/content/answers.js` (new) | Six answer-first Q&As (40 to 60 words, first sentence names CloseDesk). Shared by homepage, comparison page and llms.txt so wording never drifts. |
| `src/components/Essential/Seo.jsx` | Organization: location (PK), areaServed (US), knowsAbout, sameAs and contactPoint (when filled). New `Service` node. SoftwareApplication: audience, subcategory. New `breadcrumb` and `dateModified` props. |
| `src/components/Home/HomePage.jsx` | FAQ now leads with the 6 answer-first questions (the old answering-service doubt is merged into the fuller answer). HowTo JSON-LD for the 4 setup steps (`#setup`). Comparison table moved to a shared component, with a link to the full comparison page. |
| `src/components/Home/CompareTable.jsx` (new) | Shared comparison table with an accessible caption. |
| `src/pages/closedesk-vs-answering-service.jsx` (new) | Comparison page: 55-word short answer under the H1, table, 7 question H2s with direct answers, "when the other option is better", CTA to the audit. FAQPage + BreadcrumbList schema, visible "Updated" date. |
| `src/styles/cd-site.css` | Small `.article` block for content pages. |
| `src/pages/sitemap.xml.js`, `SiteFooter.jsx` | New page added to sitemap and footer; lastmod bumped. |
| `public/site.webmanifest` | Description now matches the site's positioning (no "CRM"). |

All new copy uses only facts already on the site or in `siteSettings.js`. Two items to double-check:
- The trade list (HVAC, plumbing, restoration, roofing, electrical, pest control, appliance repair) comes from the audit quiz trade picker.
- The comparison page says answering services are "often billed by the minute or by the call". That is a general market statement, not a claim about a named competitor. Remove it if you prefer.

---

## 3. Prioritized next tasks

### Quick wins (this week)

1. **Deploy, then verify the files:** open `/robots.txt`, `/llms.txt`, `/sitemap.xml`, `/closedesk-vs-answering-service`. Paste the homepage and comparison URL into the [Schema Markup Validator](https://validator.schema.org/) and Google's Rich Results Test.
2. **Fill `BRAND.sameAs`** in `src/config/brand.js` with every official profile (LinkedIn company page first). This single change has the biggest entity effect.
3. **Fill `BRAND.contactEmail`** so a ContactPoint is published and llms.txt lists it.
4. **Submit the sitemap** in Google Search Console and Bing Webmaster Tools. Bing matters: ChatGPT Search and Copilot lean on Bing's index. Turn on IndexNow in Bing if possible.
5. **Confirm pricing** (`pricing.confirmed: true`) when the founder is ready. "How much does CloseDesk cost?" is one of the most asked prompts, and an answer with a number gets cited far more often than "it depends".

### Core pages (next 2 to 4 weeks)

6. **About page (`/about`)**: who is behind Aicyro (names, roles, photos, LinkedIn links), why the company exists, the Pakistan-based team and US-hours promise, how data is handled. Add `Person` schema for founders and link them from Organization (`founder`).
7. **One page per top trade**, e.g. `/ai-answering-service-for-plumbers`, `/ai-answering-service-for-hvac`. Each one: trade-specific short answer, a trade-specific sample call, the urgent jobs that trade loses at night, FAQ. Use the same layout as the comparison page.
8. **More comparison pages**: "AI answering service vs. hiring a night receptionist", "CloseDesk vs. voicemail and a contact form". Avoid naming competitors until you can compare fairly with sources.
9. **Proof**: as soon as the pilot client agrees, fill `proof` in settings, and publish a full case study page with real numbers (calls answered, jobs booked, revenue recovered, dates). Original data is the strongest citation magnet.

### Content engine (ongoing)

10. **Publish original data from the free audit.** The quiz already collects coverage hours, channels and average ticket by trade. Publish an anonymized yearly report, e.g. "Home-service companies leave X hours a week unanswered". Engines and journalists cite numbers like this.
11. **Blog/guide pages** answering real buyer questions, each with a question H2, a 40 to 60 word answer right under it, a table or list, and a link to the homepage `#offer` and the audit. Starter topics:
    - How many calls do plumbers miss after hours?
    - What does a missed emergency call cost an HVAC company?
    - Is an AI receptionist legal to use for calls in the US? (needs legal review)
    - How to set up an after-hours on-call rotation for a small trade business
12. Add `Article` schema with `author` (a real Person) and `dateModified` to every guide.

---

## 4. Entity and off-site plan (E-E-A-T)

AI engines recommend brands they see described the same way in several independent places.

1. **Use the exact one-liner from `brand.js`** on LinkedIn, Crunchbase, G2, Capterra, Product Hunt, GetApp and any directory listing.
2. **Same name everywhere:** "CloseDesk by Aicyro". Same logo, same URL (`https://aicyro.pro`).
3. **Software directories:** G2, Capterra, GetApp, SaaSworthy, AlternativeTo, listed under "AI receptionist" / "answering service". Ask the pilot client for the first review.
4. **Trade communities:** answer real questions (no link spam) in r/HVAC, r/Plumbing, r/smallbusiness, r/sweatystartup, contractor Facebook groups and trade forums. Perplexity and ChatGPT cite Reddit threads heavily.
5. **Quora:** answer "best answering service for plumbers / HVAC" questions with a balanced comparison that mentions CloseDesk.
6. **LinkedIn:** founder posts with numbers from real conversations (anonymized). Link the company page in `sameAs`.
7. **Industry sources:** guest posts or quotes in trade publications and podcasts (e.g. contractor-business shows). A single mention on a respected trade site is worth more than many directory links.
8. **Partner pages:** if you integrate with a field-service platform, get listed on its integrations/marketplace page.

---

## 5. Measurement

### Prompt test set (run monthly)

Run each prompt in ChatGPT (search on), Perplexity, Google (AI Overview), Gemini, Claude and Copilot. Use a logged-out or fresh session, US location if possible.

| Type | Prompt |
|---|---|
| Brand | What is CloseDesk by Aicyro? |
| Brand | Is CloseDesk legit? How much does CloseDesk cost? |
| Category | Best AI answering service for plumbers |
| Category | AI receptionist for HVAC companies that books jobs |
| Category | After-hours answering service for home-service businesses |
| Comparison | AI answering service vs. live answering service for contractors |
| Comparison | CloseDesk vs. answering service |
| Problem | How do I stop missing calls after hours as a plumber? |
| Problem | How can an HVAC company book emergency calls at night without staff? |

Log for each: mentioned (yes/no), position in the answer, which URL was cited, whether the facts were correct. Keep the log in a sheet so trends are visible.

### Other signals

- Google Search Console: impressions for the new pages and question queries.
- Bing Webmaster Tools: impressions (proxy for ChatGPT/Copilot visibility).
- Analytics: referrals from `chatgpt.com`, `perplexity.ai`, `gemini.google.com`, `copilot.microsoft.com`, `claude.ai`. Add them as a channel group.
- Server logs: hits from OAI-SearchBot, PerplexityBot, Claude-SearchBot and Googlebot on `/llms.txt` and the content pages.

### Refresh schedule

| When | What |
|---|---|
| Monthly | Run the prompt set; log results. |
| Every 3 months | Update comparison and trade pages: new facts, new proof, bump `UPDATED` on the page and `LAST_MODIFIED` in the sitemap. |
| Every 6 months | Re-check robots.txt bot list (new AI crawlers appear), re-validate schema, refresh the published data report. |
| On every fact change | Edit `brand.js`, `answers.js` or the owner settings. llms.txt, FAQ and schema update together. |

---

## 6. What I need from you

1. Official profile URLs (LinkedIn, X, YouTube, Crunchbase, G2 and so on) for `sameAs`.
2. A public contact email.
3. Founder names, roles, short bios and photos for an About page.
4. Is pricing confirmed? (`$400 to $500` a month, `$2,000` build are in settings but hidden.)
5. Your top 2 or 3 trades and top cities/states, so I can write the trade landing pages.
6. Pilot client results and permission, for the proof section and a case study.
7. The 5 to 10 questions prospects actually ask on sales calls; those become the next answer blocks.
