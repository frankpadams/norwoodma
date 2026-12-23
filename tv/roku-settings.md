# Roku remote configuration

Edit `tv/roku-settings.json` in the Norwood.ma repository. Roku 2.13.25 and later read that source file from GitHub during the normal town-feed refresh (approximately every five minutes while non-station slides are running). Changes apply when the next relevant slide or rotation is created, not necessarily immediately. This is an owner-controlled file; no viewer-facing setting has been added.

- `slideSeconds`: seconds for each slide type (5–120 seconds; alerts at least 20). Events use `eventPageSeconds`.
- `slideEnabled`: enable or omit ordinary slide types. Emergency alerts and the station/bounce slide are always eligible. The Roku's personal Dinner Spinner preference still takes precedence.
- `photoEverySeconds`, `photoEverySlides`: insert an eligible photo when either threshold is reached.
- `photoCreditStyle`: `shadow`, `plain`, or `panel`. `photoTitleEnabled`, `photoCreditEnabled`, `photoCreditPosition` (`top` or `bottom`) control captions.
- `photoFraming`: per-photo ID from `data/hero-photos-data.js`. Supply the original pixel `width` and `height`, and horizontal/vertical alignment `x` and `y` (0–100). 50 centers the photo; 100 keeps the right/bottom edge visible. Unlisted photos keep the normal center crop. No separate image is required.
- `excludedPhotoIds`: photo IDs from `data/hero-photos-data.js` to omit from standalone Roku photography. An empty list allows all otherwise eligible photos.
- `excludedBackgroundPhotoIds`: IDs of bundled background photos to skip in the rotation. An empty list allows all seven; excluding all seven uses the plain navy background. Bundled IDs: `frank-town-common-event`, `frank-norwood-sky`, `frank-colonial-muster`, `frank-rainbow-washington-st`, `frank-town-seal-window`, `frank-norwood-high-night`, `frank-town-common-gazebo-september`. Both exclusion lists require Roku 2.13.26 or later; the Highland Cemetery Northern Lights photo is excluded by default.
- Existing event horizon, event max rows, station clock/motion, and transit settings remain supported.

The bundled defaults allow offline operation. Keep the older `data/roku-tv-settings.json` file for earlier Roku versions. Native layout, new features, bundled basemaps, and crash fixes still require a new package.
