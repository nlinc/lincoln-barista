[![Deploy to Firebase Hosting on merge](https://github.com/nlinc/lincoln-barista/actions/workflows/firebase-hosting-merge.yml/badge.svg)](https://github.com/nlinc/lincoln-barista/actions/workflows/firebase-hosting-merge.yml)
# Lincoln Barista ☕
A personal espresso tracking Progressive Web App (PWA) designed to help dial in shots by tracking grind settings, time, and yield.

## 🚀 Features

* **Bean Management:** Track different coffee bags, roasters, and roast dates.
* **Private Coffee Library:** Reuse details from active or archived coffees, with consistent roaster suggestions and duplicate guidance. Roaster details remain on your owned bean documents; there is no shared roaster database or automatic lookup.
* **Shot Logging:** Record grind, dose, time, yield, machine profile, taste, brew temperature, gauge pressure, first-drop time, and channeling observations.
* **Auto-Analysis:** Calculates roast-aware ratio and flow targets, then asks the user to confirm the result by taste.
* **New Bean Starting Point:** An 18.0g Falcon-tube measurement helps suggest a starting dose and Auto/manual basket choice. Save grinder and dose/ratio/headspace preferences per machine and measurements per bag, then log the first shot’s actual results.
* **Machine Choice:** Choose Elizabeth or Bianca during first-time setup; the choice is saved to the user profile and can be changed later in Settings.
* **Elizabeth Tuning Lab:** Builds P1 dark/P2 light starting profiles, explains steam versus bloom pre-infusion, and recommends one next change.
* **Bianca Flow Lab:** Separates the full-paddle baseline, V3 low-flow automation, programmed bloom, manual paddle profiles, brew offset, and pump-pressure diagnostics.
* **Advanced Elizabeth Reference:** Separates ordinary LCC controls, hidden PID settings, OPV calibration, and experimental modifications with version gates, sources, and safety warnings.
* **Temperature Preference:** Defaults to Fahrenheit and can switch the saved machine profile and tuning guidance to Celsius.
* **History Grouping:** Logs are grouped by the specific "Roast Batch" date to account for bean aging.
* **Smart Sorting:** Filter beans by Newest, Rating, or Name.
* **Age Trends:** Compare days off roast with grind movement, flow drift, consistency, and target-shot rate.
* **Machine Maintenance:** Use model-specific Elizabeth or Bianca care schedules, including Bianca weekly group/wand cycles, filter capacity, and annual technician service.
* **Care at a Glance:** See due cleaning tasks on the collection screen and mark completed work in one tap. These are in-app reminders, with unlogged longer-term tasks clearly labeled for tracking.
* **Guided Tuning:** Pick a bean, review its latest shot on the selected machine, and move from a starting plan to recording actual results. Advanced reference stays in an expandable section.
* **Mobile First:** Designed as a PWA to look and feel like a native app on iOS/Android.

## Everyday use

1. Open **Beans** and use **+** to add a bag. Open the bag and choose **Set up this bag** to save its basket, settled dose and target ratio. Grind, temperature, machine profile and tamper setting are optional. Use the coffee button to log a shot. Actual yield starts blank. P1 and P2 fill the current programmed time.
2. Open **Settings → My Baskets**, check your stock or Pullman baskets (15–17g, 17–19g, 19–22g), and choose **Save Settings**. The editor saves separately for Elizabeth and Bianca and preserves grinder preferences and calibrations. You do not need a bean measurement to add a basket.
3. For extra help, open **More tools** on a bean or **Tools & data** in Settings. **First-shot recipe** uses your saved baskets; **Dial in next shot** offers machine-specific guidance; **Shot trends** shows analytics. Settings also contains CSV export and sign-out.

Home leads with machine care and three recent beans. Care starts compact on short screens, with zero or one current bag, and while browsing Finished. Expand Cleaning tasks for one-tap actions. **Show all beans** expands the filtered and sorted collection; **Show fewer beans** restores the compact list. Bean detail leads with the current recipe and shot history. Repeat-coffee entry, shot summaries, basket calibration, and machine profiles are expandable.

## 🛠️ Tech Stack

* **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6 Modules). No build step required.
* **Backend:** Firebase Firestore (NoSQL Database).
* **Auth:** Firebase Authentication (Google Sign-In).
* **Deployment:** GitHub Actions ➔ Firebase Hosting.

## ⚙️ Setup (How to Fork)

This project is configured for a specific personal Firebase project. If you fork this repository to use for yourself, you must update the configuration:

1.  **Create a Firebase Project:** Go to [console.firebase.google.com](https://console.firebase.google.com).
2.  **Enable Services:**
    * **Authentication:** Enable "Google Sign-In".
    * **Firestore Database:** Create a database in production mode.
3.  **Update Config:**
   * Open `public/js/firebase-config.js`.
   * Replace the exported `firebaseConfig` values.
    * Replace the values with your own project keys.
4.  **Deploy:**
    * Install the Firebase CLI: `npm install -g firebase-tools`
    * Run `firebase login` and `firebase init hosting`.

## Local checks

```sh
npm run check
npm test
```

## Data audit and normalization

`node scripts/audit-data.mjs <Firestore snapshot.json> <private output directory>` reads an owner-scoped Firestore REST snapshot and writes an audit report and cleanup plan; it does not contact Firebase or apply writes. Each planned write uses a field mask and the source document's update-time precondition. Retain a fresh private backup, resolve reported conflicts, deploy matching rules, and verify the plan in an emulator before applying it. Never commit account snapshots or cleanup receipts.

Normalization preserves individual bag IDs, shot links, photos, measured results, and recorded timestamps. Old bean stars become the existing three-state impression; explicitly cleared impressions stay clear. Retired stars, five-bean measurements, flavor scales, and original date strings move into a restricted `legacy` map. Historical US dates become ISO calendar dates. Missing old machine labels retain the existing Elizabeth meaning. Matching coffee names are review candidates and are never automatically merged. Bean and shot edits also reconcile legacy fields transactionally.

## v1.11.0 verification

The release was checked in an isolated local fixture using the real app UI and in-memory repositories. Phone-width review covered login, collection, bean form, bean detail, shot log, analytics, settings, machine care, and both tuning labs. Tested archived coffee reuse, one-tap care completion, switching machines, tuning-to-log, cancellation back to the selected bean, and saving a sample shot. Production user records were not changed by these checks. Node tests cover catalog normalization, safe metadata reuse, care dates and latest-record selection, tuning scoping, and update activation without forced navigation.


## v1.12.0 starting point calculator

In v1.12.0, **New Bean Starting Point** opened from the collection or **Starting Point** from a bean’s detail. In v1.13.0, use **More tools → First-shot recipe**; basket setup now lives in **Settings → My Baskets**. Select only baskets you own (stock or Pullman 15–17g, 17–19g, 19–22g), set your preferred dose range and optionally save your grinder baseline and normal ratio. Setup saves are separate from bean measurement saves.

The original Falcon protocol used 18.0g in a dry 50 mL tube with consistent settling. From v1.17.0, record the actual weighed sample (including 16g); apparent whole-bean bulk density is `weight / volume` g/mL. Existing measurements without a weight retain their 18g meaning. Without basket calibration, the experimental dose heuristic compares density to your measured 18g reference volume, or an explicitly labeled assumed 40 mL reference. It caps the relative dose adjustment at ±10%, respects your dose range and nominal basket capacity, and chooses the closest owned basket. Roast supplies the existing machine-specific recipe baseline; process is context, and grinder click offsets are not inferred.

Numeric headspace needs a measured reference Falcon volume and a basket calibration: reference dose, tamped puck depth, and effective basket-floor-to-shower clearance including screw/puck-screen effects. The estimate assumes tamped density changes proportionally to whole-bean bulk density; verify dry clearance physically. Auto considers the desired headspace when calibration is available. Client normalization rejects invalid calibration geometry; Firestore bounds the saved calibration map and checks ownership and the setup’s scalar fields. Treat these outputs as first-shot hypotheses, not measured results. Yield/time stay blank in the shot log, with the suggested recipe displayed as a target. Existing advice and Guided tuning use subsequent shot results.

Verification: `npm run check` and all 86 Node tests passed. An isolated browser fixture with in-memory repositories covered phone-width login, collection, bean form, bean detail, shot log, analytics and settings, plus desktop calculator layout. It exercised Auto/manual baskets, measurement save/restore across bags, setup preservation through Settings, machine switching, calibration, save failures, and blank actual yield/time on handoff. The local Firestore emulator compiled the rules and accepted old/new profiles and measurements while rejecting wrong-owner writes, invalid scalar types/ranges and overflowing volume. Both machine setups with all four basket calibrations were checked. No production data was used or changed. Deploy Firestore rules together with the matching app release for the new saved fields.

## v1.13.0 simplification

Reduced the header to Beans and Settings, removed duplicate collection shortcuts and the separate global stats panel, and kept secondary tools behind disclosures. Pullman basket checkboxes are visible when Settings opens and share one save action with machine settings. Saved setup, calibration, and measurements retain their existing Firestore schema; no data migration or rule change is needed. Failed settings saves retain inputs and do not replace the active profile.

Verification: `npm run check` and all 87 Node tests passed. An isolated browser fixture with local repositories exercised basket save/reload, independent machine drafts, calibration preservation, validation, failed-save recovery, bean entry, shot save, blank actual yield/time on recipe handoff, analytics, both tuning flows, and one-tap care. Visual review covered phone-width login, collection, bean form/detail, shot log, analytics, and settings, plus desktop collection and settings. Production records were not used or modified.

## v1.14.0 home and historical-data review

Moved machine care above a three-bean preview, prioritized overdue tasks, showed the next scheduled service, and retained one-tap completion. The full collection expands without changing filters or sorting. Fixed timestamp ordering, calendar-day roast age, explicitly cleared impressions, and incomplete/channeling shot selection for current recipes.

The owner-scoped audit checked 29 bags, 406 shots, and eight care records. It found 27 legacy bean ratings, six beans with retired root fields, 103 shots with retired ratings, two historical roast-date formats, and missing historical machine labels. No coffee-name duplicates or orphan shot references were found. The cleanup plan preserves retired values under `legacy` and never merges or archives bags.

Verification: `npm run check` and all 104 Node tests passed. Phone, narrow-phone, and desktop fixtures covered compact/expanded beans, one-tap care, bean entry/detail, shot logging, analytics, and Settings. The Firestore emulator validated all 357 planned writes and confirmed all 443 records remain editable; wrong-owner access, ownership transfers, invalid legacy fields, and stale preconditions were rejected. Real Firebase browser SDK tests exercised transactional legacy bean and shot edits, repeated saves, cleared impressions, new-bag normalization, and archiving with history preserved. Emulator and UI checks made no production writes.

## v1.15.0 finished bags

Swipe a bean tile left or tap **⋯** to reveal **Edit** and **Finish bag**. Finishing moves the bag from **Current** to **Finished**, keeps its shot history, and offers **Undo**. The Finished collection opens the original bag's history and recipe. Its menu offers **New bag**, which starts a separate bag with reusable coffee details and blank date/photo/impression, or **Put back**, which restores the original bag with its existing shots. Finished bags also remain in past-coffee suggestions, analytics, and CSV export. Recent sorting in Finished uses the time the bag was finished when available.

Finishing only saves archive metadata; it never deletes a bean or shot. Failed status saves leave the bag in its original collection. The visible menu and keyboard controls provide an alternative to swiping, horizontal swipes reveal actions without committing a status change, and ordinary vertical scrolling is retained. Existing finished/archived records are supported without a migration or rule change.

Verification: syntax checks and all 106 Node tests passed. Local browser fixtures exercised native touch and mouse swipes, keyboard menus, failed and pending saves, finish/Undo, finished history, independent new bags, finished metadata edits, restoration, empty-history states, reload persistence, and narrow-phone/desktop layouts. The core-screen fixture also covered login, bean form/detail, shot logging, analytics, Settings, care, and both tuning flows. Real Firebase browser SDK checks against the Firestore emulator confirmed finish/restore preserve the original photo, creation timestamp, and legacy metadata, and restore removes the obsolete archive timestamp. Verification did not finish or restore any production bags.

## v1.15.1 home layout and end-user QA

The sole current bag now fits on the first phone screen. Care keeps its visible status but defaults to collapsed tasks for zero/one current bag and in Finished; manually expanding tasks survives same-mode updates. Hidden sorting and count controls remove clutter when there is at most one visible bag. An empty Current collection links directly to saved coffees, and the mobile Show all control leaves room for the floating Add button. Narrow-phone care headings stay on one line.

Verification used a read-only copy of the owner's actual collection (one current bag, 28 finished bags, 406 shots, eight care records) with local repository substitutes for every write. Checked 320px/390px phone and desktop layouts, care expansion/completion, Finished preview/full library, repeat-coffee entry, shot validation/save, analytics, Settings, empty Current, Undo, and the two-to-one bag transition. The single bag ends at 506px on a 390×844 screen and 516px on a 320×740 screen. Syntax checks and all 106 Node tests passed. These checks did not modify production records. Useful follow-ups from the walkthrough: searchable Finished coffees and inline shot-field errors instead of modal alerts.

## v1.16.0 Finished search and shot-field errors

Finished now has a coffee-name/roaster search with case and accent tolerance. Search combines with existing filters and sorting, retains the query while switching collections, and leaves Current unfiltered. Results keep their original bag identities, histories, and quick actions. A no-match state offers Clear search; matching counts and the three-bag preview reflect the query.

Shot validation displays errors beside Grind, Time, Dose and Yield, marks inputs for assistive technology, and focuses the first invalid field. After an attempted save, messages update as measurements or time presets change. Opening a new shot or editing another clears old errors. Failed repository saves show a message beside Save and retain the entered measurements for retry. Validation still uses the existing deterministic rules, and recipe targets stay separate from measured yield.

Verification: syntax checks and all 107 Node tests passed. Local browser fixtures checked name/roaster search, no matches, clearing, query retention, Current isolation, Finished expansion and bag reuse, all four field errors, correction, first-field focus, accessible descriptions, new/edit saves, and failed-save retry without duplicate shots. Phone-width (320px/390px) and desktop walkthroughs also covered login, collection, bean form/detail, shot log, analytics, Settings, care, and both tuning flows. All browser writes used local repository substitutes; production records were not changed.

## v1.17.0 repeatable bag setup

**Set up this bag** lives inside the existing recipe card. Save a basket, settled dose and target ratio, with optional grind, brew temperature, machine profile and tamper setting (25 lb initially). Saved recipe targets stay fixed until explicitly edited. New shots use the setup, record the selected basket and optional tamper setting, and leave actual yield/time blank. Historical shots do not acquire assumed basket or tamper values. CSV export includes both fields. Pre-infusion follows the selected profile's machine settings.

Setups belong to the individual bag and machine. Saving Elizabeth changes only its setup; Bianca remains independent. Finishing/restoring keeps setups and history, while **New bag** copies only descriptive coffee details. Existing bags without a setup keep their current-recipe behavior. Choosing baskets remains explicit; whole-bean volume does not assign a basket by roast type.

## v1.18.0 basket trends and starting grind

**Shot trends** filters charts and pattern metrics by exact basket (stock, each Pullman size, or Not recorded) and roast level. **Basket comparison** keeps all baskets visible within the selected bean, roast and machine scope and shows complete-shot counts, median grind/dose/yield/time/ratio, and recorded balanced-taste counts. Basket changes no longer produce misleading bean-age regressions when viewing all baskets.

Home has one **Shot setup** panel for the selected current bean, showing its roast and saved recipe, with **Edit setup** and **Log shot** actions. A bean picker appears with multiple current bags. Selection stays stable through sorting, filtering and rerenders; opening another current bean also selects it for Home. Finishing the selected bag falls back to the most recent current bag. Bags without a setup link to the existing setup editor. The panel hides with no current bags and while browsing Finished.

Starting-grind suggestions use the median of up to 20 recent successful shots within 90 days, matching machine, exact basket, roast level, dose within 1g and ratio within 0.25. Three shots from the same bag take priority; otherwise five shots across at least two beans of the same roast are required. Successful means recorded balanced taste, or an in-range complete shot with no recorded taste; channeling and other tastes are excluded. Unknown baskets, other machines, future/old shots and incomplete results are excluded. Suggestions assume the same grinder and do not model roast age. New baskets wait for their own evidence rather than borrowing stock settings.

Suggestions appear in the setup editor and new-shot form with an explicit **Use grind** action. Saved grind targets stay fixed; a blank saved grind can use the matching suggestion when opening a new shot. Actual yield/time stay blank, and historical shot edits do not show or apply suggestions. No persistence-schema or rule change is needed.

Verification: `npm run check` and all 119 Node tests passed. An isolated browser fixture exercised basket/roast/machine/bean filtering, comparison medians, empty and unknown baskets, the single Home setup panel, bean selection and focus through rerenders, detail-to-Home selection, finish fallback and Undo, Home setup/log actions, explicit suggestion use, unchanged saved and draft grinds, blank actual yield/time, shot save, hidden suggestions on historical edits, and independent Bianca setup. Visual review covered login, collection, bean form/detail, shot log, analytics and Settings at phone widths, plus 320px and desktop layouts. No production records were modified by these checks.

The optional Falcon measurement accepts the actual sample weight and volume, allowing a smaller weighed sample when 18g overflows. Calibration references remain equivalent to 18g. Whole-bean bulk density is still an experimental proxy with a bounded dose adjustment; numeric headspace requires calibration and physical dry-clearance verification.

Verification: syntax checks and all 111 Node tests passed. Local browser fixtures covered login, collection, bean form/detail, shot logging, analytics and Settings at phone and desktop widths, including setup save/retry, independent machine setups, 16g measurement persistence, stable targets after measured shots, finish/restore, inline validation, care and tuning. The Firestore emulator accepted legacy and new records, rejected invalid values and wrong-owner access, and real Firebase browser SDK transactions preserved the other machine's setup through save/finish/restore. Browser writes used local fixtures or the emulator; production records were not modified by verification. Deploy the matching Firestore rules with this release.

## v1.18.1 best-shot grind

The bean’s grind now follows its best matching measured shot automatically. Recorded balanced taste takes priority, followed by the recipe range and the ratio closest to the saved target (1:2 without a setup); the newest shot breaks ties. Explicitly sour, bitter, hollow, astringent or channeling shots do not displace successful shots. If no successful shot exists, the app resumes the latest complete shot while retaining any saved grind.

History stays scoped to the bag, roast batch and machine, plus the saved basket and dose within 1g when a setup exists. Home, bean detail and new-shot entry use the same selection. Saving a shot transactionally updates only that machine’s saved grind, preserving dose, ratio and the other machine’s setup. Actual yield/time remain blank on new shots. Historical edits retain their original dates, and retrying a failed grind save does not duplicate the shot. This uses existing setup fields and requires no rule or data migration.

Verification: `npm run check` and all 130 Node tests passed. A local browser fixture using the actual bean repository with simulated Firestore transactions checked best-shot selection, persistence across reload, a later poor shot, newest-shot ties, separate machine targets, historical dates, and save-failure retry without duplicate shots. Visual review covered login, collection, bean form/detail, shot log, analytics and Settings at phone widths, with additional 320px and desktop detail/shot checks. Verification did not modify production records.

## v1.18.12 repeat a recipe and reach Log shot on short screens

Log shot opens with the grind, dose and machine program shown on the bag. The best matching shot supplies its program along with its grind when recorded. Your saved dose and ratio targets stay fixed. The saved program remains available as a fallback.

If the last complete shot used different settings, choose **Use last shot settings** to bring over its basket, dose, grind and program, or **Use recipe settings** to switch back. Both choices leave measured yield for you to enter. Elizabeth P1 and P2 use the current programmed seconds. Manual and Bianca require your time. A shot without a recognized program remains visible as a reference.

On screens up to 780 pixels tall, Cleaning tasks starts closed to leave room for Log shot. The count and names of overdue scheduled tasks stay visible. Open the checklist to mark them done. The checklist keeps your choice while the collection updates in the same mode.

## v1.18.13 shot entry on short screens

If Save Shot or Update Log finds a missing or invalid measurement, the form focuses the first field that needs attention and brings its message above the action buttons. A missing yield asks for the actual weight in grams. The recipe target stays a hint. A tamper setting outside the allowed range or step opens the optional section when it needs attention. Correct the field and save again.

## v1.18.14 dial in the next shot

Home, the bag and Log shot now follow the latest complete, dated shot for that bag, roast batch and machine. A saved setup limits matches to the same basket and within 1 g of the target dose. The bag also shows your best historical grind separately. Only a measured shot can become your saved best.

A fast shot suggests one step finer and a slow shot suggests one step coarser. The step is 0.1 and follows your grinder direction in Settings. If 6.5 ran fast and 6.4 ran slow with the same basket, dose and program, repeat 6.4 once before reversing. Check puck prep and repeat if you recorded channeling. Once the shot is in range, keep that grind and confirm by taste.

The new shot uses the recommended grind and the latest matching program. Saved dose and ratio stay fixed. Without a saved setup the yield hint uses 1:2. Actual yield stays blank. You can change the grind or use the previous shot’s settings before saving.

## v2.0.0 espresso counter

Choose the active bag and machine on Home. Drag the grinder left or right, use arrow keys on the dial, or edit the three numbers. **Reset** returns to the suggested recipe. **Log with trial** carries the chosen settings into the form. Enter the actual yield yourself. Elizabeth P1 and P2 retain their labeled programmed time. Pressing Preview never writes a shot.

History compares complete shots for this bag, roast, machine and basket. Pin one, then scrub to another and replay it. Cup motion is an accelerated illustration of the result. No pressure or flow series is inferred. Estimates use the median of up to eight matching records, with at least three required. The disclosure beside each estimate explains the matching rules. Changing machines updates your active profile. A trial survives a trip to Settings within the same setup and is cleared on scope changes, recording a shot, sign-out or reload.
