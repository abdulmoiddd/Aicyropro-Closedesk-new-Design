# CloseDesk website: handoff doc implementation

Maps every item in the developer handoff (Dec 1, 2026) to where it lives in the code.
Status: **Done**, **Fallback** (built, content not supplied yet, the doc's "if missing at launch" rule is applied), or **Needs you** (an action outside the code).

## 1. What you're getting: three routes

| View | Route | File | Status |
|---|---|---|---|
| Home | `/` | `src/pages/index.jsx` + `src/components/Home/*` | Done |
| Free lead audit | `/free-website-audit` | `src/pages/free-website-audit.jsx` | Done |
| Founding 25 | `/founding25` | `src/pages/founding25.jsx` | Done, direct link only |

- Hash router (`route()`, `data-go`) removed. Every `data-go` button is a real link; `data-scroll` buttons are in-page anchors (`#demo`, `#offer`, `#compare`).
- Copy is word for word from the design file. Design CSS is generated from the file and scoped under `.cd` in `src/styles/cd-site.css`.

## 2. Live-site fixes

| Problem | Fix | Where |
|---|---|---|
| Cookie and location gate | Small bar at the bottom, no blur, no scroll lock, no waiting state, no browser location request. **These are now the defaults rather than fixed behaviour**: Pulse (Settings -> Cookie Settings) can move and resize the notice, turn it off, edit its text, and opt into blur, scroll lock or a precise-location prompt. Every blocking option ships off, so an unconfigured site behaves exactly as this row originally described. | `src/components/Essential/CookieConsentBanner.jsx`, `src/lib/consentTracking.js`, `src/lib/cookieSettings.js`, `src/Closedesk/Dashboard/Settings/CookieSetting.jsx` |
| Lead-check popup | Removed (no auto-opening teaser on the site) | `AicyroChatbot.jsx` `siteMode` |
| "Need Help?" pill | Small icon, loads the chatbot only when pressed, steps aside when a control is under it | `src/components/Site/ChatLauncher.jsx` |
| Placeholder testimonial | Proof section renders only with real content | `HomePage.jsx` |
| Terms link | One URL `/terms`; `/termofuse` redirects (308) | `src/pages/terms.jsx`, `next.config.js` |
| Meta title "& CRM" | Section 3 titles; CRM claims removed from structured data and the chatbot | `Seo.jsx`, `src/lib/ruleBook.js` |

## 3. Build rules

- Brand: Bricolage Grotesque 700 headings, system body stack, IBM Plex Mono labels (self-hosted via `src/lib/fonts.js`). Purple `#8a2be2` and ink `#0b0219` match `globals.css` and the favicon.
- Header uses the real logo mark (`src/components/Site/BrandMark.jsx`) with the CloseDesk wordmark, as on the live site.
- Light page; only the lost-day section and the closing call to action are dark (footer as in the design file).
- 390 px phone: header 67 px, hero button ends at 532 px with the real fonts loaded.
- No horizontal scroll at any width checked; tables scroll in their own box.
- Demo, lost day ($2,390), calculator (leads x ticket x 52) and reduced motion behave as in the file.
- Video and call recording load only on play (`src/components/Home/MediaPlayers.jsx`). Images go through `next/image` (AVIF/WebP, width and height set).
- Page titles and descriptions as in the table; `/founding25` has no description and is `noindex`.

## 4. Wiring

| Element | Connected to |
|---|---|
| "Get my free lead audit" (header, hero, pricing, closing) | `/free-website-audit`, tracked with the section name |
| Audit quiz | 7 questions (`src/content/auditQuiz.js`); trade is Q1; email at Q3 creates the lead in Pulse and emails the team (`/api/audit-lead`); report on the spot with PDF (`/api/generate-audit`, `src/lib/auditPdf.js`); no site nav on the page |
| Founding 25 form | 4 fields; saved to Pulse leads, team email, real confirmation; "design preview" notice removed (`/api/founding-application`) |
| Call recording | Player in the phone tab when `recording` is set |
| Walkthrough video | Click-to-load embed with poster when `proof.video` is set |
| Pulse image | Real screenshot when `pulseScreenshot` is set |
| Demo conversations / lost-day tickets | `SCRIPTS` / `TICKETS` in `src/content/homeContent.js` |

Leads go to Pulse (`leads/`), the team email queue (`email_alerts`, sent by `functions/index.js`), and optionally `CRM_WEBHOOK_URL`.

Private page: not linked anywhere, not in the sitemap or robots.txt, `<meta name="robots" content="noindex, nofollow">` plus `X-Robots-Tag: noindex, nofollow`. "Founding 25" appears in no public page or shared script (checked on the build output). Note: like every Next.js page, the route name is listed in the framework's public route manifest. Open to anyone with the address (decided: no invite links).

## 5. Content to replace (all in `src/config/siteSettings.js`, or Firebase `settings/site_public`, no code change)

| Slot | Setting | Now (fallback) |
|---|---|---|
| Integrations | `integrations` | Google Calendar only |
| Call recording | `recording` | No player; transcript kept |
| Pulse screenshot | `pulseScreenshot` | Illustration + "Illustration with sample data." |
| Video | `proof.video` | No video block |
| Pilot client content | `proof` | Whole proof section removed |
| Public pricing | `pricing.confirmed` | Not confirmed: no figures on the site or in the chatbot |
| Guarantee + lead number | `guarantee.leads` | Guarantee block removed (pricing box and private page) |
| Days to go live | `daysToLive` | Line removed |
| Spots left | `privateOffer.spotsLeft` | Count removed |
| "Are calls recorded?" question | `callRecordingQuestionApproved` | Not shown until legal approves |

Sample captions, masked phone numbers and ticket values are kept as in the file. WhatsApp is removed from the site: no WhatsApp demo tab, no WhatsApp row in the example table, and the 12:40 PM lost-day lead shows no channel (its $850 still counts toward $2,390).

## 6. Tracking, testing and launch

- Events (`src/lib/track.js`): audit_click (with section), audit_start, audit_complete, demo_tab (with channel), calculator_used, video_play, recording_play, founding_submit, scroll depth 25/50/75/100. Sent to GA4 (loaded only after cookie consent) and to `/api/analytics` (stored in `site_events`).
- Split test (`src/proxy.js`, `src/lib/homeProps.js`): hero headline A vs "The 1 AM call gets answered. The job gets booked. You stay asleep.", 50/50, sticky per visitor, events carry `experiment_id` and `hero_variant`. Turn off with `experiment.active: false`.
- Hero headline, subheadline and image swap from `hero` in the settings.

### Launch checklist

| Item | Status |
|---|---|
| Section 2 fixes are live | Done in code; live after deploy |
| No amber slot visible | Done (checked on build output) |
| "Founding 25" on no public page; `/founding25` noindex | Done (checked) |
| Hero fits first screen at 390 px | Done (button ends at 532 px) |
| No floating element covers a button | Chat icon steps aside (checked); cookie bar is the small bottom banner section 2 asks for, until answered |
| Demo tabs and Replay | Done (checked) |
| Counter reaches $2,390; calculator updates | Done (checked) |
| Both forms deliver to the CRM, test lead arrives | **Needs you**: submit one test of each form on staging and confirm it in Pulse and your inbox |
| All events appear in analytics | **Needs you**: deploy `database.rules.json` (`firebase deploy --only database`) so `site_events` can be written; set `NEXT_PUBLIC_GA_MEASUREMENT_ID` if GA4 should be used |
| Lighthouse mobile 90+ | **Needs you**: run Lighthouse on the deployed site |
| Keyboard use and visible focus | Done: skip link, focus outlines, arrow keys on demo tabs, quiz focus moves to each question |
| Privacy, Terms and Cookies links load | Done (checked) |
