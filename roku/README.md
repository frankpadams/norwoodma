# Norwood.ma TV for Roku

This standalone SceneGraph screensaver follows the Norwood.ma TV rotation. The 1920 × 1080 background art comes from the website’s TV stylesheet, approved branding, QR code, and rainbow photograph. Roku renders the live content above those backgrounds.

The screensaver reads the existing Norwood.ma files directly for headlines, civic events, current fundraisers, photography, trivia, the Dinner Spinner, and local emergency alerts. It also reads MBTA predictions, schedules, vehicle positions and alerts, TomTom traffic, National Weather Service forecasts and emergency alerts, and USGS river readings. Open-Meteo supplies weather when the NWS forecast or observation is unavailable. The on-screen clock uses Eastern time.

Related slides stay together. Photo and trivia selections cycle through their respective pools before repeating. The Dinner Spinner picks automatically from the site’s eligible Norwood restaurants and avoids repeats within a session while eligible choices remain. TV news uses a publisher allowlist and filters disclosed sponsorship, promotions, editorials, and recurring opinion columns. Hey, Norwood! uses the homepage parking notice and qualifying civic meetings from the same notice feed, removes duplicates, and drops meetings one hour after their start.

A new emergency appears on the Timely Alerts slide and scrolls in the footer until it expires or the feed becomes stale. AMBER and other child-abduction notices are displayed when present in the connected feeds. The screensaver consumes active NWS point alerts and Norwood.ma’s local alert feed. Automatic IPAWS ingestion would require a separate authorized feed connection.

## Developer-mode install

1. Open the Roku Development Application Installer at the IP shown on your developer-enabled Roku.
2. Upload the screensaver ZIP without extracting it, then select **Install** or **Replace**.
3. On Roku go to **Settings → Theme → Screensavers → Norwood.ma TV** and preview it or set it as the active screensaver. Pressing a remote button exits the screensaver.
4. Use the screensaver debug console on port 8087 if diagnosing runtime issues.

## Build from source

The art is checked in. To regenerate it after a website design change, run `python roku/build-art.py` from the repo root with Python with Pillow and CairoSVG, Node.js, Chromium, and access to Esri’s map tiles. Set `CHROMIUM` to the browser executable if needed.

To build the installable ZIP from the repo root:

```sh
cd roku
zip -r ../norwood-tv-screensaver.zip manifest source components images data
```

The archive’s root must contain `manifest`, `source/`, and `components/`. The existing `export-layout.js` remains an independent browser layout experiment.
