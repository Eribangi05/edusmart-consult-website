# QA report (2 December 2026)

Tested in headless Chromium against the repo files. Speed numbers use a local server with compression on, matching the live `.htaccess` (deflate and caching).

## Results

| Check | Result |
|---|---|
| Layout, 5 widths (320, 390, 768, 1280, 1920 px), 12 pages in EN/FR/RW | no sideways overflow, no JavaScript errors, no failed requests |
| Accessibility (axe, WCAG 2.0/2.1/2.2 A and AA), 12 pages, desktop and mobile | 0 violations |
| Keyboard (40 tab stops on the homepage) | every stop shows a visible focus style |
| Lighthouse desktop (home, FR home, RW products, product pages) | Performance 99 to 100, Accessibility 99, Best practices 100, SEO 100 |
| Lighthouse mobile (simulated slow 4G) | Performance 92 to 100, Accessibility 98 to 99, Best practices 100, SEO 100; homepage LCP 3.0 to 3.3 s (target 2.5 s) |

## Fixed in this branch

- Mobile: floating button and cookie notice no longer cover the Call / WhatsApp / Get a quote bar; no mid-word breaks in intro text.
- Kinyarwanda homepage no longer scrolls sideways at 320 px.
- Footer Facebook icon matches the other round icons.
- Twitter/Open Graph tags complete on 245 pages; empty `google-site-verification` tag removed; 6 product pages added to the sitemap.
- 13 French/Kinyarwanda page titles and 4 descriptions translated (taken from each page's own translated heading).
- 322 "Learn more" / "Read more" links now name their destination (hidden text), which fixed the Lighthouse SEO score.
- Header/footer logo served at 2x display size (21 KB instead of 44 KB) on every page.

## Added on 2 December 2026: product comparison and solution finder

- **Compare products** (products page, EN/FR/RW): tick up to 3 product cards, press Compare, see category, status, devices, offline support and purpose side by side. It reads the site's own product cards, so there is no second list of products to keep up to date.
- **Find the right solution** (`solution-finder.html`, `fr/`, `rw/`): three questions (who you are, what you need, internet quality) give up to 2 services and up to 3 products, plus links to request a consultation or message on WhatsApp with the answers pre-filled. Nothing is stored or sent from the browser. Banners on the homepage and products page lead to it.
- Recommendations come from a fixed table in `assets/discover.js` (which product suits which audience and need). Products built for one named client (VJN-IMS, MPMS-DRC, Jus Champion, CodeVault Manager), in-development products and lifestyle apps are deliberately left out of recommendations.
- Tests (headless Chromium): comparison and finder pass in all three languages (selection limit, dialog open/close with Escape, answers to results, every recommended link returns 200, no JavaScript errors). Layout at 320 to 1920 px: no overflow on the 10 pages tested. Accessibility (axe): 0 violations. Lighthouse on the three finder pages: performance 100 on mobile and desktop, CLS 0, accessibility 98 to 99, best practices 100, SEO 100.
- The Kinyarwanda text of the finder (questions, answers, results) is my own wording built from terms already on the site. Please have a native speaker review it.

## Added on 2 December 2026 (later): enquiries inbox, phase 1

- `admin/` (login-protected inbox) and `api/enquiry.php` (receives a copy of each enquiry from the contact form, the consultation request form and the quote wizard). Uses PHP with MariaDB (`mysqli`, prepared statements). The configuration and database password live outside `public_html`.
- Tested against MariaDB 10.11 and PHP 8.3 on a test copy (your host runs PHP 8.4 and MariaDB 10.11): 63 scripted checks pass (first-time setup, wrong and right sign-in, brute-force lockout, forged requests, script and SQL injection attempts, spam limits, signed-out access, status/notes/CSV/delete, audit log), plus 11 browser checks (real forms in English, French and Kinyarwanda land in the inbox; if the inbox is down the visitor still sees success).
- Not tested on your real hosting. First sign-in on the live site is the real test: follow `docs/CMS-SETUP.md` and send a test message.
- The privacy page (EN/FR/RW) now says enquiries are also kept in a private inbox on our server and can be deleted on request. The Kinyarwanda sentence is my wording and needs a native speaker's check.
- Known limits: one role (administrator); no email notification from the inbox itself (Formspree still emails you); the visitor-address limit uses the address the server sees, so if the site is ever put behind a proxy such as Cloudflare it would need a small change.

## Added on 2 December 2026 (evening): responsiveness fixes and animations

**Floating buttons (responsiveness).** An audit at 11 screen sizes (320 to 1920 px) found that six floating items (WhatsApp chat, community button, assistant, back-to-top, display settings, cookie notice) were placed separately and covered buttons, inputs and each other (102 problem cases, including one caused by my own earlier fix). They now sit in two tidy columns of matching round icons: right = WhatsApp chat, assistant, back-to-top; left = community, display settings. The cookie notice is a slim bar; while it shows, the floating buttons wait. The compare bar and download toast sit above it. When the assistant chat is open, the buttons that would cover it step aside. The audit dropped from 102 to 44 cases; what remains is the normal mobile bottom bar and the first-visit cookie bar.

**Hero on laptops.** On screens 720 to 860 px tall the hero headline and spacing now scale with the screen height, so all three buttons are on the first screen in English, French and Kinyarwanda (they ended at or below the bottom edge before).

**Animations.** Before this change the site's scroll animations existed on 37 of 86 English pages (often one block each) and count-up numbers on 3 pages; they are switched off entirely when a device is set to "reduce motion". Now:
- Scroll reveals with a soft stagger on every page, built from the site's own cards, sections, tiles and plain content blocks; blocks already on screen at load are never hidden.
- Count-up on the real statistic numbers (years and 0/1 are never animated).
- Hover lift on cards, soft press on buttons, icon scale on hover.
- Inner-page headers and the hero photo arrive gently (text is visible from the first frame, so reading is never delayed).
- Smooth page-to-page transitions in Chrome and Edge.
- New **Animations** switch in the display settings (all 248 pages). Default follows the device's "reduce motion" setting; the visitor's choice overrides it and is remembered. Kinyarwanda label "Animasiyo" is my wording: please have it checked.
- Only opacity and the separate `translate` property are animated, so nothing shifts: CLS stays 0 and mobile home performance is unchanged (93).
- Tests: every animated block appears after scrolling on 8 pages in 3 languages; jumping to a section and scrolling back leaves nothing invisible; counters climb to the true numbers; hover, switch on/off, reload memory and "reduce motion" devices all behave; no JavaScript errors; axe 0 violations.
- Known: pages whose content starts right under the header (contact form) have no scroll reveals by design; forms are never faded in.

## Added on 3 December 2026: use the whole laptop screen

Reported: on a laptop the content sat in a narrow column with wide empty strips on both sides, and the floating buttons sat alone in those strips. The owner prefers a clean, full-width screen and is happy for the floating buttons to sit over the content as the page scrolls.
- The content column was fixed at 1160 px. It now follows the screen with a thin, even edge: 1462 px at 1536 wide (about 37 px each side, 5% of the width; was 24% empty), 1800 px at 1920 wide (6%; was 40%), 1300 px at 1366 wide. Phones and small tablets are unchanged.
- The floating buttons (WhatsApp chat, assistant, back-to-top, community, display settings) are smaller round icons (46 px, 48 px on phones) that hug the screen edge and may cover content while scrolling. They never overlap each other, except the community button's one-time nudge bubble on phones.
- On screens under 960 px tall the top banner is one slim line (32 px, was 42) and, on wide screens, the header is slimmer (62 px, was 82). Together 94 px instead of 124 px at 1536x730.
- The hero photo is capped at 36% of the screen height on laptops, so the hero buttons end 551 to 754 px down on every laptop size tested, in English, French and Kinyarwanda.
- Plain paragraphs keep a comfortable line length (84 characters) inside the wider column.
- Tests: no sideways scroll on 12 pages at 5 widths, axe 0 violations (the phone link in the slim banner was enlarged to meet the 24 px tap-target rule).

## Added on 4 December 2026: new Smart School Cloud address

- The "open the online app" buttons (smart-school-cloud, try, smart-school-app, downloads, in EN/FR/RW) now go to `https://smart-school-cloud-sync-y8bj.onrender.com/app/` (the Render service in the "Jean Paul" workspace). Before, they went to the older service in "INGABIRE's workspace". The address lives in one place: `assets/config.js` (`cloud.baseUrl` and `cloud.appPath`).
- `config.js` is now loaded without a version number on every page, so a later change to it needs only that one file (browsers and the service worker re-check it each time).
- Not changed on purpose: the FMIS and Amategeko web apps and the FMIS API pages still use the older server, and the Ikimina demo links still use the older Ikimina service. They need a decision first (they have their own accounts on that server).
- The demo app asks for a personal access code because the server's tester access gate is on (`TESTER_ACCESS_CODES` in the Render service settings). That is a server setting, not a website setting.
- Heads-up: each enquiry sent through the site's forms is also copied to the Smart School Cloud server (existing behaviour); with this change those copies go to the new server.

## Open items

- Homepage mobile LCP is 3.0 to 3.3 s on throttled 4G. The intro text waits on four stylesheets and a font. Next step would be inlining critical CSS, which needs a build step and was not done blind.
- Lighthouse "heading order" (h3 followed by h4) on the homepage: best-practice only, not a WCAG failure.
- axe could not judge about 60 text/background pairs on the homepage because of gradients and decorative layers. Check by eye.
- 18 titles over 70 characters and 50 descriptions over 170 characters may be cut off in search results.
- Kinyarwanda wording added in this pass (titles reuse existing page headings; the two descriptions are new) should be reviewed by a native speaker.
- The 78 MB Ikimina installer was moved to the Cloudflare R2 bucket and is now served from `https://downloads.edusmartconsult.com/Ikimina-Setup-1.2.1.exe`; it was removed from the repository (it was the only file over the 25 MB Cloudflare Pages limit). It remains in the git history. The Ikimina Android file (6.8 MB) stays in `assets/downloads/`.

## Pages whose whole content is still English in /fr and /rw (needs full translation by a person)

Titles were left in English on purpose, so they match the page text.

### fr/ (25 pages)

`case-field-data.html`, `case-savings-group.html`, `case-school-rollout.html`, `fmis-api.html`, `product-abasare.html`, `product-budgetwise.html`, `product-codevault-manager.html`, `product-ironlog.html`, `product-jus-champion.html`, `product-kidsreads-rwanda.html`, `product-little-math-stars.html`, `product-mindgym-mathematics.html`, `product-mpms-drc.html`, `product-nightshift-manager.html`, `product-nursery-1.html`, `product-nursery-2.html`, `product-nursery-3.html`, `product-rwanda-drive.html`, `product-smartcart.html`, `product-studentlearn.html`, `product-teacherdesk-pro.html`, `product-ubumenyi-bw-abana.html`, `product-umudugudu-connect.html`, `product-vjn-ims.html`, `school-timetable.html`

### rw/ (24 pages)

`case-field-data.html`, `case-savings-group.html`, `case-school-rollout.html`, `fmis-api.html`, `product-abasare.html`, `product-budgetwise.html`, `product-codevault-manager.html`, `product-ironlog.html`, `product-jus-champion.html`, `product-kidsreads-rwanda.html`, `product-little-math-stars.html`, `product-mindgym-mathematics.html`, `product-mpms-drc.html`, `product-nightshift-manager.html`, `product-nursery-1.html`, `product-nursery-2.html`, `product-nursery-3.html`, `product-rwanda-drive.html`, `product-smartcart.html`, `product-studentlearn.html`, `product-teacherdesk-pro.html`, `product-ubumenyi-bw-abana.html`, `product-umudugudu-connect.html`, `product-vjn-ims.html`
