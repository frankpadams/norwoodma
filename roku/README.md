# Norwood.ma TV for Roku

This standalone SceneGraph screensaver follows the Norwood.ma TV rotation. Seven 1920 × 1080 backgrounds use Norwood photos by Frank Adams. The Roku starts at a random photo and cycles through all seven, rendering headings and live content above them.

The screensaver reads the existing Norwood.ma files directly for headlines, civic events, current fundraisers, photography, trivia, the Dinner Spinner, and local emergency alerts. It also reads MBTA predictions, schedules, vehicle positions and alerts, TomTom traffic, National Weather Service forecasts and emergency alerts, and USGS river readings. Open-Meteo supplies weather when the NWS forecast or observation is unavailable. The on-screen clock uses Eastern time.

Related slides stay together. Photo and trivia selections cycle through their respective pools before repeating. The Dinner Spinner picks automatically from the site’s eligible Norwood restaurants and avoids repeats within a session while eligible choices remain. TV news uses a publisher allowlist and filters disclosed sponsorship, promotions, editorials, and recurring opinion columns. Hey, Norwood! uses the homepage parking notice and qualifying civic meetings from the same notice feed, removes duplicates, and drops meetings one hour after their start.

Active local emergency, all NWS weather watches/advisories/warnings and the USGS action-stage river reading appear on a persistent yellow, dark-text scrolling footer based on the previous deployed ticker. Expanded official alert information uses a full-detail slide, with fitted type and continuation only when necessary. The footer disappears when alerts expire; the QR code and bouncing logo, QR and clock remain above it. Photo-only slides fill the display without stretching, with a small overlaid title and credit. AMBER and other child-abduction notices are displayed when present in the connected feeds. The screensaver consumes active NWS point alerts and Norwood.ma’s local alert feed. Automatic IPAWS ingestion would require a separate authorized feed connection.

Train data starts loading as soon as the screensaver opens. Franklin/Foxboro departure boards use predictions and fall back to the explicitly dated MBTA schedules for today and tomorrow in Eastern time. The bundled Dec. 15–19, 2026 MBTA schedule provides a short-term backup if the device cannot fetch the current schedules. Times from that copy are shown as scheduled, and expired entries are ignored.

The screensaver reloads `https://norwood.ma/tv/roku-settings.json` from the Norwood.ma website about every five minutes. That file controls the Events left inset (36–120 canvas pixels), initial transit warm-up (9–30 seconds), and live transit refresh (20–120 seconds). For builds with the three-object station and dated event board, the same file also controls whether the moving Eastern clock is shown (`stationClockEnabled`), the motion pace (`stationMotionPercent`, 50–150), the number of event days including today (`eventDays`, 1–14), seconds per event page (`eventPageSeconds`, 15–45), and maximum events per page (`eventMaxRows`, 6–16, with a hard maximum of 16). The station settings take effect on the next station slide; event settings take effect on the next rebuilt rotation. Event pagination measures row height, keeps a whole date together when it fits within the 16-event maximum, and displays venues on the same line when room permits. The default seven-calendar-day public calendar includes eligible regional and municipal events without a library cap; the QR code links viewers to the complete calendar. Older installs ignore the extra fields. Defaults work offline. The traffic map's bundled basemap uses a six-pixel dark-navy town outline; changes to this image require a new Roku application build and Store update.

## Native outage recovery (2.13.44)

Norwood.ma is always the primary community data origin. Failed requests or unusable responses are retried from the public `raw.githubusercontent.com/frankpadams/norwoodma/main/` file endpoint, not the Pages custom-domain redirect. The next periodic refresh retries Norwood.ma; no DigitalCatharsis dependency. Weather, river and MBTA feeds still use their independent upstream URLs. Photo paths obtained from the mirror are resolved against the same raw repository; failed photo loading can fall back to the bundled approved images.

Community notices expire after ten minutes without a successful refresh, and news/events/fundraisers after thirty minutes, in addition to their explicit item date windows. Old live weather and transit slides are skipped according to existing freshness thresholds. When no fresh live data is available, the rotation falls back to the bouncing clock/logo/QR and local Norwood photos; unexpired official alerts still have priority. Current settings and snapshots are retained in memory, not persisted as a possibly stale community cache across restarts. A new native build must be installed to enable this feature.

## Remote display configuration (owner)

The owner can edit `tv/roku-settings.json` on the website without a Roku release. Keep `roku/data/roku-settings.json` synchronized for the offline defaults of future builds. Existing builds ignore keys they do not implement. Changes to slide timing, order, visibility, custom data-only slides, image choices, text formatting and enabled presentation options should use remote configuration where supported. New native rendering logic or features not supported by an installed build still require an app update.

The `transitLabels` object controls inbound, outbound and unknown-destination wording on both the web and Roku. Example:

```json
{"inbound":"Inbound → South Station","outbound":"Outbound → {destination}","outboundUnknown":"Outbound"}
```

`alertCrawlPixelsPerSecond` sets the Roku bottom alert crawl speed (40–160, packaged 40 fallback 50, current remote target 50); changing it remotely preserves its scroll position.

The `alertLayout` object controls the official alert screen margins, gaps, title, body, minimum body, eyebrow, and source font sizes within bounded ranges. The app first normalizes whitespace and tries to fit the complete message before adding continuation pages.

The outbound template substitutes the selected train's actual MBTA headsign for `{destination}`; use plain `Outbound` to omit the destination. Both clients refresh the configuration about every five minutes while running, or retain defaults/last valid settings if unavailable. No executable code is downloaded.

## On-device preferences

From Settings → Theme → Screensavers, select Norwood.ma and open **Change screensaver settings**. Use the **Show Dinner Spinner** On/Off selector and press OK to save. The default is on; an off choice stays on that Roku and removes only the Dinner Spinner from its rotation.

## Public installation

The resident-facing installation guide, listing previews, Store poster and thumbnail are at [Norwood.ma/roku.html](https://www.norwood.ma/roku.html). The app is installed through the [Norwood.ma Screensaver Roku Store listing](https://channelstore.roku.com/details/5ab254801494c941af986518459bb887:c95dfb788eaa142444c98c685d986359/norwoodma-screensaver) and then activated in Settings → Theme → Screensavers. The web preview is at `/tv/`.

## Store release artwork and packaging

The three packaged icon sizes and splash images are derived from the website's `assets/norwood-social-preview.png` without cropping its text. Use `roku/images/screensaver-poster-fhd.png` (540 × 405) for the Store listing as well. The full-size splash is letterboxed on navy, with no artificially imposed minimum display time. Roku controls whether splash artwork is shown for a standalone screensaver.

The manifest sets `hidden=1` to suppress an erroneous Home screen app tile while retaining normal screensaver selection. The app remains a standalone screensaver and does not add a prohibited normal app entry point or system-settings redirect. Store description and installation instructions should direct viewers to Settings → Theme → Screensavers → Norwood.ma → Set as screensaver.

For an update, sideload the ZIP, use the existing developer signing key in the device's Packager, enter the original packaging password, download the signed .pkg, and upload it to the existing Store listing. Only rekey from the previously published package if the stored Dev ID differs; do not generate a new key for an existing listing.

## Developer-mode install

1. Open the Roku Development Application Installer at the IP shown on your developer-enabled Roku.
2. Upload the screensaver ZIP without extracting it, then select **Install** or **Replace**.
3. On Roku go to **Settings → Theme → Screensavers → Norwood.ma TV** and preview it or set it as the active screensaver. Pressing a remote button exits the screensaver.
4. Use the screensaver debug console on port 8087 if diagnosing runtime issues.

## Build from source

The art is checked in. The Dinner Spinner hub uses the galloping horse silhouette from the cover of the Norwood High School Athletics 2024–2025 handbook, recolored gold for readability. To regenerate it after a photo or map change, run `python roku/build-art.py` from the repo root with Python with Pillow and CairoSVG, Node.js, and access to Esri’s map tiles. Set `CHROMIUM` to the browser executable if needed.

### Mandatory guarded release process

The canonical native source is the checked-in `roku/` tree. Read `docs/roku-release-ledger.md` before changing anything. The exact current candidate is synchronized here; see the release ledger. Check it with:

```sh
python roku/build-release.py
python roku/build-release.py --check-zip /path/to/recorded-candidate.zip
```

Start from a passing, current checkout. Verify highest allocated version (ledger, package archives and Roku dashboard). Edit only the requested feature, increment the manifest, and synchronize any intentionally changed offline settings with current owner settings. Use the guard, with an explicit list of changed package paths and modified BrightScript routines (not wildcards). Example for an intended change in one routine:

```sh
python roku/build-release.py --next --allow-file components/Slides.brs --allow-routine components/Slides.brs:renderweather --output /path/to/new-candidate.zip
```

The example routine and output must be replaced with the actual requested changes. The manifest change is implicit; new/removed files and routines must also be explicit. The guard checks the precise file/routine diff and required baseline behavior. Inspect the diff and run the regression checklist in the ledger; perform a physical Roku test before store submission. For the accepted candidate, regenerate the lock from the exact source and verified ZIP (using the builder's `source_files`, `functions`, `version`, `digest` helpers) and commit it with source and updated ledger before providing the download. Record the ZIP SHA-256. Never overwrite a numbered ZIP with different bytes or retry with broad allowances to bypass a failure. Keep previous ZIPs available for recovery. A new higher version is needed for a deliberate rollback.

The archive root contains `manifest`, `source/`, `components/`, `images/`, and `data/`. The existing `export-layout.js` remains an independent browser layout experiment.
