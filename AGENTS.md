# AI Agent Instructions

> **Self-maintenance rule.** If a change alters this repo's shape, stack, verification loop, or guardrails, update this file as part of the same change. This rule does not authorize creating a commit.

This repo is a small Firebase/static PWA for tracking espresso beans, brew logs, recipes, and barista advice. Keep changes conservative and preserve the existing app structure.


## Shared workspace workflow

Within Nicholas's personal workspace or its linked checkouts, also read
`/Users/nicholaslincoln/dev/dev-hq/WORKFLOW.md`. Its verification/evidence,
release-identity, atomic task-link, handoff/triage and recovery rules apply.
Root AGENTS.md supplies standing authority; this app's specific safety deltas,
paused scopes and scheduled-worker restrictions remain binding. The root
senior-dev review-branch exception does not grant commits/main/merge/deploy,
new resources, live-data/device operations or wider scheduled-worker powers.
Generic push prohibitions below concern production/main; explicit narrower
local/retired/pilot restrictions retain their own scope. Existing owner authority
continues within its bounds; do not ask for the same approval again.
Outside this workspace, retain the repository contract and restrictions rather
than inventing shared services. A structural check is not app-health acceptance.

## Project Shape

- Browser app files live in `public/`.
- Main UI shell: `public/index.html`.
- Main styling: `public/style.css`.
- Main orchestration and event wiring: `public/js/app.js`.
- Firebase initialization: `public/js/firebase-client.js`.
- Firebase persistence boundaries: `public/js/*-repository.js`.
- Bean-photo save ordering: `public/js/bean-photo-save.js`. Save the bean record
  before deleting a removed/replaced stored photo. Failed or ambiguous record
  writes preserve the old photo; storage cleanup failure cannot invalidate a
  successful save. The active bean editor retains a completed replacement upload
  for retries of the exact owner/bag/image after a rejected or ambiguous record
  save. Clear that in-memory reuse when editing a bag anew, removing/resetting
  the photo or changing auth. Same-owner, same-form new-bag retries reuse the
  draft bag ID and completed photo upload. A refresh before acknowledgement,
  failed upload/download-URL acknowledgement, and abandoned-object cleanup
  remain separate limits.
  Keep this helper in the service-worker app shell.
- Bag compatibility and normalization: `public/js/bean-record.js`; historical shot metadata: `public/js/shot-record.js`. Bean and shot edits use transactions to preserve retired values under `legacy` before removing unsupported root fields.
- Owner-scoped offline data audit and concurrency-protected cleanup plans: `scripts/audit-data.mjs`. Keep source snapshots, plans, and receipts outside the repository; deploy matching rules and validate preservation before applying a plan.
- Bag photo capture stays visible near the top of the new/edit bean form, outside
  optional details. Preserve the rear-camera file input and editable preview/removal.
- Feature presentation modules: `public/js/*-view.js`.
- Private coffee library suggestions and repeat-profile helpers: `public/js/bean-catalog-view.js` (derived from owned beans, including archives; no shared catalog collection).
- Home care checklist and latest-record selection: `public/js/care-status.js`.
- Home care tasks use a native disclosure. Start compact at 780px viewport height or less, with zero/one current bag, and while browsing Finished. Keep the user’s choice during same-mode rerenders. Keep counts and all overdue preset names visible when collapsed. Expanded rows include every overdue preset. Sort/count controls disappear when the visible collection has at most one bag.
- Bag tile actions and Current/Finished collection: `public/js/collection-view.js`. Swipe left reveals actions; the visible menu supports touch, mouse, and keyboard. Finishing is reversible and only sets archive metadata; finished bags remain readable with their shots. New bag reuses descriptive details, while Put back restores the original bag.
- Finished collection search matches coffee names and roasters locally, independently of Current. Shot validation returns field-keyed errors; `public/js/shot-form-view.js` keeps the first invalid input and its accessible description visible above the fixed shot actions on new and edited shots, opens the optional section for an invalid tamper setting when focused, and coordinates programmed shot time with an explicit source hint, while repository failures appear by Save.
- Bean and machine scoping for guided tuning: `public/js/tuning-session.js`.
- Shared DOM and navigation helpers: `public/js/dom.js` and `public/js/router.js`.
- Basket ownership, grinder preferences, and calibration have one editor in Settings (My Baskets), saved with the machine profile. First-shot recipes consume that saved setup; optional tools stay behind disclosures. Home includes machine care and three recent beans; Show all expands the filtered/sorted collection.
- New bean dose/basket heuristics and calibration: `public/js/starting-point.js`; presentation: `public/js/starting-point-view.js`. Setup is saved per machine in `user_profiles.startingPoints`; Falcon weight/volume measurements belong to the individual bag (legacy records without weight mean 18g) in `beans.startingMeasurement`.
- New bags open directly after saving. The classic Elizabeth first-shot card
  uses 16g and the saved P1 timing until a shot or setup exists on that machine.
  Log shot carries the starting settings into the form while leaving measured
  yield blank. P2 guidance is optional and tied to a specific shot result.
- Repeatable per-bag/per-machine targets: `public/js/brew-setup.js` and `brew-setup-view.js`, saved under `beans.brewSetups`. Saves patch only the selected machine. New shots record basket and optional tamper setting; unlabeled historical shots stay unknown unless explicitly backfilled from confirmed usage. New-bag reuse never copies setups or measurements. Saved dose/ratio targets stay stable until explicitly edited; new shot yield remains blank. Keep P1/P2 quick buttons and the machine-profile selector visible in the shot form, outside optional observations. New Elizabeth shots without a recipe default to P1. Repeat shots open with the displayed recipe. The next grind carries the latest comparable shot’s machine profile when valid, while saved dose and ratio targets stay fixed. Without a recorded program use the setup profile, otherwise Manual for an unlabeled historical recipe. A differing last complete shot for that bag, roast and machine can explicitly supply its basket, dose, grind and program. Keep unknown profiles reference-only and never copy actual yield, observations or old time. Manual selections remain manual. Starting-point and tuning entry preserve the selected program’s time. Elizabeth P1/P2 logging fills Time from the current configured initial-wet + hold + full-pressure total; manual/Bianca time remains blank. Typed overrides and previously recorded shot times stay intact; changing a profile explicitly applies its current programmed seconds.
- Next shot: Home, bag detail and normal Log shot use `recipeForNextShot` in `public/js/best-shot.js`. Use the latest dated complete shot in the same scope as best shot. Follow brew advice by 0.1 in the configured finer direction, hold in range or for channeling, and repeat once when the preceding matching program, dose and basket missed the opposite way at the proposed setting. Keep the prediction out of saved history and suppress competing starting suggestions during dial-in. See `test/next-grind.test.js`.
- Historical best-shot grind: `public/js/best-shot.js` ranks complete shots for the same bag, roast batch, machine and saved basket/dose. Prefer recorded balanced taste, then recipe-range shots, then the ratio closest to the saved target (1:2 without a setup), with newest breaking ties. If nothing qualifies, resume the latest complete shot without overwriting a saved grind. Shot saves transactionally update only the selected machine’s saved grind; dose/ratio targets stay fixed. Preserve original shot dates during edits and retry grind saves without duplicating a newly created shot.
- Home shows one interactive setup panel for the selected current bag, with a bean picker and edit/log actions. Keep its selection through rerenders; fall back to the latest current bag after finishing the selection, and hide the panel in Finished or with no current bags. Shot trends filter by exact basket and roast; the comparison keeps all baskets within the selected bean/roast/machine scope. Mixed-basket history must not produce age-drift regressions. Starting-grind suggestions in `shot-analytics.js` use recent successful measured shots on the same machine, basket and roast, with similar dose/ratio; prefer three shots for this bag, otherwise require five across two beans. Round only the suggested grind to the shot form’s 0.1 step, with midpoints rounded up. Keep measured history and the reported range exact. Suggestions never overwrite a saved grind or historical shot and assume the grinder has not changed.
- Brew advice rules: `public/js/brew-advice.js`.
- Elizabeth machine profiles and tuning rules: `public/js/elizabeth-tuning.js`.
- Bianca machine profiles and flow-tuning rules: `public/js/bianca-tuning.js`.
- Machine profile defaults, normalization, and maintenance schedules: `public/js/machine-config.js`.
- Firebase browser config: `public/js/firebase-config.js`.
- Tests: Node tests under `test/`, including pure domain/view-model tests and `test/ui-smoke.test.js` architecture guardrails.
- CSV serialization and shot row mapping: `public/js/csv-export.js`. Preserve recorded zero values as zero, missing measurements as blank, and quote commas, quotes, CR and LF without changing stored records. Behavioral coverage: `test/csv-export.test.js`.
- Storage rules: `storage.rules`.

This is not a React, Vite, Next.js, or bundled frontend project. Do not add a build system unless explicitly asked.

## Required Checks

Run these after JavaScript changes:

```sh
npm run check
npm test
```

## Frontend Rules

- Preserve the current static HTML/CSS/ES module architecture.
- Keep Firebase SDK calls inside `*-repository.js` modules; `app.js` should coordinate repositories rather than query Firebase directly.
- Keep reusable DOM construction in `*-view.js` modules and shared element helpers in `dom.js`; feature views should receive plain data and callbacks.
- Keep Firebase browser imports as CDN ES module imports unless the project is intentionally migrated to a bundler.
- Keep the release query string synchronized across `index.html`, every local ES-module import, and the service-worker app shell so an update cannot mix incompatible cached modules. Keep document navigations network-first while caching static assets stale-while-revalidate.
- Keep the current release and deploy-stamped commit visible in the app header, and preserve the service-worker update banner with its explicit refresh action.
- Service-worker activation must never navigate open clients automatically; unfinished forms wait for the user's refresh action.
- Do not remove CSS sections just because a class appears unused. Many classes are toggled dynamically from `public/js/app.js`.
- Check the key screens visually after UI changes: login, collection list, bean form, bean detail, shot log, analytics, and settings.
- Keep mobile layout intact. The app is intended to work well on phones.
- Avoid one-off inline styles in new markup; prefer `public/style.css`.
- Do not use `innerHTML` for user-entered bean, tag, roaster, shot, or log data. Build DOM nodes and assign text with `textContent`.
- Keep `test/ui-smoke.test.js` passing after UI changes. It guards against oversized bean images, visible file inputs, stale inline styles, missing analytics controls, render-blocking chart loading, repeated shot-history reads, eager image loading, and regressions in offline caching.

## Data And Firebase Rules

- Do not commit secrets. Firebase client config is public app configuration, but API secrets belong in Firebase/Google secret management.
- Keep Firestore document ownership checks tied to `uid`.
- Store machine service history in `maintenance_records`; records must remain scoped to the signed-in user's `uid`.
- Store new bean photos in Firebase Storage under `users/{uid}/beans/{beanId}/...`; keep legacy Firestore `image` data readable but do not create new base64 image fields.
- Be careful with destructive operations. Beans should be archived with `archived: true` instead of deleted; shot logs can still be deleted after confirmation.
- Never merge bags by coffee name or infer measured values during normalization. Preserve retired ratings, five-bean measurements, flavor scales, and original date strings under `legacy`; keep bag/shot IDs, photos, results, and recorded timestamps intact. Missing historical machine labels follow the existing Elizabeth fallback.

## Existing Behavior To Preserve

- `getBrewAdvice` is deterministic and covered by Node tests.
- Elizabeth tuning must stay version-aware, default temperature display to Fahrenheit, treat programmed doses as timed auto-stops, and keep chassis/OPV work behind explicit safety warnings.
- Bianca tuning must distinguish V1/V2 from V3, start with paddle fully open and automation off, treat flow and pressure as interacting measurements, and reserve pump/PID changes for advanced guidance.
- Bean cards, log rows, shot summaries, and analytics are rendered dynamically. History shows recorded taste or concise brew advice; full tuning guidance belongs in the shot preview and tuning views.
- Blank roast dates stay unknown. Reusing a past coffee copies descriptive details only, leaving the new bag's date, image, impression, and shots separate.
- New-bag save retries keep one draft ID, creation date and completed photo upload for the active owner/form. A retry merges into that bag so later setup and measurement fields survive; resetting, editing another bag or changing auth starts a new draft.
- Starting-point bulk density is a whole-bean proxy, not tamped density. Numeric headspace requires a measured baseline and basket calibration; never prescribe click offsets from density alone or record recipe targets as measured shots.
- Guided tuning keeps intended targets separate from measured shot results and scopes history to the selected bean and machine.
- The floating add/log buttons are route-aware.
- The app uses Google sign-in and routes by hash/history state.
- CSV export should work from Settings without requiring extra dependencies.
- Editing a shot preserves recorded zero gauge pressure and first-drop seconds;
  missing observations remain blank. Do not turn a recorded zero into missing data.
- New-shot save retries retain one draft ID, original date and roast date for the
  active owner/bag/machine form. Merge retries into that shot; opening another
  shot form or changing auth clears the draft, and late completion cannot adopt
  an old shot into the new form. Refresh before acknowledgement remains a limit.
- Machine care is model-specific and one-tap: preserve the Elizabeth schedule and the Bianca manual's daily/weekly, 70-liter/four-month filter, and annual technician-service schedules. Custom logs stay secondary.
- Machine care records show only the latest reminder for each service type as active; older reminders remain visible as history. Manual-based weekly/monthly tasks calculate their next due date automatically.

## Style Of Changes

- Prefer small, focused fixes over broad rewrites.
- Match the existing naming and formatting style.
- Keep comments sparse and useful.
- If you add a new user-facing behavior, include the smallest practical test or manual verification note.

## Portable process gate and release identity

Read [the project engineering process](docs/workspace-process.md).
`node scripts/hosting-release.mjs gate` runs this app’s declared checks plus
source/artifact regression controls. `candidate` stages only committed reviewed
assets after that gate; `check` and `verify-url` prove intended artifact/served
bytes. Existing app/manual/emulator/device and private-data guards above remain
binding. Release preparation is tooling, not a frontend framework or new backend.

## Espresso counter

- Home starts with the selected bag's interactive setup, followed by care and the collection. Keep the header add action route-aware and the Beans jump accessible. Share the classic first-shot plan with detail. Machine changes use the existing profile save.
- `counter-view.js` coordinates the trial, comparison and accelerated illustration. `counter-scene-view.js` draws original SVG with equivalent numeric controls outside the scene. Respect reduced motion. The scale shows only a labeled target or recorded endpoint. Never synthesize a pressure trace, telemetry or intermediate measurements.
- `counter.js` selects dated complete records by bag, roast date, machine and exact basket. Require a known roast and basket and at least three comparable shots for an estimate. Programmed estimates match duration and predict yield. Other programs match target yield within 1 g and estimate time. Keep trials in memory only. Reset on scope changes, auth and acknowledged shots. Carry settings explicitly, leaving measured yield, pressure, first drop and taste blank and retaining programmed-time source labels.
- Run the release gate including `test/counter.test.js`. In synthetic mobile review drag and step the grinder, switch machines, scrub and pin history, interrupt replay, return from Settings and log a trial with a failed-save retry. Check empty history, reduced motion, and explicit update behavior.
