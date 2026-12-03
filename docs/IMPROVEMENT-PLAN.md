# EduSmart Consult website: improvement plan

Source of truth: the live cPanel `public_html` copy, imported in PR #1.
Scope: the corporate marketing site (85 English pages, 81 French, 81 Kinyarwanda).
Out of scope, do not touch: the apps and APIs (`fmis`, `amategeko`, `ikimina`, the subdomain apps, PHP endpoints, `.htaccess`, service workers).

## What the audit found (facts, not assumptions)

| Area | Result |
|---|---|
| Internal page links | 0 broken |
| `h1` | exactly one per page |
| Image alt text | none missing |
| `hreflang` | present on all indexable pages |
| Sitemap | 239 URLs, 6 product pages were missing (fixed) |
| Social/share tags | no `twitter:title/description/image` on 245 pages (fixed) |
| Empty `google-site-verification` tag | on 245 pages (removed) |
| Descriptions over 170 characters | 50 pages |
| Titles over 70 characters | 18 pages |
| Identical titles across EN/FR/RW | 33 sets, so FR/RW titles are probably untranslated |
| Missing files referenced by pages | 93 (see below) |
| Secrets in the repo | none; `config.local.php` exists only in the `hospitality` subdomain app and was never imported |

### Missing files (blocker for any visual work)
The pages load files this repo does not have, because `assets/` here is an older snapshot:
`assets/fonts.css`, `assets/fonts/*.woff2`, `assets/features.css`, `assets/features.js`, `assets/community.js`, many `assets/products/*`, `assets/photos/*`, `assets/brand/*`, `assets/kids-shots/*`, and several app downloads.
The real styling and behaviour sit in these files. Redesigning CSS without them would be guesswork and could break the live look.

## Decisions

1. Keep the static HTML architecture. No framework: it works, and a rebuild adds risk with no user benefit.
2. Do not redesign visuals until the real `assets/` folder is available.
3. Never invent statistics, clients, testimonials or outcomes. Content changes use only facts already on the site.
4. Do not machine-translate FR/RW. Flag untranslated strings for a human translator.
5. Keep all existing URLs. Nothing is renamed or deleted.
6. Server files and the subdomain apps stay out of GitHub.

## Phases

| Phase | Work | Status |
|---|---|---|
| 1 Discover/audit | Inventory, link, SEO and secrets checks | Done |
| 2 Safe SEO/technical fixes | Social tags, empty tags, sitemap | Done |
| 3 Social links | One Facebook link used 490 times; needs the correct address | Waiting on owner |
| 4 Get the full assets | Owner supplies `assets/` (without `downloads/` and `brochures/`) | Waiting on owner |
| 5 Design system | Tokens, type scale, spacing, components, written up in `docs/` | After 4 |
| 6 Homepage and navigation | Hero, trust strip, pillars, product showcase, audiences, final call to action | After 5 |
| 7 Services, products, knowledge pages | Shared templates, product filters and search | After 6 |
| 8 FR/RW | Titles/descriptions, language switch parity, human review list | After 6 |
| 9 Performance and accessibility | Images, fonts, Lighthouse, WCAG 2.2 AA checks in a real browser | After 5 |
| 10 Test and deploy notes | Responsive widths 320 to 1920, regression, cPanel deploy and rollback steps | End |

## Security notes for the owner
- Treat the database password in `hospitality.edusmartconsult.rw/api/config.local.php` as exposed (it was in a shared zip). Change it in cPanel and update that file.
- Do not share `.htaccess`, `php.ini`, `config.local.php` or `.env` files again.

## Known limits
- Lighthouse and Core Web Vitals numbers can only be measured on the real site or a full copy.
- The 78 MB Ikimina installer in `assets/downloads/` breaks Cloudflare Pages builds (25 MB per-file limit). Host it elsewhere or turn that project off.
