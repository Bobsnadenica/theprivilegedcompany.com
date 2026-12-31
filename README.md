# ThePrivilegedCompany website

The company website presents app and website development, automation, technical SEO, AI tools, cloud engineering, training, and private IT advisory. Its main call to action is “Request a 1:1,” with services available as a second route. This repository also contains a client budget and file portal, AWS infrastructure, and independent tools and experiments.

## Public site and enquiry flow

Edit the homepage in `index.html`, individual routes in `views/`, and Bulgarian
copy in `translations.js`. Run `node scripts/sync-route-pages.mjs` to embed the
route fragments in the static GitHub Pages entries and refresh CSP hashes.
Direct visits use this HTML immediately. In-site navigation fetches the same
fragments with `script.js`. Bump the relevant asset version when editing shared
CSS, JavaScript, or the fragments. Run `node scripts/check-public-site.mjs`
after generation.

The opening scene offers a 1:1 or a project enquiry. The consultation planner
also lets visitors choose a learning, building or troubleshooting topic. The
topic sets a prompt on Contact. A browser history entry can recover the most
recent enquiry form while the document remains open. Its fields stay in memory.
Only an opaque ID and navigation state are written to browser history.

**Send enquiry** uses `contact-inbox.js` to deliver the submitted details to the
private team inbox. **Use email instead** prepares a draft for the visitor to
copy or send in their mail app. The team agrees scope, price and timing before
booking. Test delivery with the mock in the public site checks.

## Visuals and assets

The homepage loads `scroll-studio.js` for the landscape and lazy-loads the
interactive golden sculpture near the planner. Short windows and reduced motion
use the static scene. Validate with `node scripts/check-scroll-studio.mjs`,
`node scripts/check-hero-sculpture.mjs`, and `node scripts/check-starfield.mjs`.

The chapter buttons follow the current scene. Motion uses a single WebGL
landscape and three particle forms. With WebGL unavailable, `scroll-studio.js`
interpolates frames from local WebP sheets. After camera or geometry changes,
use `node scripts/render-studio-sheets.mjs` with local Chrome and Playwright
to regenerate both orientations. Bump the sheet cache version, then run
`node scripts/check-scroll-studio.mjs`. No browser automation library is shipped.

The main site, portal sign-in and Tech Tools index use local Google Fonts WOFF2
subsets in `assets/fonts/` (Fraunces v40 and Manrope, with OFL notices).
The portal build is served under `/portal/` from the site root. Rebuild changes
in `portal/src/` with `npm run build` inside `portal/` and run `npm test` there.
The 336 × 420 contact thumbnail `assets/soroya-contact.webp` is a responsive
copy of `dev/soroya/assets/soroya-company-desk-2026-09-27.png` made with
`cwebp -q 85 -resize 336 0`. Keep the original and its provenance together.

## Nest & Quest budgeting RPG (2026-10-01)

[Nest & Quest](dev/nest-quest/) is an English/Bulgarian game in the project
catalogue. Its landing page explains local play and optional existing
company-account saving. Monthly budget opens first with income, spending, and
category graphs. Savings & net worth combines cash, manually valued stocks and
crypto, optional debts, an interactive 3D village, and the original fox-dragon
companion. The illustrated journey opens below the goal cards. A mobile action
dock opens easy income/expense entry with built-in or custom categories; date and
note are optional details. The editable ledger stays in collapsed history.
Choose up to 12 goals together, including car, wedding, home, safety-fund, trip,
or custom goals. Opening cash plus income minus expenses and investment purchases,
plus sales, forms one cash fund across months, allocated exactly by target size.
Cash changes make Ember react and move the route marker forward or back; six checkpoints and three
character forms follow the combined funded percentage. The procedural Three.js
village has twelve reversible levels tied to net worth, with animated builds, residents,
and a visible next reward. Goals use cash savings. Existing holdings declarations
and price changes do not create income; purchases and sales are cash transfers
excluded from spending graphs. Version 1/2/3 saves migrate losslessly to schema 4.
Earlier savings transfers remain neutral to avoid counting money twice. It adds
no bank integration, price feed, currency conversion, or paid service.

The optional account save uses the existing Cognito/Identity Pool/S3 backend and
an isolated `.nestquest/` application document, hidden from the portal Files list.
Source, generated output, asset provenance, development commands, privacy, and
verification details are documented in [the game README](dev/nest-quest/README.md).

## Family audio library

[`dev/kids/`](dev/kids/) lists recordings by their uploaded filenames. Audio
metadata is loaded from the private S3 manifest at `prikazki/manifest.json`; the
browser requests an expiring playback URL only after a visitor selects a file.
Playback opens a compact persistent player, and each recording has an individual
download action. The page has English/Bulgarian language switching and offers a
`Download all` button when `prikazki/Archive.zip` is present. Uploads and deletes
in that S3 prefix rebuild the manifest through the Terraform-managed Lambda. See
[backend/README.md](backend/README.md) for its permissions, deployment steps and
cost boundaries.

## Soroya and company contact (2026-09-27)

Soroya is the owner-appointed Head of HR & Operations persona, company face, and
first point of contact. Her main-site presence is confined to Contacts, with one
concise disclosure. Home, About and the project hub do not repeat a Soroya feature.
The actual team reads and answers enquiries and makes commitments.
The existing company contact route handles enquiries. No separate applicant
form or hiring automation is used.

The standalone introduction at `dev/soroya/` has English and Bulgarian pages,
native language links, a shared portrait presenting her business and model roles with provenance, and
the existing privacy/deletion links. The introduction uses one concise character
disclosure without repeating generation wording in captions or copy. Contact-page
language switching also selects
the matching Soroya introduction. See `AGENTS.md` for durable role boundaries.

## Services and quote-based pricing (2026-09-27)

The Services page now presents generic capabilities without public project names,
logos, screenshots, or showcase links. Relevant work examples are shared on request.
A Pricing note and each service's Request a quote action lead to the existing
contact flow, preserving the selected service and English/Bulgarian language.

All services, including mentoring, are priced by quote. The former fixed training
price was removed from the Services page, FAQ, terms copy, and structured data.
This pricing policy supersedes older fixed-price references in the change history.
The independent projects remain available through Projects & experiments.

## Public-content cleanup (2026-09-27)

The projects hub now uses neutral labels. The recipe demo is **Домашни рецепти**
at `dev/recipes/`. Personal profile pages, private task-list files, the remote-PC
account shortcut, and the employer-specific telephony guide have been removed.
Mist of Atlas now uses the company website and public contact address. Technical
product names, our independent projects, public reference datasets, and required
third-party attribution remain.

The development service worker uses cache version 5 to retire old cached pages.
Published source documentation uses portable paths, and Python interpreter caches
are ignored. This cleans the current published tree; earlier Git commits and
copies already downloaded elsewhere are outside this change.

## Individual consultations (2026-09-27)

The public site explicitly welcomes individuals and businesses. The homepage has
a fourth service card for 1:1 consultations, with a two-column desktop grid and
single-column mobile layout. The Individuals tab offers `1:1 Tech Consultations`
separately from mentoring; its contact link selects Consulting or advisory.
Consultation scope and price are agreed before the session. The existing 100 EUR
training price is unchanged and does not become a general consultation price.

Contact, company, personal IT, FAQ, and metadata copy reflect the broader audience
in English and Bulgarian. Native service actions now say Let's talk. Browser QA
covered all six changed views at 320 px in Bulgarian/light and desktop in
English/dark, plus consultation selection and prepared drafts in both languages.
No email was sent. Regression, syntax, CSP and whitespace checks pass.

## One-to-one mentoring (2026-09-27)

The homepage and Individuals service card now describe practical AI and IT mentoring
with a certified IT architect. The existing 100 EUR session price is unchanged.
The homepage's Discuss mentoring link selects the existing Tech Training enquiry;
old service links remain compatible. The Tool Suite card highlights command practice
and interactive cloud and networking examples. English and Bulgarian copy stay in sync.
No checkout, paid service, new dependency, or homepage project showcase was added.

Local checks cover both languages, service selection, 320/390 px layouts, the
desktop service card, both themes, regression checks and browser console errors.
Social artwork and verified publication records live in the sibling `Social/` folder.

## Enquiries and social landing pages (2026-09-27)

The owner chose a free email-client flow. The contact form now prepares a draft to
`contactus@theprivilegedcompany.com`; the visitor must review it and press Send.
It no longer uploads public enquiries to AWS. Entered details remain on the page,
with a complete copyable draft for long messages or an unavailable email app.
No automatic email service, subscription, paid plan, or mail DNS change was added.

After an iPhone report, Prepare email now reveals the message and a separate native
Open email app link instead of redirecting the browser automatically. Copy email
address is always available; clipboard denial reveals a selectable address field.
Editing a form field hides the stale prepared draft until it is regenerated. Native
app opening still depends on the visitor's browser and configured email app; an
iPhone end-to-end check is separate from desktop/browser and regression tests.

The homepage now leads into websites, apps, and automation. At the owner's request,
project showcases stay on their dedicated pages instead of the homepage. The repeated
lower-page Who we are and Explore all services navigation links are removed. Both languages retain the existing
studio design, particle effects, and warm light theme. The Facebook footer follows
the selected language; both official pages appear in Organization `sameAs`.

`?lang=en` and `?lang=bg` override a saved preference. Without that parameter, the
saved choice still applies. Supported Facebook labels (`facebook`, `organic_social`,
`company_launch_en`/`company_launch_bg`, and optional `page_button`/`introduction_post`)
stay in memory through SPA navigation and appear in the prepared email. Full reloads
recapture only the current URL's labels. Arbitrary query data and advertising click
IDs are omitted. Opening a draft is not a sent or received enquiry, and there is no
conversion tracking.

Asset version `20260927e`. Regression, syntax, CSP, and whitespace checks pass.
The original release covered 88 route/language/viewport combinations. This follow-up
checked the changed contact flow in English and Bulgarian, desktop and 320/390 px
layouts, light/dark themes, and homepage navigation; no overflow or console errors.
Native
mail-app delivery requires the visitor's configured client and explicit Send action.

Cloudflare's existing apex redirect now covers both HTTP and HTTPS and preserves
page paths/query strings. Eight production URL checks reached the expected HTTPS
`www` URL with HTTP 200. GitHub Pages and email DNS were unchanged. Mail MX records
currently point to iCloud; no claim is made about downstream mailbox forwarding.

## Release review (2026-09-20)

The studio layout, responsive particle background, orange light theme, and bilingual
language selector are retained. Service cards now use native links with separate
showcase actions. Navigation announces the current page, moves keyboard focus to
the new heading, and skips the transition delay on the initial home load. The skip
link stays on the current page and preserves an unsent contact draft. Failed contact
delivery offers an explicit button to reopen the prepared email draft.

The release uses asset version `20260920a`. Regression and syntax checks pass, as do
88 browser route/language/layout checks at 320, 390, 820, and 1440 pixels. All six
showcase URLs responded successfully. No real contact brief was submitted. The Terms
draft still needs the owner's jurisdiction and legal review; the two infrastructure
findings below remain open. These checks are not a full security or delivery certification.

## Security and QA follow-up (2026-09-10)

The light theme now uses amber backgrounds and burnt-orange controls. The public
site also has hashed inline-script CSP, safer form defaults, guarded and bounded
contact submission, exact route matching, native modified-link behavior,
keyboard service tabs, and corrected animation lifecycle handling.

Run `node scripts/sync-route-pages.mjs` after editing copy, templates or inline scripts.
It refreshes the static pages, sitemap and CSP hashes. Then run
`node scripts/check-public-site.mjs` and `node scripts/check-bilingual-seo.mjs`.

The follow-up passed 88 browser layout checks across both languages and themes,
and regression checks for navigation, form failures, CSP, motion, and 20 core
palette contrast pairs. No live briefs were sent. See
[security_best_practices_report.md](security_best_practices_report.md) for scope,
evidence, and two open infrastructure findings: server-side inbox abuse controls
and real HTTP security headers.

## English and Bulgarian copy

The public site uses a native language selector with full language names,
`English` and `Български`, and a neutral globe icon. Labels, placeholders,
service descriptions, form feedback, and the terms draft are translated.
Bulgarian action labels use a consistent polite tone. The existing legal draft
notice and unfilled jurisdiction details are preserved in both languages.

Language QA covered 88 route/language/layout combinations and 22 exact English
round trips. Form values survive language changes. The heading animation now
retains its source text when the language changes mid-animation; this is covered
by `node scripts/check-public-site.mjs`. Publish the regenerated route shells
with the matching translation and script assets.

## Run the public website locally

The September 10 studio refresh adds a native SVG orbital hero, an illustrated
three-step approach, quieter background composition, a compact header, visible
showcase artwork, and editorial services/company layouts. Both languages remain
supported. No dependencies were added. Existing showcase artwork
is reused; the atlas preview crops out outdated snapshot counts. New product
screenshots and an approved portrait would be future content improvements.

The router now ignores stale navigation responses and errors. Showcase links
inside service cards keep their own keyboard action. Run the regression check:

```sh
node scripts/check-public-site.mjs
```

Local validation: 88 route/layout checks covered all 11 public routes in both
languages, using light mode at 320/820 pixels and dark mode at 390/1440 pixels.
No horizontal document overflow or duplicate visible page headings remained.
Browser checks covered tabs, keyboard showcase navigation, service context,
required fields, invalid email, Back/Forward, the portal link and the skip link.
Screenshots were inspected during browser review. Reduced-motion rules were
reviewed in source; OS-level motion emulation and live delivery were not tested.
Core HTML/CSS/JS/translation assets grew by approximately 2.5 KB gzipped; this is
an asset-size comparison, not a measured loading-speed score. No production
briefs were submitted during that validation.

The follow-up restores a stronger particle field and click ripples while retaining
the studio layout. Cursor coordinates update directly on pointer events, without
position easing or a continuous follower loop. Desktop canvas timing now permits
every 60 Hz frame; compact/economy particle limits remain unchanged. The regression
script also checks cursor alignment, pointer fallback, desktop frame cadence, and
the absence of an animation loop in reduced-motion mode.

From the repository root:

```sh
python3 -m http.server 5173 --bind 127.0.0.1
```

Open `http://localhost:5173/`. The public website has no package installation or build step. Serve it over HTTP; opening HTML through `file://` does not support its routing and fragment loading correctly. The configured S3 CORS origins include `http://localhost:5173`, but not `http://127.0.0.1:5173`.

**The root `run.sh` is a Git publishing shortcut:** it stages everything, commits, and pushes. It does not start a development server.

The basic Python server serves existing route directories but does not reproduce GitHub Pages' custom 404 fallback. Use a mocked inbox for local form checks. The email alternative can be tested without an AWS connection.

## Repository map

| Location | Responsibility |
| --- | --- |
| `index.html` | Shared shell, inline home content, navigation/footer and SEO metadata |
| `script.js` | SPA routing, translations, contact delivery, service selection, animations and architecture interactions |
| `styles.css` | Shared design tokens, layout, responsiveness, motion and accessibility styles |
| `translations.js` | English/Bulgarian language metadata and Bulgarian text/attribute translations |
| `site-seo.js` | Shared route metadata, canonical URLs, language pairs and structured data |
| `service-pages.js` | English and Bulgarian service copy and matching enquiry keys |
| `views/` | Route fragments for navigation. The three dedicated service fragments are generated from `service-pages.js`. |
| `scripts/sync-route-pages.mjs` | Generates English and Bulgarian HTML, translated metadata and `sitemap.xml` |
| `manifest/`, `contact/`, other route folders | Generated `index.html` files for direct static-host requests |
| `portal/` | Separate Vite app and committed browser build for Cognito login, budget tracking, private TimeTo countdowns, personal files and the admin inbox |
| `backend/` | Terraform for the portal, public contact inbox and private S3-backed kids audio library |
| `backend/shorturl/` | Independent Terraform stack and Lambda for short links |
| `dev/` | Tool hub and independent projects with their own runtimes/build conventions |
| `share/` | Static sharing entry pages |
| `assets/` | Company logos and showcase images |
| `.github/workflows/refresh-trading-dashboard.yml` | Trading snapshot refresh, validation and automated data commits |

## Public website architecture

The main site uses vanilla JavaScript ES modules, CSS and the History API. The initial HTML contains the requested view in the selected language. After the first load, links marked `data-link` navigate within the SPA. The router loads fragments from `views/` and updates links, text, search metadata and page interactions.

| English | Bulgarian | Content |
| --- | --- | --- |
| `/` | `/bg/` | Home |
| `/manifest/` | `/bg/manifest/` | IT services and consultation options |
| `/website-development/` | `/bg/website-development/` | Website design and development |
| `/app-development/` | `/bg/app-development/` | Web and mobile apps |
| `/seo/` | `/bg/seo/` | Search engine optimisation and technical audits |
| `/who-are-we/` | `/bg/who-are-we/` | Company introduction |
| `/data-engine/` | `/bg/data-engine/` | Performance analysis |
| `/b2b/` | `/bg/b2b/` | Business software |
| `/personal-it/` | `/bg/personal-it/` | Private IT advisory |
| `/architecture/` | `/bg/architecture/` | Interactive architecture planning |
| `/privacy/` | `/bg/privacy/` | Privacy information |
| `/terms/` | `/bg/terms/` | Draft terms, excluded from search until finalised |
| `/faq/` | `/bg/faq/` | Frequently asked questions |
| `/contact/` | `/bg/contact/` | Project brief form |

Unknown paths use `views/not-found.html`. GitHub Pages routes them through `404.html` and the router marks them `noindex`. The separate `/dev/bg/` project keeps its original address.

The public site and project catalogue use the dark palette on every visit, regardless of earlier theme settings. The language switcher remembers the choice in `tpc-language` in localStorage. Legacy `?lang=bg` and `?lang=en` links select the requested language and retain other parameters and fragments. Check `translations.js` when editing English text because the language switcher uses normalised English strings as lookup keys.

The public pages include a canvas background, animated text and cursor interactions, a service enquiry flow, and selectable architecture layers. They support keyboard focus, a skip link and reduced motion.

## Contact briefs and client portal

**Send enquiry** writes one JSON request to the existing private S3 inbox using a write-only Cognito guest role. The form loads the delivery module only on submission. An unconfirmed retry from the same form uses the same conditional object key. **Use email instead** prepares a local draft to `contactus@theprivilegedcompany.com`. The visitor sends that draft from their email app.

The portal checks for new enquiries on login, when returning to the tab, and every two minutes while an authorized admin has the portal visible. Opening the bell displays the latest 50 pending enquiries. Marking one done updates the pending count.

The portal authenticates through a Cognito User Pool, including first-login password changes, then obtains temporary credentials through an Identity Pool. Its AWS SDK is bundled locally. IAM scopes personal files to `users/<email>/`; inbox permissions are gated by the configured admin email principal tag. Admins read new briefs and archive them by copying to `inbox/done/` and deleting the original.

Files is the portal's default screen after login and session restoration. Budget opens from its header icon: income/expenses, custom categories, monthly or all-time totals, separate category pie charts, editing/deletion and CSV export. EUR, USD, GBP and BGN remain separate. The private ledger lives at `users/<email>/.budget/ledger-v1.json`, with conditional writes to protect concurrent device edits. Saving requires connectivity; failed saves retain the current form. See the [portal guide](portal/README.md) for storage behavior and validation limits.

The Terraform defaults use `eu-west-1` and `theprivilegedcompany-bucket`. `portal/config.js` is generated from Terraform and contains public client identifiers. The delivery module uses that configuration to obtain short-lived guest credentials.

For portal work:

```sh
cd portal
npm ci
cp config.js src/config.js  # local Vite development config
npm run dev
```

To rebuild the portal from that directory:

```sh
npm run build
```

Vite uses `portal/src/` as its root and emits `portal/index.html` and `portal/assets/`. Those build artifacts are committed for static hosting. See [portal/README.md](portal/README.md) and [backend/README.md](backend/README.md) for additional setup; known outdated statements in those documents are recorded in [memory.md](memory.md).

## Hosting and change workflow

The repository publishes through GitHub Pages at `www.theprivilegedcompany.com`, with `CNAME` and `.nojekyll`. On 2026-09-20 the Pages API confirmed legacy branch publishing from `main` at `/`. `_headers` and `_redirects` are configurations for compatible alternative hosts; they do not configure GitHub Pages response headers. After a release push, wait for the Pages workflow for that commit, then compare changed live assets with the tested local files and inspect the published UI.

After changing the shell, copy, service data or search metadata, run the following from the repository root.

```sh
node scripts/sync-route-pages.mjs
node scripts/check-bilingual-seo.mjs
node scripts/check-public-site.mjs
node dev/scripts/check-local-references.mjs
node dev/scripts/check-repo-guardrails.mjs
node --test dev/scripts/test-*.mjs
```

Edit the shared `index.html` and source fragments outside the marked generated blocks. Add a route in `site-seo.js` with copy in both languages and link it from an existing page. For a dedicated service, edit `service-pages.js` and check the matching service key in `script.js`. Keep asset versions in sync across the shell, module imports and preload tags. Commit regenerated pages and the sitemap with their sources.

For public-site changes, check direct route loading, navigation and Back/Forward, both languages, mobile layout, keyboard access, and reduced-motion behavior. There is no root package/test runner. Run each subproject's own checks when working in it.

The local reference check reads static HTML pages across the site. It uses exact Git filenames to catch broken links on case-sensitive hosts, checks IDs and anchors, and skips source templates and application-specific hash queries. Review new untracked files before publishing. The check includes them so it also works during development.

`robots.txt` limits crawling under `/dev/` to explicitly listed projects. The sitemap uses the public sharing links for the games and spending register. The root `sw.js` and `service-worker.js` retire older workers. Keep both paths available to returning visitors. The separate `dev/service-worker.js` caches only the project catalogue.

## Independent projects

The [project catalogue](dev/index.html) groups games, tools, projects and demos. Append
`?lang=bg&category=tools` to share a filtered view. The other category values are
`games`, `projects` and `demos`. The search runs locally in both languages and keeps
typed text out of the URL. Without JavaScript all links remain visible.

Selected maintenance guides follow.

| Project | Purpose / setup reference |
| --- | --- |
| `dev/Tech Tools/`, `dev/converter/`, `dev/shorturl/` | Browser utilities, converters, and short-link UI; short-link infrastructure has a [separate guide](backend/shorturl/README.md) |
| `dev/Archive/` | Searchable links sourced from `Links.txt`; [guide](dev/Archive/README.md) |
| `dev/Trading/` | Static Asset Intel dashboard with Python-generated data; [guide](dev/Trading/README.md) |
| `dev/bg/` | Eight sourced national indicators with interactive charts, CSV data and source notes; React/TypeScript/Vite with local snapshots; [guide](dev/bg/README.md) |
| `dev/Cylinder/` | React/TypeScript tank-volume calculator; [guide](dev/Cylinder/README.md) |
| `dev/Candycrush/` | Sugarbox: The Hollow Orchard, an ASCII idle RPG; [guide](dev/Candycrush/README.md) |
| `dev/password_game/` | Bilingual 37-rule logic puzzle with a tested winning path; [guide](dev/password_game/README.md) |
| `dev/Russian-roulette/` | React/Three.js bluffing game; static solo demo plus Node/Socket.IO multiplayer; [guide](dev/Russian-roulette/README.md) |
| `dev/Mist_of_Atlas/game/FogMap/` | Mist of Atlas: World of Fog, a Flutter exploration app with its own AWS stack; [guide](dev/Mist_of_Atlas/game/FogMap/README.md) |
| `dev/aipost247/` | Python Facebook posting application; [guide](dev/aipost247/README.md) |
| `dev/cena/` | Spesti grocery-price comparison; [guide](dev/cena/README.md) |
| Other `dev/` folders | Additional games, experiments, personal pages and diagnostics tools |

The trading workflow is scheduled for 22:20 UTC daily, also supports manual runs and scoped pushes to `main`, validates output, and commits changed `dev/Trading/data/analysis.json`. Other projects are not covered by that workflow.

Portal QA (2026-09-09): account persistence and concurrent-write tests pass, with
mobile shortcuts and unsaved-entry warnings. Live S3 versioning is enabled and
budget records are outside the inbox expiration policy. Real-user Cognito/S3
round-trip verification is still a release check; see the portal guide.


The portal also includes private **TimeTo** countdowns and recurring schedules,
with add/edit/delete per account. Notifications use the top-right bell. Budget
categories can be deleted without deleting their transaction history; affected
entries move to Other. The former public TimeTo tool and its dev-index link were
removed after its owner data was migrated and verified in private account storage.

The September 10 portal upgrade adds a zoomable Bulgaria explorer with 250
reviewed places covering 252 programme listings, including duplicate references.
Leaflet, regional geography and the catalogue are self-hosted. Zooming can load
free ESA satellite landscape tiles. Place cards add licensed photos, nearby
straight-line distances, official guides and Google Maps links. Location is opt-in
and stays in memory. Search, region/type/visit filters and dated check-ins work alongside
preserved city history. Time of your life accepts a title and inclusive date range,
with saved day/month/year views and bounded calendar grids. Older age snapshots
remain visible until the user supplies exact dates.

TimeTo now shows domain registration timelines as well as recurring-payment bars.
Terms are editable; expired domains stay overdue. Trackers load on first use and
keep private reads in account-scoped memory for 60 seconds. Writes always recheck
S3 and its ETag. The private domain-term migration was applied with a fresh ETag
and verified by reading it back after checking the published frontend supports it.
IDs and expiry dates are unchanged. The new map assets have not been deployed;
browser QA uses isolated records. See the [portal guide](portal/README.md) for validation,
data sources, caching and migration instructions.


The Bulgaria explorer also includes Nearby recommendations and a private photo
travel journal. New check-ins require a camera/library photo; earlier visits can
receive one without losing their dates. Photos are resized on the device and saved
inside the account's existing private S3 space before the check-in is committed.
My visits, mobile detail sheets and paged search shorten the phone workflow.
Google photos open in Google Maps; an embedded Google photo service is not configured.
See the [portal guide](portal/README.md) for storage, retry and validation details.


The explorer's photo-led refresh adds illustrated discovery cards on the map,
photo cards in Places, quick category filters and a With photos view. Mobile search
and view switching remain available while scrolling. Photo credits and missing-image
fallbacks are explicit; all 250 catalogue places remain available. Private visit
photos and account storage retain the existing save/retry behaviour.

### Homepage particle tour

Native scroll moves the camera through a particle landscape, interface outlines,
automation lanes and a conversation globe. The WebGL renderer in `studio-field.js`
also supplies the 144-frame landscape and portrait versions in `assets/field/`.
Browsers without WebGL load nearby sheets as visitors scroll. Reduced motion
presents the service chapters as normal document sections. Optional ambient sound
starts on request and stops when the tour leaves the viewport.

Run `node scripts/check-scroll-studio.mjs` and regenerate shared shells with
`node scripts/sync-route-pages.mjs` after changing homepage markup.
