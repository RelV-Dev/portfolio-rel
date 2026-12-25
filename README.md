# RelV portfolio

PHP portfolio with a Supabase gallery, moderated guestbook, private admin dashboard,
and a server-side APInex assistant. Requires PHP 8+ with curl, DOM, and mbstring.

## Apply database changes before deploying this revision

1. Back up the current database. On a new database only, run `schema.sql`,
   `gallery_schema.sql`, and `guestbook.sql` first. Do not rerun seeds on production.
2. Run `migrations/001_public_access.sql` in the Supabase SQL Editor. It replaces
   the policies on these three application tables, creates the explicit admin
   allowlist, a public testimonial view, and an atomic shared rate limiter.
3. Confirm `rel@relv.biz.id` exists under Supabase → Authentication → Users, then
   run `migrations/002_enrol_admin.sql` in the SQL Editor. The dashboard fails closed
   until this account is enrolled. Passwords and browser-editable profile
   metadata cannot confer admin access.
4. Run `migrations/003_content_corrections.sql` (archive fixes), `004_seps_live.sql`, and
   `005_dashboard_content.sql`. 005 adds the tables, history, and storage buckets that the
   dashboard writes to; it is safe to run again and leaves existing rows alone. Until it has
   run, the site uses the files in `data/` and the dashboard says why saving is off.
5. In Vercel, open the project → Settings → Environment Variables. Add the values below for Production (and Preview if you test preview deployments). In Supabase, open Project Settings → API and copy the server-only `service_role` secret. In APInex, create/copy your API key. Generate `RATE_LIMIT_SECRET` in a terminal with `openssl rand -hex 32`. Add each value in Vercel one at a time; never commit them or enter them in browser JavaScript. Then redeploy so the PHP functions receive the new values. Do not paste secrets into chat.

   Add these exact names:
   `APINEX_API_KEY`, optional `APINEX_MODEL`, `SUPABASE_SERVICE_ROLE_KEY`, and
   a random `RATE_LIMIT_SECRET`. `APINEX_MODEL` may remain `gpt-6.1-sol`. The
   `.env.example` file lists variable names but contains no secret values.
6. After redeploy, verify admin login, guestbook submission/moderation,
   gallery edits, a public testimonial, and a real AI response. If the dashboard denies
   the account, check the exact email in Supabase Auth Users and rerun the enrolment SQL.

The migration was tested in an isolated PostgreSQL-compatible PGlite database,
not applied to production by this checkout. Do not deploy only the UI without
these migration and environment steps: the new UI intentionally does not fall
back to the old unrestricted tables or unprotected endpoints.

## Privacy and access

Public testimonials read `public_testimonials`, which excludes transfer proof,
chat screenshots, transaction dates, and prices. Project images are hidden by
 default until the admin explicitly approves publication with the new checkbox.
The original records are retained for the admin. Image URLs previously published
or copied elsewhere are not revoked by a database migration; remove or replace
those assets in Cloudinary if they must cease being publicly accessible.

The public guestbook can no longer insert directly into Supabase. The server
validates requests, enforces a distributed one-per-minute limit per IP, and sets
approval to false. AI allows ten requests per minute per IP. The limiter fails
closed when its configuration or database is unavailable. Bucket keys are HMACs,
not raw IP addresses. Vercel's platform-controlled forwarding header identifies
clients; other hosts use REMOTE_ADDR and should not trust arbitrary forwarded headers.

## Dashboard

`/dashboard` (`views/dashboard.php`, `assets/js/dashboard*.js`) edits everything on the site:
projects and case studies, awards, journey and map, skills, CV, contact, search texts, the
archive, clients, and the guestbook. Each part is one document in `site_content`; without a
saved document the matching file in `data/` is used, so the site works before the migration and
during an outage (`lib/content.php`). Texts are `{"id": "...", "en": "..."}`; a missing English
text falls back to `data/en.json`, then to Indonesian. Saving checks the version being edited, so
two tabs cannot overwrite each other, and the last thirty versions can be restored.

Pictures are resized in the browser and stored in the public `media` bucket. Transfer proofs and
chats go to the `private` bucket and open only through links that expire. `api/preview.php`
renders unsaved content after checking the admin's token, and stores nothing. The project's page
address cannot change after saving. The dashboard loads `supabase-js` 2.121.0 from this site.

## Cache and public data

Pages are kept by the CDN for five minutes (`s-maxage=300`), so gallery edits and
newly hidden records appear within minutes, and a stale copy may be served once while a
new one is made. A page whose gallery failed to load is never stored. The old clear-cache endpoint returns 410 instead
of pretending to invalidate the CDN. Database failure displays a retry state;
no stale local cache is served. Existing `api/cache_gallery.json` is untouched
and is no longer a runtime input.

## AI behavior

APInex reference: https://apinex.bond/developers/models/chat

`GET /api/chat.php` reports configuration readiness, not upstream health.
`POST /api/chat.php` accepts `message` (up to 1,000 characters), optional
`previous_question`, and `previous_source_ids`. Request size is limited to 8 KB.
Only the server's source catalogue is factual evidence. Previous questions are
untrusted context used to resolve references, never knowledge. Source IDs are
validated before the server returns original excerpts and anchor links. Model
prose cannot be displayed. Unknown IDs fail closed. This favors strict grounding
rather than generated paraphrasing; irrelevant source selection is still possible.

Requests such as "bawa aku ke SEPS" are answered in the browser from a list of places, without
a language model. `data/journey.json` supplies both journey modal details and AI evidence. Other
sources are the profile/skills/contact templates in `views/sections` and the same live
gallery loader as the page. Gallery links reveal the right pagination page.
Visitor messages and private testimonial fields are excluded. Each question and
public source catalogue is sent to APInex; history in browser storage is only for
display and expires after ten minutes. Follow-up context resets on page reload.

## Local development and validation

`php -S localhost:8765 -t . tests/router.php`, then open `http://localhost:8765/`.
Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to use another Supabase project.
PHP does not automatically load `.env` files; export variables or set them in hosting.

- `php tests/assistant.php`
- With the PHP server running and secrets unset: `python tests/endpoint_test.py`
- `node tests/database.cjs` requires `@electric-sql/pglite`.
- `node tests/browser.cjs` requires Playwright and Chromium. It tests the real
  local page with intercepted public testimonial/guestbook fixture responses;
  it does not mutate production data. Screenshots go to the system temp folder or `SCREENSHOT_DIR`.
  Set `BROWSER_EXECUTABLE` to use an installed Chrome.
- `php tests/translations.php` lists every text without English.
- `python tests/pages_test.py` checks every address in both languages; set `PHP_BIN` to
  also test the SEPS receiver. `node tests/features.cjs` covers the sky, live data,
  guiding assistant, page transitions, and layout widths. `node tests/demos.cjs` covers
  guiding assistant, page transitions, and layout widths. `node tests/share.cjs
  SEPS in 3D, the project demos, the journey map, the weather, and the opening; name one
  or more parts to run only those, for example `node tests/demos.cjs map weather`.
- `php -l api/index.php`, `php -l api/chat.php`, `php -l api/guestbook.php`
- `node tests/dashboard.cjs` signs in to the dashboard and follows edits to the public pages. It
  runs the real SQL on a local stand-in (`tests/fake-supabase.cjs`), never production. Needs
  `PHP_BIN`, Playwright, PGlite, and axe-core; name parts to run only those.
- `node --check portfolio-ui.js`

For ephemeral QA installs outside this buildless repository, set NODE_PATH to the
installation's node_modules directory and PLAYWRIGHT_BROWSERS_PATH to its browser
cache directory. No Node dependency is required at runtime.

## Structure

`api/index.php` only routes and loads data. The page lives in `views/` (`home.php`,
`partials/`, `sections/`), helpers in `lib/view.php`, styles in `assets/css`, scripts
in `assets/js`. Asset URLs carry a content hash, so they are cached for a year.

`lib/site.php` holds the addresses, languages, structured data, and sitemap:

| Page | Indonesian | English |
|---|---|---|
| Home | `/` | `/en` |
| All work, one project | `/karya`, `/karya/{slug}` | `/en/work`, `/en/work/{slug}` |
| Summary for judges and recruiters | `/ringkasan` | `/en/summary` |
| CV, print source only | `/cv` | `/en/cv` |

- `data/cases.json` and `data/cases.en.json`: the story on each project page.
- `data/en.json`: Indonesian to English for templates and data. `data/en.ui.json` does the
  same for scripts. Indonesian is the source; a missing entry stays Indonesian.
- `data/cv.json`: summary page and CV. After editing it, run `scripts/build-cv.cjs` to
  print the PDFs in `assets/files`; it stops if the CV no longer fits one page.
- `data/projects.json`: projects. `featured: true` gives a project an image block;
  the rest are listed under "Karya lain". Images are `assets/img/<image>.webp`.
- `data/achievements.json`: verified achievements shown in the maroon section.
- `data/journey.json`: school and university history.
- The archive section reads the Supabase gallery. `migrations/003_content_corrections.sql`
  corrects its outdated rows; run it once in the SQL Editor.

## Design and motion

Warm black `#12100D`, cream `#F4EDE1`, gold `#FFB800` for actions and key numbers,
maroon `#8A1C2C` for the portrait panel, achievements, and contact. Headings use
Bricolage Grotesque and body text uses Inter; both are self-hosted (SIL OFL).

Icons come from Lucide (ISC) and Simple Icons (CC0); rebuild the sprites with
`scripts/build-sprite.py`. `data/skills.json` lists the tools. All movement is in
`assets/css/motion.css` and `assets/js/motion.js`: loops stop off screen and with the
pause button on the portrait, and reduced motion shows every element in its final state.

- `assets/js/solar.js`: WebGL sun and the planets that pass behind and in front of the
  portrait. Without a GPU, or with data saver, the flat CSS sun stays.
- `assets/js/sound.js`: all sound is synthesised, so there are no audio files. It is off
  until the visitor presses "Suara"; the choice is remembered.
- `assets/js/sky.js`: morning, midday, dusk, or night behind the portrait, from the visitor's
  clock. `assets/js/live.js` lets the power of the SEPS device set the strength of the sun.
- `assets/js/transitions.js`: the chosen project picture grows into its own page
  (browsers without cross-document view transitions simply open the page).
- `assets/js/cursor.js`: pointer light, mouse only. The normal cursor stays visible.

There is no blocking preloader. Three.js and GitHub data load in parallel when the
canvas is 600px from the viewport. Reduced-motion and data-saver users get a manual
load button. Rendering pauses offscreen and in hidden tabs. The guestbook offers
pause/resume and respects reduced motion. Dialogs support keyboard activation,
Escape, focus trapping and focus restoration.

## Live SEPS data

`api/seps.php` receives the readings that the SEPS firmware already sends and shows the
latest one on the home and SEPS pages. Until a device
reports, and after two minutes without a reading, `assets/js/live.js` runs a model of one day
instead (four 1 Wp panels, a 20,000 mAh pack, weather seeded by the date). It is always
labelled "Simulasi"; keep that label. To connect the real device:

1. Run `migrations/004_seps_live.sql` in the Supabase SQL Editor.
2. Set `SEPS_DEVICE_TOKEN` in Vercel to the `device_token` of the firmware, then redeploy.
3. Point `ENDPOINT_TELEMETRY` in the firmware to `https://relv.biz.id/api/seps.php`.

Network address, signal strength, and token are never stored or shown.

Security references used:
https://supabase.com/docs/guides/database/postgres/row-level-security
https://vercel.com/docs/headers/request-headers

## Troubleshooting production HTTP 503

`RATE_LIMIT_SECRET` must be populated in Vercel → Settings → Environment Variables
for Production, alongside `APINEX_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY`, followed
by a redeployment. The locally generated `.env.credentials.local` is ignored by
Git and deployment; copy only its RATE_LIMIT_SECRET value into Vercel. It is not
loaded automatically by PHP.

If the POST response has `code: configuration_missing`, inspect Vercel Function
Logs for the missing variable names (values are never logged). If its code is
`rate_limit_unavailable`, check that migration 001 has created
`consume_public_rate_limit`, and that the service role key belongs to this
Supabase project. Do not disable the limiter to resolve a configuration error.

## Contribution Orbit

The GitHub scene lives in `github-scene.js`: a year of commits as a disc around the
sun, with 52 or 53 spokes of weeks and 7 orbits of weekdays. "Dengarkan setahun" plays the
year as notes. The facts beside it are computed from the calendar, never typed in.
Camera presets, pause, and a keyboard date slider expose the actual API data.
Missing calendar days stay empty. Rendering stops offscreen and in hidden tabs;
reduced-motion renders a complete static scene with usable camera controls.
Closing sections use compact spacing, including empty testimonials/guestbook.

The runtime is vendored under `assets/three-r128` with its MIT license. The
profile universe mounts as soon as these same-origin assets load, independent
of the GitHub response. Successful GitHub data is cached per browser session
for five minutes; failures retain profile exploration and expose a retry button.
Planet information comes from public page content. Orbit mode rotates the camera;
dragging pauses automatic orbit until Orbit/reset is selected again.

## Demos, map, weather, and share images

- `lib/demos.php` lists the projects with something to try; `views/partials/demo.php` holds the
  markup and `assets/js/demos.js` the behaviour. Everything runs in the browser with sample
  data. Embedded sites (The Road to Airlangga, YouTube) load only after a click.
- `assets/js/stage.js` drives sections whose picture stays while text scrolls: `seps-3d.js`
  on the SEPS page and `journey.js` on the homepage.
- `api/weather.php` asks Open-Meteo for the weather in Surabaya and lets the CDN keep it for
  15 minutes, so visitors' addresses are not sent there. Data is CC BY 4.0; keep the credit
  in the footer. The outline of Java comes from Natural Earth (public domain).
- After changing a project's title, summary, or picture, redraw its share image:
  `node scripts/build-cards.cjs http://127.0.0.1:8765` (same setup as `build-cv.cjs`).
- The opening plays once per browser. Clear `opened` from local storage to see it again.
