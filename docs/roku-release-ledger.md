# Norwood.ma TV – Roku release ledger

## Current candidate: 2.13.00044 (2026-12-30 Eastern)
- File: `norwood-roku-v2.13.44-failover.zip`
- SHA-256: `1aeb4b860ca80ab89515a06fc857d56e1de3982c46445d1bb68f7d659935f1c0`
- Parent: canonical 2.13.00043; exact uploaded archive and prior baseline verified.
- Owner direction: Norwood.ma always primary; per-file GitHub raw main-branch failover only on unsuccessful or unusable website response. No DigitalCatharsis dependency; GitHub Pages custom-domain redirect avoided. Refreshes retry the primary. Independent live feeds keep their direct URLs.
- Expire community fetches after 10 minutes, news/events/fundraisers after 30 minutes of failed refreshes, and weather/transit per the existing source-specific freshness bounds. Date and alert expiration checks retained. Omit stale slides, use approved bundled photographs and the bouncing station when data is unavailable; continue retrying while offline. Failed remote photo loads fall back to local photos. No persistent civic/news cache is written.
- Guarded delta and archive/source CRC and hash checks passed. No change to weather panel geometry, QR assets or bounce physics. Actual external URL access from a Roku, compile/playback, signing and Store dashboard version/approval not verified.

## Previous candidate: 2.13.00043 (2026-12-23 Eastern)
- File: `norwood-roku-v2.13.43-river-alerts.zip`
- SHA-256: `b02a0af74460724a0bb8da59303571a129e7475865a4c1cb10601b887c997a60`
- Parent: canonical 2.13.00041. Intermediate 42 was built locally (river graph only) but not delivered; 43 adds the owner's immediately subsequent centered-dot alert crawl separators. Do not reuse 42.
- Changes only: correct 8-ft USGS action-stage reference line on the graph's actual height scale, daily local-midnight time ticks, explicit Steady/Rising/Falling trend or unavailable when data is stale/insufficient; centered dot separators in Roku crawl; version metadata. Weather panel division and all assets untouched. USGS 01105000 is near Pleasant Street Bridge; action stage 8 ft, minor flood stage 9 ft.
- Guard, CRC, source/ZIP checks passed (57 files, 111 routines). Chart geometry checked below/above/crossing action stage and DST daily tick positioning. Physical Roku font/rendering, signing and Store approval not confirmed.

## Previous candidate: 2.13.00041 (2026-12-23 Eastern)
- File: `norwood-roku-v2.13.41-weather-layout.zip`
- SHA-256: `2b9e0b48341c9cd7aa8de7859773a54002b53c9e2bdda51bfe23565df0e0d1ca`
- Parent: 2.13.00040. Owner explicitly corrected the weather interpretation: restore 33's large forecast tiles and single divided horizontal lower panel with Sun & Moon on the left and river readings/chart on the right. Retain sunrise and sunset icons, header unchanged, real data/stale labeling and same slide duration. The 38 stacked interpretation was an assistant error, not an owner change. Only weather rendering/chart geometry, diagnostic version strings, manifest and bundled 65 px/s crawl default changed.
- Guard passed all 57 package files and 111 routines; separate same-row/divider/icon guard rejected simulated 40 layout even with changed hashes. Native playback/Store signing still pending.

## Previous candidate: 2.13.00040 (2026-12-23 Eastern)
- File: `norwood-roku-v2.13.40-audited-release.zip`
- SHA-256: `757709b6c11137d9f4854d12504e388d9a33969b435eefbe49c67d7aec153a0b`
- Parent: 2.13.00039. Only changes: build number, two diagnostic log version strings, bundled alert crawl speed 80 → 50 px/s to match live owner settings. No other routines/assets changed; 57 package files, 111 BrightScript routines. Guarded build, ZIP CRC, exact source/ZIP and new baseline checks passed.
- Highest candidate in repository and saved package inventory was 39; dashboard not independently checked. Physical Roku sideload, signing and Store review not yet confirmed.

## Previous candidate: 2.13.00039 (2026-12-23 Eastern)
- File: `norwood-roku-v2.13.39-weather-icons.zip`
- SHA-256: `e992509e143f4eddc95e1034f283e1fe7941ac86d73d940886375eeae2d0ef36`
- Parent: 2.13.00038 audited. Only sunrise/sunset icons and their weather-slide placement added; header unchanged (current conditions and time only). All 55 existing package files retained.
- Status: archive and source checks passed; physical Roku sideload and Store review not yet confirmed.

## Release controls (established 2026-12-23)
- Read the [timestamp-ordered user-request reconciliation](screensaver-request-audit-2026-12-23.md) before changing screensaver behavior; platform-specific later requests supersede prior ones only within that scope. The automatic GitHub Actions baseline check passed.
- Root cause: native source in `roku/` remained at 2.13.00033 while separately exported candidate ZIPs advanced to 39. The earlier QR-only export started from 25 and reused 26, thereby discarding intervening changes. The canonical packaged files now match 39 byte-for-byte; do not substitute an older package.
- `roku/release-baseline.json` records every packaged file and BrightScript routine SHA-256; `roku/build-release.py` rejects a different version, omitted assets, stale/replaced files or unapproved changed routines. The guarded builder is required for all future release ZIPs.
- Bounce: wall reflection reverses only the velocity normal to the wall; object impacts exchange only the normal velocity while preserving tangential motion. The 39 routines match 33 exactly, including the 27 collision improvement. Older 23–26 had the full reversal. No change to bounce physics was made in 39.
- Remote configuration is independent from the archived binary: current site target is 50 px/s; the exact 39 archive has 80 px/s fallback. Version 40 now matches the live setting (50 px/s) without rewriting 39.

## Previous candidate: 2.13.00038 (2026-12-23 Eastern)
- File: `norwood-roku-v2.13.38-audited.zip`
- SHA-256: `7ea266ec49c400fe5119e51bcd3722a117fa7ed422eb2c741e64efbf7aef6a3d`
- Parent: 2.13.00037 consolidated; the store-ready baseline was 2.13.00033.
- Status: archive and source/fixture checks passed; physical Roku sideload and Store review not yet confirmed.
- Going forward: start from the greatest manifest build_version in this ledger and verify the greatest version in the Roku Developer Dashboard and outstanding packages before allocating the next number. Never reuse a build number for different content. A rollback of source still requires a new, higher build number for an update. Retain the preceding package.

## Chronology checked
- 20–24: yellow bottom footer, closer transit map and rail direction arrows, bounce isolated from alert crawl, numeric feed safeguards.
- 25–26 (photo exclusions): remote configuration, Coakley framing and Highland Cemetery exclusion.
- 27–28: remote screens and background rotation, astronomy/ISS and day/night weather, consolidated screens.
- 29–31: remote transit labels, compact full-width alert layouts, 80 px/s crawl.
- 32–33: store artwork/splash, hidden Home icon setting. Attached 33 matches the archived ZIP byte-for-byte.
- A separate QR-only build mistakenly reused 26 from the 25 baseline after 33; do not use either 26 as a release base.
- 34–37: merged QR/branding with 33, corrected weather hazard end times, Hey pagination, thinner remote-configurable crawl, far-right photo credit.
- 38: restored compact forecast → sunrise/sunset/moon strip → Neponset River order on one slide, live weather body refresh, late-arriving Hey feed queue refresh, official-alert QR caption.

## Owner-controlled settings and regression checklist
Verify the active `tv/roku-settings.json` against packaged defaults, not just the defaults.
- QR/logo remote URLs and bundled offline fallback; verify scanning both footer and station QR.
- Official alert: full-width yellow background, safe text margins, continuation pages, official hazard end time, "Scan for more info:" beside QR.
- Compact bottom crawl: 48 px default, 32 px font, 65 px/s live owner target (raised from 50 on Dec 23 after viewing feedback); packaged 41 fallback 65 (40 fallback 50; 39 fallback 80); absent on station and official alert detail slide; no animation freeze.
- Weather: centered header with actual sunrise/sunset-based day/night icon; five-day forecast over ONE divided horizontal lower panel (Sun & Moon on left, Neponset River readings/chart on right), with distinct sunrise/sunset icons; use real-feed dates and leave unavailable values labeled; one normal 20-second weather slide.
- Hey: every active deduplicated community notice, school and trash notice, overnight parking, eligible meetings until one hour after start, grouped ISS passes; paginate all and verify delayed-feed updates.
- Events: seven-day Roku horizon, 16 per page maximum, preserve date groups where possible; distinguish regional events.
- Transit: closer map, all three stations, route lines and directional arrows, prewarmed predictions/schedules, outbound destination labels, numeric-safe missing values.
- Photos: full-screen, Frank-only selection, excluded Highland Cemetery image, remotely configured framing, title left and photo credit right (or below), alert footer only when active.
- Station: clock, logo and QR independently bounce, alert hidden, remote speeds/durations/visibility; photo and trivia rotation retained.
- Dinner Spinner: clearly labeled On/Off setting default-on, Back returns; store splash/artwork and hidden Home icon retained.

Run an actual Roku cold-start cycle and settings/back test, with active alert, before creating a signed Store package. Static checks are not a substitute for on-device testing.
