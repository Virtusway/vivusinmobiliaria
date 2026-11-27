# Improvement status

Implemented in November 2026:

- Actionable, privacy-conscious SMTP diagnostics and visitor reference IDs; private failed-submission recovery with daily retention cleanup.
- Netlify platform rate limiting, without CAPTCHA, and localized retry messages.
- Immutable caching limited to hashed Astro output; unversioned assets revalidate.
- Astro image processing, responsive WebP listings and capped background images.
- Shared homepage inventory and translated descriptions instead of three HTML copies.
- JSON route manifest shared by runtime code and audit scripts.
- Removed unreachable public assets, duplicate fonts, unused maps code, jQuery and Font Awesome. CSS is bundled/minified, vendor URLs are hashed, slider/landing libraries load conditionally, and Figtree is self-hosted.
- Translated remaining English marketing/contact content and the accessibility statement; localized buyer-agent titles and lazy map labels; added real-estate agency structured data.
- CI checks formatting, lint, types, delivery tests, production output and asset reachability.

Operational work still required:

- Verify configured Office365 delivery, hosted rate limiting, private recovery storage and scheduled cleanup on Netlify.
- Connect function failure events to the team's monitoring/alerting service.
- Keep listings and partner-company details current. Partner pages and regional buyer-agent copy remain maintained HTML.
- Review mailbox authentication support with the tenant administrator before any future provider/authentication migration. This change retains the existing provider.

See [README.md](README.md) for the current editing, deployment and recovery procedures. Historical migration/browser evidence is recorded in [MIGRATION.md](MIGRATION.md).
