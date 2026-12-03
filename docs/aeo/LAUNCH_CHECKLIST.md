# AEO / GEO Go-Live Checklist

Status on 2026-12-02: all code is done and checked locally (production build passes, `npm run check:aeo` reports 0 failures, Schema.org validator reports 0 errors and 0 warnings). **The live site still runs the old version.** Work top to bottom.

## 1. Deploy

- [ ] Copy this folder's changes into the git repository that Netlify builds from, commit, and push (or deploy with the Netlify CLI).
- [ ] Wait for the Netlify deploy to finish.

## 2. Verify the live site

- [ ] Run the checker against production. It reads raw HTML only, exactly like "View Page Source":
  ```
  npm run check:aeo
  ```
  Expected: `0 failed`. Before this deploy it reported 1 failure (`/llms.txt` 404).
- [ ] Open https://aicyro.pro/robots.txt: named groups for OAI-SearchBot, GPTBot, Google-Extended, PerplexityBot and others.
- [ ] Open https://aicyro.pro/llms.txt: plain text starting with `# CloseDesk by Aicyro`.
- [ ] Open https://aicyro.pro/e8dd56b42513bfeef3efa0ef6ac08adf.txt: shows the IndexNow key.
- [ ] Google Rich Results Test (https://search.google.com/test/rich-results): test `https://aicyro.pro/` and `https://aicyro.pro/closedesk-vs-answering-service`. Expect 0 errors. Google shows FAQ rich results only for some sites now; the markup still feeds AI engines.
- [ ] Schema Markup Validator (https://validator.schema.org/): same two URLs, 0 errors.

## 3. Google Search Console

- [ ] Sitemaps: resubmit `https://aicyro.pro/sitemap.xml`.
- [ ] URL Inspection, then Request Indexing for:
  - `https://aicyro.pro/`
  - `https://aicyro.pro/closedesk-vs-answering-service`
  - `https://aicyro.pro/free-website-audit`

## 4. Bing Webmaster Tools (feeds ChatGPT Search and Copilot)

- [ ] Sign in at https://www.bing.com/webmasters. Fastest: "Import from Google Search Console" (verifies the site and imports the sitemap).
- [ ] Sitemaps: confirm `https://aicyro.pro/sitemap.xml` is listed.
- [ ] Ping IndexNow (Bing, Yandex, Seznam, Naver) from this folder:
  ```
  npm run indexnow
  ```
  Expected: `IndexNow: HTTP 200` or `202`. Run it again only after pages really change.

## 5. Off-site entity signals

- [x] Contact email (info@aicyro.com) added to `BRAND.contactEmail`.
- [x] Organization schema now names Aicyro Solutions (https://aicyro.com) as the company behind CloseDesk.
- [x] LinkedIn https://www.linkedin.com/company/aicyro007 (verified: website field is aicyro.com) added to `BRAND.sameAs`.
- [ ] Add CloseDesk to that LinkedIn page (Products section or a Showcase Page) using the words in `BRAND_PROFILE_KIT.md`, with website https://aicyro.pro.

### On Abdul Moid's LinkedIn profile
- [ ] Add a Position "Full Stack Developer and Lead AI Engineer" at AICYRO (pick the company page https://www.linkedin.com/company/aicyro007 so it links), and a Project "CloseDesk" with URL https://aicyro.pro and the medium description from `BRAND_PROFILE_KIT.md`. The site's schema already names him as CloseDesk's creator; matching words on his profile confirm it.

### On aicyro.com (the company site)
- [ ] Add `"@id": "https://aicyro.com/#organization"` to its Organization schema. aicyro.pro already uses this id, so both sites then describe one company.
- [ ] Fix its `sameAs`: replace the 404 LinkedIn URL (/company/aicyro-solutions) with https://www.linkedin.com/company/aicyro007. Check the Facebook, X and Instagram links too.
- [ ] Make the location match everywhere: aicyro.com says Islamabad Capital Territory, LinkedIn says Rawalpindi, Punjab. Pick one.
- [ ] Fix its logo: `https://aicyro.com/logo.png` returns 404.
- [ ] Where it mentions CloseDesk, use a normal link to https://aicyro.pro (an `<a href>` crawlers can follow).
- [ ] Create the other profiles in the kit; add each live URL to `BRAND.sameAs` in `src/config/brand.js`, then redeploy.

## 6. Baseline and tracking

- [ ] Run every prompt in `docs/aeo/ai-prompt-tracker.csv` **this week, before the new pages are indexed**, to get the "before" numbers. Use a logged-out or private window, set to a US location, with web search on in ChatGPT.
- [ ] Re-run the same prompts every 2 to 4 weeks. Add new rows; never overwrite old ones.
- [ ] Every 3 to 6 months: refresh the comparison page (new facts, proof, examples), bump `UPDATED` in `src/pages/closedesk-vs-answering-service.jsx` and `LAST_MODIFIED` in `src/pages/sitemap.xml.js`, redeploy, run `npm run indexnow`.
