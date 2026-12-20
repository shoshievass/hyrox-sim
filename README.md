# HYROX Sim (offline)

An installable web app for your iPhone's home screen that builds HYROX race simulations from the equipment at whatever gym you're in, works around injuries, times each run and station, keeps a workout log, and copies a plain summary for Strava.

After a one-time install it runs with no internet connection. It never contacts Claude or any other server, and your data stays on your phone.

## Install on your iPhone (about 5 minutes, once)

The app has to be served from a web address once so Safari can install it. GitHub Pages does this for free.

### 1. Put the files on GitHub Pages

You can do this from your iPhone in Safari, or from a computer.

1. Unzip the download. In the Files app, tap the zip and it expands into a folder. You need the six files inside `src`: `index.html`, `sw.js`, `manifest.webmanifest`, `icon-sled-180.png`, `icon-sled-192.png` and `icon-sled-512.png`.
2. Sign in to [github.com](https://github.com) (a free account is fine).
3. Create a new repository: tap **+** then **New repository**, name it `hyrox-sim`, leave it **Public**, and tap **Create repository**. Free GitHub Pages needs a public repository. That makes the app's code public, but never your data, which stays on your phone.
4. On the new repository page, tap **uploading an existing file** (or **Add file → Upload files**), choose all six files, and tap **Commit changes**.
5. Go to **Settings → Pages**. Under *Build and deployment*, set **Source** to *Deploy from a branch*, choose branch **main** and folder **/ (root)**, then tap **Save**.
6. Wait a minute, then refresh that page. It shows your address, which looks like `https://your-username.github.io/hyrox-sim/`.

### 2. Add it to your home screen

1. Open that address in **Safari** (it must be Safari for the install to work).
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open HYROX Sim from the home-screen icon once while you still have a connection. This is the moment it saves itself for offline use.
4. To check, turn on Airplane Mode, close the app fully, and open it again. It should load normally.

From now on it opens like any other app, with no connection needed.

## Using it

1. **Gym.** Pick a saved gym or enter a new one and tick what's there. Equipment is grouped into cardio, free weights, machines, and bodyweight and other, with **All** and **None** shortcuts per group. *Save as recurring gym* stores it, and the last gym you used is preselected next time.
2. **Avoid.** Tick areas to protect and add notes if you like. Both are remembered.
3. **Format.** Choose division loads, volume (quarter, half or full simulation), and how stations are picked:
   - **Closest to race** picks the most race-like option your gym allows, so the same gym gives the same plan.
   - **Mix it up** picks at random from everything your gym allows. It avoids using one movement twice in a plan and repeating your last workout's pick for each station. A **Shuffle stations** button rerolls the whole plan. Runs stay as runs in both modes.
4. **Plan.** Use **‹ ›** on any run or station to cycle through its alternatives.
5. **Workout.** Start the clock and tick items as you finish them; each tick logs a split. You can still swap anything you haven't ticked.
6. **Finish and save.** The workout goes to your log, and **Copy for Strava** puts a plain summary on the clipboard.

## Back up your log

Everything lives in the home-screen app's storage on your phone. Deleting the icon, clearing Safari website data, or getting a new phone erases it. iOS can also clear website data when the phone is very low on space.

On the home screen, tap **Export backup**, then choose **Save to Files** and pick iCloud Drive. The app reminds you when your last backup is more than 30 days old. To restore, tap **Import backup** and pick the file. Importing adds to what's already there and replaces items with the same ID; it never deletes anything.

Workouts logged in the earlier Claude-hosted version are stored separately and don't carry over automatically.

## The substitution library

There are 93 station options and 8 run options across 32 kinds of equipment. Each station has 10 to 14 options:

| Station | Options | Examples beyond the basics |
|---|---|---|
| SkiErg | 12 | Cable or band straight-arm pulldowns, battle-rope slams, lat pulldowns, elliptical |
| Sled push | 13 | Plate push, leg press, Smith squats, leg extensions, heavy standing bike climbs, stair climber |
| Sled pull | 14 | Standing cable rope rows, trap bar deadlifts, seated machine rows, landmine rows, suspension rows, hamstring curls |
| Burpee broad jumps | 10 | Box jump-over burpees, broad jumps + push-ups, jump rope + push-ups, mountain climbers |
| Row | 11 | Bike plus cable or machine rows, elliptical, stair climber, battle ropes, jump rope |
| Farmers carry | 10 | Trap bar carry, suitcase carry, cable shrugs, dead hangs, plate pinches, Pallof presses |
| Sandbag lunges | 12 | Front-rack kettlebell lunges, Bulgarian split squats, single-leg leg press, cable pull-throughs |
| Wall balls | 11 | Med-ball squat-to-press (no wall or wall-ball needed), barbell or landmine thrusters, high-rep leg press |

Every station also has a no-equipment fallback, so a plan can always be built.

### How amounts are set

Every number starts from the full race and is multiplied by the volume factor (quarter 0.25, half 0.5, full 1). Reps round to whole numbers with a minimum of 1; distances round to the nearest 5 m with a minimum of 5 m.

Distance-based moves use stride estimates: about 2 m per burpee broad jump (80 m ≈ 40 reps) and about 1.25 m per lunge step (100 m ≈ 80 lunges). Machine swaps are time-matched: 5 minutes per 1 km run, and 4 minutes for the ski or row, both at full volume. Strength swaps such as 4 × 10 squats or 4 × 12 seated rows are set to give a few minutes of similar fatigue. These are coaching heuristics rather than research-backed equivalences, so compare your station splits with your race splits and adjust.

The race order and Open/Pro loads (farmers carry, lunge weight, wall ball weight and target height) follow the HYROX 2026/27 singles rulebook. Changing division changes loads only, never reps or distances.

### How options are chosen

Each option lists its equipment as groups: every group must be satisfied by at least one item in it, so `[["bike","airbike"],["slamball"]]` means "a bike of either kind, and a slam ball". Options that load an area you flagged move to the end of the list. If every remaining option loads a flagged area, the first one is still used and labelled so you can see it.

Swaps are kept when you move back and forth through the steps. They reset only when equipment, injuries or pick mode change, because that changes which options are valid.

## Updating the app

Replace the changed files in your GitHub repository and increase the version in the first line of `sw.js` (for example, `hyrox-sim-v1` to `hyrox-sim-v2`). The phone downloads the update in the background the next time you open the app with a connection, and shows it on the launch after that. Your data isn't affected.

## For developers

```
src/index.html            The whole app: markup, styles and script
src/sw.js                 Service worker: caches the app for offline use
src/manifest.webmanifest  Home-screen name, colours and icons
src/*.png                 Icons
test/helpers.js           Loads the page in jsdom with a test hook
test/logic.test.js        Library integrity, scaling, loads, ranking, mix mode, backup parsing, Strava text
test/ui.test.js           Drives the page: wizard, swaps, shuffle, timing, saving, reload, backup round-trip
test/offline.test.js      Manifest, cache list, iPhone meta tags, and no remote or Claude references
```

Run the 54 tests with Node 20 or later:

```
npm install
npm test
```

To try the app on your computer, run `npm run serve` and open `http://localhost:8080`. Offline caching only works over `https` or on `localhost`.

The page exposes its internal functions to tests only when `window.__HYROX_TEST__` is set before its script runs. To add an exercise, add an entry to the right list in `RUN` or `STATIONS` with an `id`, its equipment groups, the areas it loads, and functions returning its title and coaching note. Reuse an existing `id` when it's the same movement in a different station, so Mix it up can avoid using it twice. The tests check that every option names known equipment and areas and renders clean text for every volume and division.
