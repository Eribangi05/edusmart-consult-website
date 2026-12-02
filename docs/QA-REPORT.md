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

## Open items

- Homepage mobile LCP is 3.0 to 3.3 s on throttled 4G. The intro text waits on four stylesheets and a font. Next step would be inlining critical CSS, which needs a build step and was not done blind.
- Lighthouse "heading order" (h3 followed by h4) on the homepage: best-practice only, not a WCAG failure.
- axe could not judge about 60 text/background pairs on the homepage because of gradients and decorative layers. Check by eye.
- 18 titles over 70 characters and 50 descriptions over 170 characters may be cut off in search results.
- Kinyarwanda wording added in this pass (titles reuse existing page headings; the two descriptions are new) should be reviewed by a native speaker.
- Cloudflare Pages build fails on `main` too, probably because of the 78 MB `assets/downloads/Ikimina-Setup-1.2.1.exe` (limit 25 MB per file).

## Pages whose whole content is still English in /fr and /rw (needs full translation by a person)

Titles were left in English on purpose, so they match the page text.

### fr/ (25 pages)

`case-field-data.html`, `case-savings-group.html`, `case-school-rollout.html`, `fmis-api.html`, `product-abasare.html`, `product-budgetwise.html`, `product-codevault-manager.html`, `product-ironlog.html`, `product-jus-champion.html`, `product-kidsreads-rwanda.html`, `product-little-math-stars.html`, `product-mindgym-mathematics.html`, `product-mpms-drc.html`, `product-nightshift-manager.html`, `product-nursery-1.html`, `product-nursery-2.html`, `product-nursery-3.html`, `product-rwanda-drive.html`, `product-smartcart.html`, `product-studentlearn.html`, `product-teacherdesk-pro.html`, `product-ubumenyi-bw-abana.html`, `product-umudugudu-connect.html`, `product-vjn-ims.html`, `school-timetable.html`

### rw/ (24 pages)

`case-field-data.html`, `case-savings-group.html`, `case-school-rollout.html`, `fmis-api.html`, `product-abasare.html`, `product-budgetwise.html`, `product-codevault-manager.html`, `product-ironlog.html`, `product-jus-champion.html`, `product-kidsreads-rwanda.html`, `product-little-math-stars.html`, `product-mindgym-mathematics.html`, `product-mpms-drc.html`, `product-nightshift-manager.html`, `product-nursery-1.html`, `product-nursery-2.html`, `product-nursery-3.html`, `product-rwanda-drive.html`, `product-smartcart.html`, `product-studentlearn.html`, `product-teacherdesk-pro.html`, `product-ubumenyi-bw-abana.html`, `product-umudugudu-connect.html`, `product-vjn-ims.html`
