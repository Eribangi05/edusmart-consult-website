# Content management system: proposal and progress

**Status (2 December 2026):** phase 1, the enquiries inbox, is built and tested locally (see `docs/CMS-SETUP.md`). Phases 2 to 4 are not built.

## Why the full system was not built in the first round
A content system is a secure back end: logins, a database, file uploads and enquiries with personal data. It cannot be tested on your real hosting from here, it needs decisions only you can make, and a half-finished or untested admin area on a live site is a security risk. A dashboard that looks real but does not save would be worse than none. So it is proposed as the next phase, not delivered.

## What already works without it
- Enquiries reach you by email through Formspree (`formEndpoint` in `assets/config.js`). If Formspree fails, the forms say so and show your email and phone.
- News, announcements, team and departments are read from `content/*.json`. `partners.json`, `projects.json`, `publications.json` and `testimonials.json` are empty, so those sections have nothing to show until real content exists.
- Product pages read from the product cards in `products.html`.

## Recommended design
- PHP 8 with PDO. SQLite needs no database account, so it is the simplest start; MySQL is fine if your hosting provides it.
- `/admin/` protected by login (hashed passwords, sessions, CSRF protection, login rate limiting, audit log). No default account: the first administrator is created once through a setup step that then locks.
- Phased, each phase testable on its own:
  1. **Enquiries inbox**: store contact and quote submissions, email you, statuses and notes, CSV export. Keep Formspree as a backup.
  2. **News, announcements, team, resources/downloads**: edit with a form instead of editing JSON; publish and unpublish; English, French, Kinyarwanda versions with a "missing translation" list.
  3. **Products, services, case studies, FAQ, partners, testimonials** with an approval step before anything is published.
  4. **Roles, two-factor sign-in if the host allows it, media library.**
- The database file or credentials live outside the public folder or behind a deny rule. Existing apps, `.htaccess` rules and downloads are not touched.

## What I need from you before starting
1. PHP version and extensions: in cPanel, MultiPHP Manager (version) and Select PHP Version (extensions: pdo_sqlite or pdo_mysql, mbstring, openssl).
2. Whether you want SQLite or MySQL, and (if MySQL) a new empty database and user created in cPanel.
3. Who will be administrators and which roles (editor, reviewer, enquiry manager).
4. How email should be sent (cPanel mailbox with SMTP details entered by you, never pasted in chat).
5. Confirmation that the database password in the `hospitality` app was changed.

## Analytics
`analytics.domain` in `assets/config.js` is empty, so no visitor analytics are collected. To switch on privacy-friendly Plausible analytics, create the site in your Plausible account and put the domain in that setting. The cookie notice already says the site sets no tracking cookies, which stays true with Plausible.
