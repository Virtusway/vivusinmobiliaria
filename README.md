# Vivus Inmobiliaria

Astro site in Spanish, English, Valencian and French, deployed on Netlify. Pages are static; forms use Office365 SMTP through a Netlify function. They do **not** use Netlify Forms.

## Development and checks

Use Node 24.11+ and the pnpm version declared in `package.json`.

| Command                          | Purpose                                                                |
| -------------------------------- | ---------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile` | Install dependencies                                                   |
| `pnpm dev`                       | Local Astro server, including the development contact endpoint         |
| `pnpm check`                     | Formatting, lint and type checks                                       |
| `pnpm fmt`                       | Format maintained files                                                |
| `pnpm test`                      | Contact delivery and deployment configuration tests; no external email |
| `pnpm build`                     | Check types and generate pages and optimized images                    |
| `pnpm audit:migration`           | Audit all built routes, forms, assets, links, SEO and redirects        |
| `pnpm audit:assets`              | Find unreachable public WordPress assets in the built graph            |
| `pnpm check:forms`               | Exercise the running local API without sending email                   |

Python 3.11+ is required for the migration audit. GitHub Actions runs checks, tests, the production build and both audits on pushes and pull requests.

## Content and assets

- `src/data/routes.json` is the route manifest. `routes.ts` provides typed access; scripts read JSON directly.
- `src/data/listings.json` owns the homepage inventory, URLs and translated descriptions. All languages render the same listings through `Listings.astro`. Edit this file once to update inventory; rebuild to publish it.
- Other page copy is in `src/content/wp-pages/`. `<!--LISTINGS-->` and `<!--NETLIFY_FORM:...-->` insert Astro components. The legacy form marker name is retained only as an internal content delimiter.
- Source photographs live in `src/assets/uploads/`. `src/lib/images.ts` runs imported HTML images and backgrounds through Astro's image pipeline; listings use Astro's `Image`. Output uses WebP, responsive widths and hashed URLs. Listing images stop at 1280px; other images stop at 1920px.
- Maintained CSS is bundled from `src/styles/`; vendor JavaScript lives in `src/vendor/`. Swiper loads on slider pages and Lottie on buyer-agent pages. Figtree is self-hosted under `public/fonts/` with its license.
- Hashed `/_astro/` assets can be cached immutably. Unversioned public paths revalidate.

After removing content, build and run `pnpm audit:assets`. Review its report, then use `node scripts/audit-assets.mjs --prune` to remove unreachable files **only under `public/wp-content/`**. Rebuild and run both audits again. The WordPress refresh/download scripts have been retired: refreshing source HTML would overwrite the curated inventory and translations.

The optional migration audit flags `--live` and `--cached` compare against historical WordPress content. Intentional translations, unified inventory and optimized image URLs will appear as differences; the offline audit is the CI check.

## Netlify deployment

`netlify.toml` configures Node 24, `pnpm build`, the `dist` publish directory, redirects and cache/security headers. Set server-only runtime variables from `.env.example`:

- `EMAIL_USER`: Office365 sender mailbox, with SMTP AUTH enabled.
- `EMAIL_PASS`: SMTP credential.
- `EMAIL_TO`: optional recipient; defaults to `crm@virtusway.com`.

The explicit `netlify/functions/contact.ts` route handles both `/api/contact` and `/api/contact/`. It has a platform rate limit of **5 POST requests per minute per IP/domain**, including the native function URL. No CAPTCHA is used. The Astro endpoint shares the handler for local development; platform rate limiting must be checked on Netlify. A 429 response shows a localized wait-and-retry message without clearing the form.

Failed deliveries return an error and a reference ID. Logs contain `contact.delivery_failed`, the same ID, SMTP code/status and whether recovery storage succeeded; they omit submitted details and raw SMTP messages. Failed submissions are retained privately in the `contact-failures` Netlify Blobs store. Successful submissions are not stored. Netlify provisions access in deployed functions; a plain Astro server has no Blobs context.

To recover a failed enquiry, open **Data & Storage → Blobs → contact-failures** in the Netlify project, locate the date/reference key and download its JSON. Confirm whether mail arrived before resending: SMTP timeouts can occur after acceptance. Resolve the enquiry and delete its blob. There is no automatic replay. A daily scheduled function removes records older than 30 days (at most 31 days before cleanup). Limit dashboard access to staff who handle enquiries.

Monitor the contact function logs for `contact.delivery_failed` and `contact.failure_storage_failed`; configure your Netlify log drain/monitoring to alert on these events. This repository does not provision an external alert service. A storage outage is logged separately and still returns a delivery error to the visitor.

Before launch, verify real inbox delivery and reply-to headers, Blobs recovery during an intentional SMTP failure, the sixth-request 429, scheduled cleanup and the three homepage redirects on Netlify. Local tests cannot prove hosted rate limiting, scheduled execution or inbox delivery.
