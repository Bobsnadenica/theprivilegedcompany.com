# Project memory

Last updated: **2026-12-28**. Initial review baseline: `77228f02`; earlier public-site release review baseline: `8afca85c`. This is a repository-backed handoff, not a guarantee of current production state. Read [README.md](README.md) for setup and the project map.

## Aurelia scratch cards (2026-12-28, paused after first release)

[Play the demo](https://www.theprivilegedcompany.com/dev/aurelia/) ·
[Rules and draw probabilities](dev/aurelia/README.md) · Baseline `43b3746a`

The owner likes the first version and paused work to switch projects. Resume
only when requested. The next pass has two priorities.

1. **Add much more animation.** Suggested moments include dealing the ticket,
   scratching away foil, revealing symbols and highlighting a match. Keep the
   controls responsive and respect reduced motion.
2. **Improve the PC layout.** The current portrait ticket leaves wide margins.
   Explore using the extra space for the prize table and recent results while
   keeping the ticket prominent. Preserve touch play and both languages.

Keep the demo on play credits only. The 16 designs share the documented
95% theoretical return and 12% chance of net profit. The client controls the
draw and balance. Any real-money or crypto work is a separate future project.

Before releasing changes, run `node --test dev/scripts/test-aurelia.mjs dev/scripts/test-hub.mjs`.
Check desktop and phone layouts in English and Bulgarian, including scratch,
tap, keyboard, reveal all, reload and single settlement.

## Nest & Quest price-refresh draft (2026-10-03, local only)

- Unreleased source adds explicit share/coin quantities, a crypto asset chooser,
  per-form Get price, and batch Update prices. `src/market-prices.js` validates
  identities, decimal prices, timestamps, currency conversions, response bounds,
  and cancellation. `src/wealth-model.js` applies exact snapshot-matched marks;
  price refresh never changes cash, budget records, goal funds, or trades.
- Optional `market` and `quote` metadata remain within schema 4. Manual overrides
  clear stale quote provenance; unknown imported CoinLore IDs remain selectable.
  Sign-out cancels updates before changing the save owner. Account/currency/form
  guards discard late responses; provider requests omit private portfolio values.
- `src/price-access.js` defaults to crypto off and no stock gateway. Source access
  and public deployment remain unresolved. CoinLore's API docs invite free
  business use but its general terms restrict distribution; checked stock feeds
  require suitable display/valuation rights. See
  [the provider readiness handoff](dev/nest-quest/docs/price-provider-readiness.md)
  for dated primary evidence, the client/gateway contract, and two unsent inquiries.
  No paid service, provider account, infrastructure, or outreach was created.
- Local review URL: `http://localhost:5173/dev/nest-quest/play.html?demo=1&prices=sample&lang=en#wealth`.
  All quotes and FX are explicitly fictional, with zero market requests. Its
  `nestquest:price-demo:v1` session key is separate from ordinary demos and guests.
- Verification passed: 115 automated tests; Vite build into ignored `dist/` only;
  27 interactive checks including delayed requests, manual overrides, unknown
  imported identities, partial failures and unchanged cash; 18 EN/BG layouts at
  320/390/1440px plus the narrow-picker rechecks. Evidence is under ignored
  `output/playwright/nq7-*`. No current provider, authenticated price refresh,
  generated public-file synchronization, commit, push, or Pages release occurred.

The October 1 section below describes the existing manual-price release.

## Nest & Quest budgeting RPG (2026-10-01)

- `dev/nest-quest/` is a standalone EN/BG landing page and budgeting RPG, linked
  under Games & Fun. Its Vite source is in `src/`; root HTML, hashed assets, and
  `art/` are generated and committed for Pages. `dist/` and dependencies are ignored.
- Original Ember character stages and the Willowmere map use the built-in
  imagegen tool. Original PNGs and exact prompts are in `art-source/`; the packaging
  script preserves character alpha. No new paid tool or infrastructure was added.
- The current experience has two views on one route. Monthly budget opens first
  with monthly income, spending, and category graphs. Savings & net worth has a
  manual wealth summary, a primary interactive 3D village,
  a large interactive Ember, and a compact cash-goal display. The sidebar sits
  beside the village on desktop; mobile stacks the fund, village, and companion.
  The illustrated Willowmere journey starts closed below the individual goal cards.
  Income/expense actions
  open a native desktop dialog or mobile bottom sheet. Expense entry uses an
  amount and visual category tiles; date/note are optional details and
  default to today regardless of the history month filter. A fixed mobile dock
  keeps actions reachable; editable history remains collapsed until opened.
  The budget's category graph shows sorted amounts and percentages. Eleven
  built-in categories can be extended with up to 30 custom names, icons, and colors.
  Used custom categories can be renamed but not removed while entries reference
  them. Goal suggestions are car 30,000, wedding 50,000, home 100,000,
  safety fund 10,000, and trip 2,000;
  names and targets are editable, with a custom option and up to 12 goals together.
  One fund allocates positive money by each target's proportion of the combined
  target, using exact integer rounding. Allocations never duplicate money or
  exceed targets; extra funds remain a surplus. Money uses integer minor units
  and one fixed currency per adventure.
- Goal cash equals opening money plus income minus expenses and investment
  purchases, plus investment sales, across months and every expense category.
  The month selector filters summaries and
  history, not goal progress. Cash changes prompt Ember reactions,
  change the illustrated map and path, and move the route marker
  forward or back. Large Ember stays beside the village. Checkpoints are 0%, 10%, 25%, 50%,
  75%, and 100% of the combined target; forms change at 25% and 75% and reverse
  below those boundaries.
  Current play has no care, XP, shop, or manual chapter-claim gates.
- `src/wealth-model.js` holds manual investment/debt arithmetic; `wealth.js`
  and `wealth.css` render the overview, holding cards, native forms, optional debt
  section, and paged transfer history. Net worth is cash plus marked holdings
  minus declared debts. Stocks/crypto have quantities and current unit prices
  with up to eight decimals; exact integer arithmetic rounds each marked position
  once to cents, then sums the displayed values. No quote API or currency
  conversion exists. Declared existing holdings and price changes do not create
  income or change cash. Actual buys/sells link cash settlements to quantities
  and remain excluded from monthly income, expense totals, and category graphs.
  Goals use cash; net-worth changes grow or reverse the village. Debt declarations do not record
  payments. Trades support dated edits/removal and reject uncovered later sales;
  holdings referenced by trade history cannot be removed. Limits are 100 holdings,
  100 debts, and 10,000 trades. The transfer list starts with twelve records and
  pages on demand. Cash and adding holdings are reachable from the top summary.
- Save schema version 4 adds `holdings`, `investmentTrades`, and `liabilities`
  to `goals`, shared `opening`, and `customCategories`.
  Version 1 records and metadata migrate losslessly with no selected goals.
  Version 2's single goal becomes one list item, moving its opening amount into
  the shared fund once. Version 3 gains empty wealth collections while preserving
  existing records and goals. Migration retains the save revision and never writes the
  cloud merely on read. Earlier savings transfers remain editable in history
  but do not add to or reduce the goal fund. Legacy plans, choices, care, and
  rewards remain stored for compatibility only. JSON
  backups and monthly CSV remain available.
- Guest saves use localStorage; the fictional demo uses a separate session key.
  Optional saves reuse existing Cognito SRP/first-password login and IAM-scoped S3
  at `.nestquest/save-v1.json` under the authenticated owner’s personal prefix.
  Portal Files hides this application file; portal Budget stays separate.
- Cloud connection explicitly chooses a device or account copy. Conditional
  ETags prevent silent cross-device overwrites, preserve pending device changes,
  and recognize a lost successful response. Account caches are scoped session
  copies; logout clears them and returns to guest play. Corrupt saves and changed
  local tabs also fail closed. Cloud removal deletes the current version; bucket
  history remains, as explained on the game’s privacy page.
- Prior version validation: 23 game tests, 53 portal tests, public-site regression
  checks, and 40 EN/BG browser layout cases. Fictional test data verified real Cognito/S3
  sign-in, first-password setup, save/reload, account-switch/logout isolation, a
  real two-device conflict, and current cloud deletion. Backup restore, edits,
  deletion, local-tab conflicts, blocked storage, invalid saves, and reduced
  motion were also checked. Temporary test accounts/identities/object versions
  are removed after live release verification; never retain their credentials.
- The earlier single-goal revision passed 37 local core checks and 69 local play-through
  assertions covering exact amounts, category tiles and sheets, draft preservation,
  reversible forms/completion, dated edits/deletion, backups, migration, and
  reduced motion. Sixty EN/BG layout cases passed down to 320 pixels, including
  short viewports, entry sheets, expanded history, and maximum goal values.
  Those results do not certify the current version 4 upgrade.
- The procedural Three.js village in `src/village.js`, lazy `src/village-scene.js`,
  and `src/village-model.js` has twelve net-worth level
  thresholds: 0, 100, 400, 900, 1,600, 2,500, 3,600, 4,900, 6,400, 8,100, 10,000,
  and 12,100 currency units. Each level adds a building/resident; falling below
  its threshold reverses additions. The scene has horizontal rotation, building
  inspection with camera focus and a reward card, zoom/reset controls, a collapsed
  keyboard-accessible blueprint journal, and a visible next reward. Day/dusk
  lighting, windows, and fireflies are cosmetic and do not change the save.
  The mount returns cleanup with an `update` method: financial and language
  renders retain the canvas, geometry, camera, and current cosmetic time.
  Three.js loads near
  the viewport; geometry is procedural, reduced motion stops continuous animation,
  and unavailable WebGL leaves an illustrated fallback. No separate village save
  state exists. Current version 4 validation passed 84 automated checks, 116 EN/BG
  layouts, 150 contrast checks, 150 scene assertions, 136 wealth-flow browser
  assertions, and 10 real Cognito/S3 account assertions. Newer remote revisions invalidate cached modal
  drafts before adoption; newly entered expenses during reconnect still sync.
  Account changes dispose of the previous owner's scene. Six rendered-HTML checks
  within the automated suite pass for the primary village, unique fund and
  companion, closed journey, exact balances, escaped names, and keyboard controls.
  `src/polish.css` refines the cream/moss/gold financial surfaces, goal cards,
  native dialogs, focus states, and touch controls. Design review covered desktop
  day/dusk, EN/BG phones down to 320 pixels, and financial dialogs. Production verification remains a
  separate gate before release claims.
- Release verification must still follow each publication: wait for Pages,
  compare changed deployable bytes, inspect live UI, and test account operations
  on the production origin. See the game README for commands and source research.

## Purpose and working agreement

The user asked to review the website project, get to know it, and keep `memory.md` and a README of what is known. The existing `README.md` is retained as the canonical readme instead of creating a second file differing only by case.

Keep these two files current when subsequent work changes architecture, setup, deployment, or important behavior. Update facts in place, date new findings, and distinguish verified implementation from assumptions and proposed work. Do not store credentials, tokens, Terraform state, customer briefs, or personal file contents here. This request establishes documentation, not a scheduled maintenance job.

## Durable context

- The owner appointed Soroya as Head of HR & Operations, the company's public face and first point of contact on 2026-09-27. She is an adult AI-created persona. The owner subsequently limited her main-site mention to Contacts and requested concise disclosure without repeated feature cards or generation wording; standalone project/legal URLs and image provenance remain. Human team members reply to enquiries and make commitments and decisions. Keep the existing prepared-email contact flow. The role adds no autonomous hiring authority or applicant-data collection. Company and Soroya chat collaboration is authorized; her credentials/runtime remain separate. Main-site EN/BG links lead to the corresponding `dev/soroya/` introduction. Use `AGENTS.md` as durable implementation guidance.
- The public brand is ThePrivilegedCompany / TPC. “Build Anything” and “From idea to shipped.” are current homepage messages. Services target both businesses and individuals; the main conversion is a project brief.
- This is a multi-project repository. The main site is framework-free, but that does not describe the portal or all of `dev/`. There is no root `package.json` or unified test/build command.
- Root `index.html` is the source shell and embeds the home view. There is no `views/home.html`. Ten public routes fetch fragments; `views/not-found.html` handles unknown routes.
- `script.js` currently centralizes routing, UI, translations, email-draft preparation, diagnostics, and animated canvas behavior. It imports `translations.js` as an ES module.
- `<base href="/">` makes fragment and asset URLs resolve from the domain root. Hosting under a different base path needs coordinated changes.
- Route directory HTML files are generated copies of the shell with distinct head metadata. Regenerate with `node scripts/sync-route-pages.mjs`; do not hand-maintain them.
- English and Bulgarian use normalized English source text as translation keys. `tpc-language` and `tpc-theme` persist choices. Dark is black/orange; light is amber/burnt orange; fonts are Fraunces and Manrope.
- `dev/Tech Tools/` is the actual tool-suite location. The service “Learn Any Tech Topic” currently opens that suite; most service cards lead to contact with service context.
- The diagnostics UI includes a copyable shell probe embedded in `index.html`. It was read as source, not executed during this review.
- Root service workers are retirement scripts. Independent apps under `dev/` have their own PWA/runtime behavior.

## Data and infrastructure boundaries

- Public contact: the owner chose a free prepared-email flow on 2026-09-27. The form validates input and opens a draft to `contactus@theprivilegedcompany.com`; the visitor presses Send in their mail app. No public form uploads or automatic notifications remain. Input stays on the page; a full copyable draft handles long messages and blocked clipboard access. A draft opening is never evidence of delivery.
- Portal: Cognito SRP login / new-password challenge → Identity Pool credentials → S3 personal files. Tokens are persisted by the Cognito client in localStorage. Files are scoped to `users/<email>/` using an email principal tag, not identity-ID prefixes.
- Admin inbox access is gated by `var.admin_email` in IAM. The existence of a Cognito `admin` group alone is not the inbox permission check. “Mark done” copies a brief to `inbox/done/` and deletes its original.
- `backend/portal-config.tf` generates `portal/config.js`. Public contact no longer depends on these AWS settings. Legacy inbox storage and guest IAM permissions remain unchanged pending a separate dependency review.
- `backend/s3.tf` enables private access controls, AES256 encryption, versioning and an inbox expiration rule after 90 days. It also sets `force_destroy = true`; destroying/replacing this bucket can delete stored files and versions.
- The configured CORS localhost origin is `http://localhost:5173`. Using another origin needs matching configuration for actual S3 requests.
- `backend/shorturl/` is a separate stack: API Gateway, Node 22 Lambda and DynamoDB, with a custom `go` subdomain. Creation/stats use an `x-create-key`; its value does not belong in documentation. DNS setup is described as manual in its README.
- Terraform state is described as local in the backend guide. No state, private tfvars, cloud account, DNS settings or live resources were inspected.

## Review findings and follow-up work

These are source-level follow-ups. Backend findings remain open unless noted below.

1. **Admin inbox listing can omit objects after the first S3 page.** Personal `listFiles()` now paginates; `listInbox()` still needs continuation-token support.
2. **Resolved: rapid route navigation displayed stale content.** The router now guards stale responses and errors with a navigation sequence. The regression script exercises delayed responses and fast navigation.
3. **Resolved: route matching accepted arbitrary leading paths.** Complete normalized paths are now matched; nested aliases and prototype names resolve to the not-found page. Regression checks cover these cases.
4. **Subproject documentation has drifted.** `portal/README.md` was corrected during the budget feature; implementation uses `users/<email>/`. `backend/README.md` omits the guest contact-inbox flow and suggests bucket contents may block destruction, whereas `force_destroy = true` is configured. These nested guides were left unchanged in this task; the root README now describes the code accurately.
5. **Routing metadata has multiple sources.** Route definitions and descriptions are duplicated in `script.js` and `scripts/sync-route-pages.mjs`; the services-description mismatch was corrected in the September polish, but duplication remains. Shell synchronization alone cannot catch future semantic drift. Consider sharing route metadata.
6. **Inbox retention needs clarification if a strict deletion deadline is intended.** The bucket is versioned and the inbox lifecycle rule has current-object expiration but no noncurrent-version expiration. Archiving/deleting and the 90-day rule should not be described as guaranteed removal of all historical content.

## Conventions and practical cautions

- Root `run.sh` runs `git add .`, commit, and push. Never use it as a preview command.
- Public-site edits generally affect the root shell, CSS, JS, translation pack and/or a view fragment. Preserve generated-shell synchronization after shell edits.
- Portal edits belong in `portal/src/`; `npm run build` deletes/recreates portal assets and emits into `portal/`. Commit intended generated artifacts with source changes.
- Subprojects have independent scripts; for example `dev/bg`'s test command builds and synchronizes deploy output. Read the relevant package scripts before assuming tests are read-only.
- The GitHub Pages API confirmed `main` branch/root publishing on 2026-09-20. `_headers` and `_redirects` are not active there; the observed live response still lacks the intended security headers.
- The homepage has inline scripts and a meta CSP; the portal's header configuration is separate. Check actual delivered headers before claiming production enforcement.
- Public marketing claims and subproject README feature/data counts were not independently validated. No measured performance or accessibility score is established by this review.

## Validation record

Completed on 2026-09-06:

- Read the root shell, router and supporting UI/contact logic, theme/translation implementation, route generator, deployment files, portal source and relevant Terraform.
- Mapped major `dev/` projects through their readmes and package files; this was orientation, not an exhaustive code review of those applications.
- Node syntax checks passed for `script.js`, `translations.js`, `scripts/sync-route-pages.mjs`, all three portal JS source modules (`main`, `cognito`, `storage`), and the short-link Lambda.
- Ran the route generator against a temporary copy of the shell and compared all ten outputs byte-for-byte with the committed route pages: no drift. All ten declared view fragments exist.
- Working tree was clean before the documentation edits.

The initial review did not include browser QA or application changes. The subsequent public-site polish and its validation are recorded below. Neither pass deployed, committed, or pushed changes.


## Public-site polish — 2026-09-08

User preference: preserve the existing page structure and service organization. Polish the current identity instead of redesigning the site: retain both themes, Fraunces/Manrope, canvas background, custom cursor, effects, diagnostics location, showcases, and all services. Keep portal/backend and independent tools outside this scope.

Implemented:

- Replaced inflated marketing descriptions with concrete English/Bulgarian copy. Kept “Build Anything,” “From idea to shipped.”, all 20 service heading identifiers, existing links, prices, and commercial terms.
- Updated Privacy and FAQ contact handling to describe private S3 inbox storage and the email-client fallback. No submission/backend behavior changed.
- Synchronized route descriptions between router and generator and completed Bulgarian translations for all 11 route titles/descriptions. The Terms body retains its existing `data-i18n-ignore` and remains English-only.
- Added shared radius, border and control-height tokens; refined type sizes, paragraph rhythm, surfaces, contrast and mobile controls. The contact heading has its own scale to fit Bulgarian in the desktop column.
- Added keyboard activation and selected/focus states for architecture cards. The text-scramble effect now respects reduced motion; normal motion and the custom cursor remain available.
- Regenerated all ten route shells. Shared asset version: `20260907a`.

Business facts still needing owner input (not invented or changed): the governing country/courts and liability-review placeholders in `views/terms.html`; the accuracy of existing Privacy assurances about isolated AI environments/private models; and the operating policy for deletion of historical inbox versions. The wording of existing legal commitments was preserved except for the requested factual contact-delivery correction.

Validation:

- Original and revised homepage/services/contact screenshots at 1440, 820 and 390 pixels, both themes; revised screenshots also cover Bulgarian. Files are local, ignored artifacts under `output/playwright/`.
- Initial route matrix: 11 routes × 3 viewports × 2 themes × 2 languages (132 page loads), with no JavaScript runtime errors. It identified the Bulgarian desktop contact-heading overflow, which was corrected. Follow-up checks covered all 12 contact viewport/theme/language combinations and five Bulgarian pages at 320 pixels (`qa-final.txt`). The 320-pixel audience-tab label needed a further spacing adjustment; `qa-small-mobile-recheck.txt` confirms both tabs fit with no document overflow.
- 34 browser interaction checks passed (`qa-interactions.txt`): all service destinations, audience tabs, Bulgarian contact context, language round trips, required-field/email validation, disabled styling, Back/Forward, theme persistence, four keyboard-operated architecture layers, skip link, diagnostics open/close, not-found/noindex behavior, normal/reduced motion and canvas/cursor preservation.
- No contact brief or other write request occurred during browser interaction checks. Non-GET/HEAD requests were blocked. Live AWS delivery and authenticated portal workflows were not tested.
- Route metadata parity and Bulgarian metadata coverage checks passed. Temporary generation confirmed all ten route shells match the shell source. JavaScript syntax and diff whitespace checks passed.
- The browser reports the pre-existing ignored `frame-ancestors` meta-CSP directive; response headers and live hosting configuration were outside this task. No performance score or comprehensive accessibility conformance claim is made.


## Client portal budget — 2026-09-09

User expanded scope to the client portal: keep uploads and add a phone-friendly
personal income/expense tracker. Budget is now the first authenticated tab;
Files and the admin inbox remain available. Default/custom categories, dated
entries, notes, monthly/all-time totals, separate income/expense category pies,
edit/delete and CSV export are implemented. EUR defaults; USD/GBP/BGN are separate
ledgers views, never implicitly converted or added together.

Storage: one version-1 JSON ledger at `users/<email>/.budget/ledger-v1.json`.
Existing Cognito email principal tags and S3 IAM/CORS cover it; no infrastructure
changes. Money uses integer cents. Each mutation reads fresh data and writes
conditionally with ETag. Independent additions retry conflicts; stale same-entry
edits/deletes fail visibly. Stable mutation revisions allow safe unchanged retries.
Invalid/missing-permission reads are never treated as empty budgets. Sign-out
clears the UI; repository adapters capture the initiating account. Refresh on tab
selection/page visibility pulls changes from other devices. Failed writes retain
input only while the page remains open; no offline/local financial persistence.

Personal file listing now paginates and hides the internal `.budget/` prefix.
Credential refresh obtains a fresh Cognito token and verifies the account.
The Vite development configuration fixes global compatibility for Cognito and
uses a relative public config URL. Production assets must be rebuilt with source.

Validation: 13 Node tests passed for exact amounts, dates, currency separation,
categories, ledger validation, conflicting writes, idempotency, read errors,
S3 headers and CSV escaping. Browser fixture results are kept under ignored
`output/playwright/`; real Cognito/S3 persistence and live deployment are not
certified by local tests. No real financial records or production briefs were used.

Browser checks passed with isolated fixtures: add income/expenses/custom Bulgarian
category, edit, month/currency/all-time filters, failed-save input retention,
Files navigation and sign-out clearing. Reviewed screenshots at 1440, 820, 390 and
320 pixels; no document overflow. CSV download and confirmed deletion were also
exercised. Build and diff whitespace checks passed. Screenshots contain test data.

### Budget deletion and colors follow-up

Made per-entry deletion prominent and available directly in the edit form, with
confirmation and existing conflict-safe persistence. Chart colors are allocated
uniquely from the whole ledger's category names rather than a colliding eight-color
hash. Month/currency filters retain colors; changes to the category set can reassign
them. Added a regression test for colliding names and more than eight categories.

### Final portal QA and visual pass — 2026-09-09

Refined filter alignment, brass/green/copper summary surfaces, readable chart
legends and transaction metadata. Added form/entries shortcuts, explicit reduced
motion for edit scrolling, and keyboard focus after deletion. Added unsaved draft
warnings for sign-out and beforeunload; OS termination can still discard drafts.
Saved records remain account-scoped S3 JSON, with conditional write protection.
Live read-only AWS checks confirmed bucket versioning Enabled and lifecycle
expiration limited to inbox/; budget records have no configured expiration.
No production financial records were read or changed. A 15th test verifies saved
income/expenses reload through a fresh repository and a second account is empty.
Final checks: 15 Node tests and production build passed; browser fixtures verified
reload, sign-out/sign-in persistence, isolation between two accounts, canceled
unsaved-sign-out warning, deletion focus, reduced motion and shortcuts. Reviewed
320/390/820/1440 layouts, including a fix for clipped native month text on phones.
Live CORS exposes ETag and allows conditional writes from both production origins.
No real Cognito-user save/read, deployment or push performed in this pass.


## Private TimeTo migration and category deletion — 2026-09-09

User explicitly requested migrating the former public TimeTo data to their existing
account and removing the public folder/launcher. Verified the target Cognito account
exists; created its `.timeto/ledger-v1.json` with If-None-Match, then read back and
compared all 23 items and exact original source text. This was an authorized live
private-data migration; no personal values or owner address are retained here.
The source text is private migration metadata preserved across subsequent edits.
Deleted `dev/timeto/` and its tile in `dev/index.html` after readback succeeded.
Publication still controls removal from the live site; historical Git data remains.

TimeTo supports one-time, monthly, yearly and never-expiring entries, grouping,
optional money, notes, search, edit/delete, unsaved warnings and private account
storage. Calendar recurrence clamps month ends and leap dates. Other accounts start
empty. Recurring payment labels are informational and do not debit the budget.
The admin notification tab became a top-right accessible bell with unread indicator.

Shared repository accepts a validator for TimeTo and preserves extra ledger fields.
Budget removedCategories are persisted; deletion reassigns only the chosen type's
entries to Other without changing amounts, invalidates stale revisions and rejects
new writes using deleted categories. Other remains available. Internal `.budget/`
and `.timeto/` keys are hidden from file listings. No backend permissions changed.

Validation for this migration: 18 Node tests passed and the production build was
regenerated. Isolated browser fixtures passed category reassignment with unchanged
totals, TimeTo create/edit/delete/search/reload, bell and Files navigation, and
empty data after switching to another account. Reviewed screenshots at 1440, 820,
390 and 320 pixels with no horizontal overflow. Personal migration seed data was
checked absent from source/build; the old folder/link are absent. Live migration
was verified with administrative S3 readback; browser auth/IAM was fixture-tested,
not a real-user Cognito sign-in. Repository changes remain uncommitted/unpublished.

### TimeTo clarity pass — 2026-09-09

Replaced the always-visible form-first layout with next-up overview, due-soon and
overdue counts, urgency-grouped list, human-readable dates and relative badges.
Added All/Next 30 days/Overdue/Recurring filtering; overview uses the full account
regardless of filters. Form is collapsed initially and opens for editing. Existing
storage and migration records unchanged. All 18 tests/build/whitespace checks pass.
Browser fixtures validated next-up ordering, filters, search, create and edit/cancel;
reviewed screenshots at 320, 390, 820 and 1440px with no overflow. No production
records modified and these visual changes were not published in this pass.

## Personal map, life grid and mobile navigation — 2026-09-10

Added Bulgaria scratch map with 12 fixed starter cities, manual check-ins and undo.
Natural Earth public-domain outline is bundled locally; no map/network dependency
or GPS access. Reveals are illustrative patches, with full reveal after all 12.
Private `.bulgaria/ledger-v1.json` uses the existing validated conditional repository.

Added Time of your life: per-account names/nicknames, entered age/date and adjustable
planning age (default 80). One square/year, elapsed versus years to chosen horizon;
explicitly a reflection tool, not a lifespan prediction. Age snapshots are manually
updated. `.life/ledger-v1.json` is private and both new ledgers are hidden from Files.

Budget/TimeTo/Bulgaria/Life are labeled icon buttons beside the notification bell;
Files is the sole text tab. Mobile header puts 44+ px tools on their own row.
TimeTo now groups by saved group with nearest-date ordering and recurring payment
bars showing calendar days remaining. Bars do not track actual payment completion.

Validation: 23 Node tests pass including persistent check-ins, simultaneous visits,
undo, life boundaries/CRUD, and calendar payment progress. Browser fixtures exercised
check-in, map reload/undo, people create/edit/delete/reload, two-account isolation,
grouped payment bars and icon navigation. Screenshots at 1440/820/390/320 across all
four tools showed no horizontal overflow. No real account records were changed in
this pass; source and deployable portal artifacts are local and not pushed.


## Portal explorer and calendar upgrade — 2026-09-10

This supersedes the earlier Budget-default, 12-city map and age-only creation notes.
Files now opens on login and session restoration. Header icons open the other
personal tools; trackers are initialized lazily on first use. The public site and
independent applications remain separate from this portal change.

- TimeTo supports editable domain terms and remaining-time bars alongside recurring
  payments. Start is expiry minus 1–10 calendar years, with leap-date clamping.
  Existing domain-named groups are recognized without rewriting account data.
  Fixed expiries remain overdue until edited. Grouping and nearest-due order remain.
- Bulgaria uses bundled Leaflet/MarkerCluster with self-hosted Natural Earth
  regional geography, rivers and cities. A reviewed 250-place catalogue covers all
  252 BTS programme listings; duplicate physical places retain aliases and source
  references. It includes English/Bulgarian names, numbers, region/category,
  descriptions and coordinate provenance. Search/filter/list selection, clusters,
  visit dates and undo work on desktop and phone. The old city IDs remain private
  history and do not count as visited landmarks. Data notes are in
  `portal/src/data/README.md`; keep IDs stable when updating the snapshot.
- Time of your life accepts title/start/end dates and persists Days/Months/Years per
  record. End dates are inclusive; elapsed totals count completed calendar days.
  Day grids page by year, months by ten years and years by a century, keeping at
  most 366 cells in the DOM. Existing age records remain visible. Conversion uses
  supplied dates only and preserves the original values in `legacyAge`.
- All ledgers keep the existing private storage paths. New domain/date/landmark
  records use schema version 2, while validators still read legacy version 1.
  Unchanged IDs, metadata and legacy records are retained; edited records get new
  revisions. Older clients reject schema 2 instead of silently dropping fields.
- Repository display reads have a 60-second account-scoped memory cache. Explicit
  refresh bypasses it. Every mutation still reads S3 and checks ETag/revision before
  writing. Successful writes invalidate pending older display reads. Logout clears
  private caches. CacheStorage contains only the two public map data assets, with
  hashed URLs and browser-cache fallback. No network polling or new service.

The private domain-term migration was prepared from a read-only 23-record account
snapshot and checked without uploading it. All IDs, dates and metadata were
preserved; seven domain records receive explicit terms, including the requested
private exception. The reusable preparation tool is
`portal/scripts/prepare-domain-terms.mjs`; private inputs/outputs are deliberately
outside the repository. Publish the upgraded frontend before applying that ledger.
The conditional upload must use the captured ETag; if it changed, re-fetch and
prepare again. No owner identifiers, storage object identifiers, personal domain
exceptions or credentials belong in public source/docs.

Validation: 40 portal tests passed, covering models, persistence, migration and
public data. Isolated browser fixtures passed Files defaults/restoration, lazy
loads, repeat-open request counts, explicit refresh, term edits, failed-save retry,
stale-edit rejection, Bulgarian search, region/type/visited filters, clustered
markers, check-in/undo and legacy city preservation. Date view persistence, keyboard
focus, legacy conversion, long-grid pagination, category deletion and switching
between two accounts also passed. No JavaScript page errors or AWS requests occurred.
Catalogue and geography each fetched once across logout and reload; only public
CacheStorage namespaces were present. Screenshots at 320, 390, 820 and 1440 pixels
were checked with Bulgarian labels and reduced motion. Browser artifacts are ignored
under `output/playwright/`. Real Cognito-user writes remain a post-release check;
no production test records or deployment were performed.


## Bulgaria satellite and nearby upgrade — 2026-09-10

- Added Auto/Map/Satellite controls. Auto switches at zoom 9; public ESA WorldCover
  2021 true-colour tiles provide 10 m landscape imagery through Terrascope. Attribution,
  resolution/year labels, timeout/error fallback, scale and detailed Google satellite
  links are included. No paid provider key, bulk tile downloads or runtime scraping.
- Near me is an explicit one-shot browser location request. Straight-line distances,
  nearest sorting and accuracy are shown. Coordinates are only in memory; clear and
  logout discard them, and late callbacks cannot repopulate a signed-out account.
- Place details have descriptions, regional context, visit guidance, directions,
  official sources, and Google photos/reviews links. A third versioned public asset
  contains 69 matched Wikidata records, 62 short descriptions and 38 Commons photos with author/license links.
  Selected-place photos are remote; unavailable photos do not block check-ins.
- Phones use a native modal detail sheet; desktop keeps an inline sidebar. Close,
  Escape, map focus, filtering and visit-date retention work together. Fixed a
  MarkerCluster defect caused by fractional minimum zoom: root-level pins now remain
  visible when zooming. Keep the map's minimum zoom an integer.
- The previously prepared private domain-term migration is now applied. Verified
  schema-2 support in the published portal, fetched the current ledger, prepared
  terms again, saved conditionally with its fresh ETag and compared a read-back.
  All 23 record IDs and expiry dates were preserved. Backups/receipts remain private
  outside Git. No production test check-ins or new frontend deployment.
- 44 Node tests cover existing storage/calendar behaviour plus distance, sorting,
  Google URL construction and photo provenance. Browser fixtures cover 320/390/820/
  1440 layouts, nearby permission/error handling, satellite fallback, marker retention,
  check-in failure/retry/undo, legacy history and private request isolation.

Real-provider browser checks also passed: twelve satellite tiles returned HTTP 200,
a Commons photo rendered with attribution, and phone touch/rotation/Escape/logout
worked. Satellite loading stays explicit until the current tiles finish. The portal
production build and syntax/whitespace checks pass.


## Personal travel journal — 2026-09-10

- Added Map/Nearby/My visits modes, twelve-result paging, a compact mobile header
  and explorer scroll target, swipeable nearest-unvisited recommendations, and
  persistent close/photo actions in the phone detail sheet. Google photos are a
  prominent external Maps link; inline Google photos still require separate API
  configuration and billing. No Google content is scraped.
- New check-ins require a user photo, with camera/library controls. No authenticity,
  location or image-content verification. Older check-ins and city history remain;
  adding a photo to an older landmark preserves its date and unknown metadata.
- `visit-photo.js` decodes supported images up to 25 MB, emits a JPEG at most 1600
  pixels per edge, strips original EXIF by re-encoding, and produces a SHA-256 receipt.
  HEIC/HEIF depends on the browser decoder and has a clear failure message.
- `visit-photo-storage.js` captures the existing authenticated account client and
  prefix. Immutable private photo objects use conditional creation, with HEAD
  verification after an already-created retry. No public or signed URL is persisted.
  Authenticated no-store reads become temporary blob URLs, cleared on close/logout.
- `visit-save.js` uploads before committing the ledger, preserving the same photo
  and revision on failed or lost-response retries. Schema 3 protects photo references
  from older clients; schemas 1/2 remain readable. Undo commits first, then checks
  the latest ledger before photo deletion. Failed/uncertain saves never trigger
  speculative photo deletion. Unreferenced objects may remain private after cancellation.
- 52 Node tests pass. Isolated browser QA covers photo requirement, downscaling,
  upload failure, ledger failure/retry, saved-photo reload, account isolation,
  undo and cleanup, legacy conversion, Bulgarian search, pagination and 320/390/
  820/1440 layouts. Fixtures use synthetic photos; no production records or private
  photos were created. No IAM/backend infrastructure changes or deployment.


## Photo-led explorer refresh — 2026-09-10

- The visible navigation is Map / Places / My visits; `nearby` remains the internal
  view value. Explicit geolocation still supplies the three closest unvisited places.
  Without location, the Places view supplies a few illustrated suggestions.
- Public photos now appear in paged list cards, recommendation cards and a small map
  discovery strip. The strip follows active filters, not the current map viewport.
  Shared category chips and a With photos toggle filter both markers and the list.
- `explorer-photo.js` validates complete attribution and exact trusted HTTPS hosts,
  renders lazy media with a stable fallback, and keeps photo credits outside card buttons.
  The catalogue is unchanged; 37 sourced images remain after removing an ancient coin
  which did not depict its archaeological site's appearance.
- Sticky phone navigation/search, a floating map-to-list button, bigger headings,
  clearer selected states and category marker colours improve browsing. Geolocation
  denial/unavailability stays visible. Saved private photo handling is unchanged.
- A public-data-only mobile reference was created in Figma. Its final layout tidy-up
  is incomplete because the Starter-plan MCP call limit was reached. No private
  account or visit data was sent to Figma; the temporary capture page is outside source.
- 53 Node tests and the production build pass. Fixture browser QA covers the new media/filter states plus
  saved-photo retries, reload, account isolation, undo, legacy history, Bulgarian
  wrapping and phone/tablet/desktop layouts. No production test records or deployment.

## Public-site release review — 2026-09-20

- The user authorized final website fixes and a Git push. Started from clean `main`
  at `8ed56212`, then fast-forwarded to `aadebb7a` to preserve intervening automated
  Trading data commits. This pass changes only public-site code, checks, and handoffs.
- Retained the studio layout, prominent particles, immediate cursor, warm light
  theme, and native English/Bulgarian selector. All 20 service CTAs now use native
  links; 19 preserve service context on contact and one opens the existing tool suite.
  Showcase actions remain independent. No new dependency or asset was added.
- Added `aria-current` navigation, heading focus after SPA navigation, immediate
  initial home display, a local skip-link action that preserves contact drafts,
  and a visible recovery link for a prepared email draft after a failed submission.
- Asset version `20260920a`; all ten route shells regenerated. Node regression,
  syntax, CSP hash, and whitespace checks pass. Browser review covers 88 combinations
  of 11 routes, two languages, and four theme/viewport pairs. No horizontal overflow,
  duplicate visible H1s, or broken visible images were found. The six showcase URLs
  returned HTTP 200. Contact requests were mocked; no live brief was sent.
- Pages API confirmed legacy publication from `main` at `/`. Publication must be
  verified against the exact commit's Pages workflow and matching live asset bytes.
  This note records the pre-push validation snapshot, not a deployment receipt.
- Open: Terms jurisdiction/legal-review placeholders; server-enforced inbox abuse
  controls; HTTP security headers; real inbox delivery and native mail-app behavior.
  See `security_best_practices_report.md`. No AWS, DNS, or portal changes in this pass.

## Enquiry and social readiness — 2026-09-27

- Coordinated with the English Social Media and Bulgarian Facebook tasks. Official
  page IDs are 61594741023963 (English) and 61594916066192 (Bulgarian); the footer
  follows the selected language, and Organization sameAs includes both.
- Added three clear service entry points (websites, apps, automation) and two owned
  public examples (GrowPoint and Bulgaria in Data). Screenshot source/date notes
  are in assets/showcase/README.md. No client relationships or business results
  are implied. Existing services, prices, motion, and themes remain.
- Later on 27 September, the owner requested removing the entire Selected Projects
  section from the homepage. Removed it from the source and generated route shells;
  the service entry points and existing dedicated showcase content remain.
- Added explicit lang=en/bg landing support, overriding a saved opposite choice.
  Manual language changes update an existing lang parameter so reloads agree.
- Allowlisted Facebook campaign labels survive SPA navigation and appear only in
  the prepared email. They do not persist across reloads except when present in
  the current URL. No pixels, analytics, cookies, arbitrary URLs, or click IDs.
- The owner explicitly rejected AWS alerts and automatic mail services in favor
  of opening the visitor's email client. Removed public SigV4/S3/Cognito code and
  its CSP connect exceptions. Updated Contact, FAQ, Privacy and both languages.
  Portal source/build is unchanged. No AWS or Cloudflare email mutation occurred.
- Cloudflare redirect: changed the existing apex rule to http*://theprivilegedcompany.com/*
  with target https://www.theprivilegedcompany.com/${2}, status 301, preserve query.
  The owner approved this exact change after automatic approval review blocked
  saving it under the earlier inspection-only request. Eight HTTP/HTTPS × apex/www
  root/contact-path checks pass. GitHub Pages and mail DNS unchanged; MX is iCloud.
- Final local checks: public regression/syntax/CSP/diff checks pass. 88 browser
  route/language/viewport checks passed; no overflow, duplicate visible H1s,
  broken loaded images, or console errors. Form service context, long Bulgarian
  drafts, campaign retention, copy, language round trips, and input preservation
  were checked. Native mail delivery is the visitor's action, not a site promise.
- The owner wants restrained, Apple-like presentation: less repeated branding,
  clear services, real proof and memorable motion. Removed the repeated hero TPC
  lettering and the footer's AI tagline. No extra paid tools or subscriptions;
  Instagram and marketplace work are deferred to a later user request.
- Terms still needs owner/legal facts. Historical AWS guest-write permissions and
  missing host security headers remain open findings. The Social tasks own their
  separate publication logs. The shared website-readiness report records the
  actual commit, workflow, deployed byte comparison and remaining limits.

## iPhone email report and repeated navigation — 2026-09-27

- The owner reported that Open email app did nothing on their iPhone. No exact
  browser/default-mail configuration or physical-device reproduction is available.
- Removed the automatic JavaScript mailto redirect. Prepare email reveals the
  full draft and focuses a native Open email app link for an explicit visitor tap.
  An always-visible Copy email address action has a selectable-field fallback;
  Copy enquiry continues to retain the entire message. Editing fields invalidates
  stale prepared links without clearing the enquiry. No email is sent by the site.
- Removed the lower-page Who we are and Explore all services links. Keep those
  destinations in the main navigation and preserve the service/contact actions.
- Asset version 20260927b. Regression and syntax/diff checks pass, including native
  link preparation, clipboard-denied recovery, stale-draft invalidation and long BG
  text. Browser checks cover EN/BG contact flows, 320/390 px and desktop layouts,
  light/dark themes and the retained top navigation; no overflow or console errors.
  The shared website-readiness report records the subsequent release verification.
  Native iPhone opening and actual receipt still need an owner/device check.


## AI and IT mentoring — 2026-09-27

The owner explicitly asked to promote one-to-one learning with a senior architect.
The homepage now mentions AI and IT mentoring and includes a direct training
enquiry link. The Individuals training card describes the offer in both languages.
Its existing canonical service key remains `Tech Training`, preserving contact
preselection and old links; the existing 100 EUR/session price remains unchanged.
The adjacent Tool Suite card names command practice and interactive cloud and networking
examples. No checkout or paid service was added.

Version `20260927c`. Local regression, syntax, CSP and whitespace checks pass.
Browser checks cover EN/BG contact preselection, EN 390 px dark and BG 320 px light
home/service layouts, desktop card layout and console errors. No overflow observed.
Homepage Selected Projects and duplicate lower navigation remain removed.
Social Media and the Bulgarian chat own Dot artwork and Facebook publication;
verified permalinks and exact captions belong in the sibling Social logs.


## Individual consultation positioning — 2026-09-27

The owner clarified that services are for individual people as well as businesses,
and explicitly requested 1:1 consultations in page and post copy. The homepage now
has a dedicated consultation card, inclusive hero copy and a two-column desktop
service grid. The Individuals tab begins with `1:1 Tech Consultations`, mapped to
`Consulting or advisory`. Contact, Who we are, Personal IT, FAQ and relevant metadata
are updated in both languages. Native service CTAs use Let's talk.

Consultation scope and pricing are agreed separately. Do not reuse the existing
100 EUR training-session price as a blanket consultation rate. Existing mentoring,
email-draft flow, particles, themes and removed homepage project section remain.

Version `20260927d`. Existing regression, syntax, CSP and whitespace checks pass.
Browser QA covered home plus five changed routes in BG at 320 px/light and EN at
desktop/dark, without overflow or console errors. New EN/BG consultation selections
and encoded email drafts were verified using synthetic input; no email was sent.
Facebook bio and relevant caption updates plus the pending AIPost247 posts remain
owned by Social Media and the Bulgarian chat, with receipts in sibling Social logs.

## Mentoring credential wording — 2026-09-27

The owner explicitly states that 1:1 mentoring is delivered by a **certified senior
cloud architect**. Use that full title in mentoring descriptions and keep the
architect title consistent across related consultation copy. Bulgarian wording:
**сертифициран старши архитект на облачни решения**. This is owner-provided
positioning; do not invent a certification issuer, certificate name, level or ID.
Keep short navigation and action labels readable; qualify the adjacent service
description. Individuals and businesses are both welcome. Consultation pricing
remains separate from the existing 100 EUR mentoring session price.

The owner also requested one more Dot image promoting AIPost247 as free software.
The product remains named AIPost247. The application is free to download and use;
third-party AI-provider fees may apply. This image request does not add a new
Facebook publication or paid boost. Artwork and publishing records stay in Social.

## Public-content cleanup — 2026-09-27

The owner asked to remove personal and client/employer references while keeping
technology names and independent projects. The neutral recipe demo now lives at
`dev/recipes/`. The personal gaming-profile hub, private task list, remote-PC
shortcut, and employer-specific telephony guide and support files are removed.
The mentoring card describes cloud and networking examples in English/Bulgarian.
Mist of Atlas uses the company contact address and canonical URLs. Local machine
paths and a tracked Python interpreter cache were removed from published files.
Keep the source repository URLs needed by downloads/data refresh, technical
attributions, and public reference datasets. Earlier Git history is unchanged.

Asset version `20260927f`; dev service-worker cache version 5 clears previous
hub caches without touching unrelated app caches.

## Services and pricing — 2026-09-27

The owner requested generic services without named businesses, public showcase
links, logos, or screenshots on `/manifest`. Examples of relevant work are now
shared on request. All 21 service cards use Request a quote and preserve their
service context in the contact form, including learning topics. Independent
project files remain available outside the Services page.

Pricing is now by quote for all services, including individual mentoring. This
supersedes earlier fixed session-price notes. FAQ, terms text, structured data,
and English/Bulgarian translations match. Asset version `20260927g`.
