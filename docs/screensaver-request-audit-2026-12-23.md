# Screensaver request reconciliation — December 20–23, 2026 (Eastern)
 
This records the user's intended behavior, not a newly redesigned interface. The dates below are America/New_York (UTC−5 in December), converted from retrieved conversation timestamps. The context search supplies relevant extracts, not a complete raw chat export. The audited candidate was 2.13.00039; 2.13.00040 is its guarded successor with the bundled crawl default synchronized to 50 px/s. The exact current source is on main. The guard validates 57 package files and 111 BrightScript routines. Physical Roku/desktop testing and Store review are separate.

| Eastern time (approximate minute) | User request / later decision | Current implementation or status |
|---|---|---|
| Dec 19, 8:18 PM (just before the window) | Thicken and darken the town boundary. | Roku map artwork retained; six-pixel dark-navy boundary, then closer zoom. |
| Dec 21, 1:21–1:26 PM | /tv headline/events correction only; persistent weather/flood alerts yellow. | Do not apply web-only layout changes to Roku automatically; /tv banner retained. |
| Dec 21, 2:07 PM | Both clients: no more than 16 events per page, preserve whole dates where possible. | Roku calendar cap and date grouping, web adaptive page cap and grouping. |
| Dec 21, 2:17 PM | Maximize owner-side remote changes without a new app. | Site-controlled settings for timings, enable/order, custom slides, imagery/exclusions, framing, typography/layout supported by native renderer, transit labels, alerts, station motion/clock and branding. Native routines and minimum offline fallback still required. |
| Dec 21, 8:28–8:51 PM | Yellow alert caused bounce freeze; settings page not an install-instructions splash, clear Dinner Spinner selector, Back exits. Later: remove alert from bounce page. | Native on/off selector, default on, Back exits, alert animation isolated from bounce; no alert there. On-device test pending. |
| Dec 22, 12:36–12:52 PM | Mac/Windows/Roku screensaver page with collapsed platforms, beta access limited/password protected. | Collapsed details panels and private, warning-labeled beta access instructions in screensavers.html. Actual password-gated downloads not configured; Windows real-device test outstanding. |
| Dec 22, 5:37–5:39 PM | Roku freezing had followed scrolling alert bar; causation uncertain. Windows beta with significant warning. | Do not assert freeze fixed on hardware. Windows warning present. |
| Dec 22, 8:42–8:48 PM | Roku yellow bottom alert (not top); later one-week events, 16/page; full-screen photos without regular header but active footer; moving clock. | Roku eventDays=7, web override=14; photo and station layout special cases; clock participates in bounce. |
| Dec 22, 8:51 PM | Zoom transit in; route lines, train direction like buses; whole town no longer required, keep three stations. | 2.13.21 artwork and route arrows carried forward unchanged; labels remotely editable. |
| Dec 22, 10:18–10:25 PM | Clock, logo and QR bounce off one another; numeric feed crash seen in log. | Numeric conversion/invalid-value checks retained; three independent bodies. |
| Dec 22, 10:40–10:44 PM | Coakley photo show more bottom without new build; remove poor Highland Cemetery northern lights photo from photo/background rotation. | Remote framing and exclusion settings present. |
| Dec 22, 10:51–10:53 PM | Holiday trash/recycling changes in Hey Norwood; school notices; astronomy on weather page with no extra slide/time; ISS notice with spelled-out name, description and grouped passes. | Shared community feed; Roku active notice pagination, dated notices, grouped ISS; no fictional pass if none in feed. |
| Dec 22, 11:07 PM | Forecast first; then discussed divided lower astronomy/river row. | This was the intended layout. The later assistant's interpretation as vertically stacked rows was incorrect; owner explicitly reconfirmed the shared divided panel on Dec 23. |
| Dec 22, 11:10–11:13 PM | Bounce deflects instead of retracing; use spaces in times (7:30 PM, 4 PM); all eligible Frank Adams hero photos, not only old bundled subset. | Normal-axis velocity exchange and retention of tangential velocity; clock/time formatting; remote photo pools and fallback. |
| Dec 22, 11:24–11:28 PM | NCM needs discussion; no separate promo slide; keep bounce with rounded elements; remove redundant website footer text from /tv. | No new NCM or static promotional slide. Rounded badge artwork; /tv no redundant site text. |
| Dec 22, 11:43 PM | Weather centered between logo and clock. | Roku center calculated using measured clock width; solid header. |
| Dec 22, 11:59 PM–Dec 23, 12:05 AM | Roku alert like /tv; thinner yellow band; stale USGS river reading instead of unavailable; don't let background extend behind header. | Yellow detailed alert, compact bottom crawl; stale reading shown and marked; navy header. |
| Dec 23, 12:17–12:27 AM | Compact official alert spacing/line breaks; smoother, readable adjustable crawl. | Width/insets, fitted text, pagination; initial 80 px/s later explicitly reduced to 50. |
| Dec 23, 12:32 AM onward | Social-preview store art; separate Home tile unnecessary; retain screensaver settings route. | Signed retail package not created here; icons/splash and hidden=1 retained. |
| Dec 23, 7:20 PM onward | Static directly encoded, branded rounded QR replacing paid third-party service; /tv and Roku; keep in repo and maximize remote configurability. | Branded QR on site and Roku remote URLs plus fallback; current live site verified earlier. |
| Dec 23, 7:39–7:54 PM | Do not lose prior fixes; official full-width yellow box, all Hey notices, smaller crawl, credits under title or far right, sunrise/sunset/moon and river on one divided horizontal lower panel (clarified later); scan caption next to alert QR; no sunrise/sunset in header, distinct icons on weather page. | Candidate 39 retains all these native changes; far-right credits default, below option; official detail caption “Scan for more info:”; source/header checks passed. |
| Dec 23, ~7:59 PM | /tv text easy to read; Roku bottom crawl slower. | Remote site value 50 px/s verified live; 39 archived offline fallback remains 80; 40 uses 50; 41 uses the later confirmed 65. |
| Dec 23, ~8:03 PM | Reaffirm angled bounces, not reversed paths. | Exact 39 collision routines match 33; revised behavior originally introduced in 27. Head-on contacts may naturally reverse. |
 
## Native candidate vs actual acceptance
- Checked source and exact archived candidate, with no new native release allocated during this reconciliation. The regression guard rejects old ZIPs and unintended routine/file change; the repository workflow has completed successfully.
- Live settings now serve 50 px/s, 48px bar, 32px font, 7-day Roku and 14-day web horizon. Installed Roku versions earlier than 31 do not support the adjustable crawl.
- Native design cannot be entirely remote: supported data and layouts can be adjusted through site config; new executable rendering/physics and Store metadata need a new native build. Keep required fallback art and code rather than download executable code.
- Real Roku playback, freeze behavior, QR scanning from the television, older model performance, and Roku's signed Store package/approval remain unverified. Do not label 39 or 40 store-approved. A signed package needs the owner's Roku developer key.
- Feed-dependent content (at least six qualifying recent news items when available, actual ISS sightings, current NOAA/MBTA/USGS responses) cannot be guaranteed if legitimate source data is absent. Do not fabricate notices or readings.

## Other-platform follow-ups (do not silently reinterpret a Roku request)
- /tv currently has the earlier divided lower weather layout; the earlier divided layout is also the owner's confirmed Roku layout. Candidate 41 restores that arrangement with sunrise/sunset icons. Browser Mac/Windows wrappers load /tv.
- /tv's CAP message expiry vs. actual hazard end discrepancy was corrected in the repository on Dec 23 (commits 9a4707a and 55a7550), with fixture and JS syntax checks passed. Web scroll/look unchanged; production deployment to be checked.
- Mac/Windows beta downloads are not yet password-gated; page explicitly restricts access to approved testers and provides prominent warnings. Real Windows testing, macOS multi-display/security behavior and any signing/notarization remain separate work. No secret should be committed to the public repo.
- NCM/promo slide is explicitly deferred, not an omitted approved feature.

Continue using the timestamped requirements here and the release ledger. Later explicit owner decisions override earlier requests for the same platform and feature; earlier requests remain in force for everything else.

## Later clarification — Dec 23, approximately 8:38 PM Eastern
- Owner: “i wanted sunrie, sunset, and moon phase on same horizontal section as the neponset river. seperated but in the same space generally. you had already solved this. why are we reverting”
- This explicitly supersedes the assistant's erroneous stacked-row interpretation in 38–40. The 33 layout was already correct. 41 restores its geometry; the sunrise/sunset icons and modern fitted text and live-refresh logic stay intact. The automated guard now rejects a stacked arrangement. Do not alter the panel without a further explicit request.

## Later Dec 23 refinement
- Owner requested subtle daily time hashes on the river chart, asked whether it was at Prospect Street (USGS 01105000 is approximately 200 ft upstream from Pleasant Street Bridge), requested the 8-ft alert height and Steady/Rising/Falling trend, then centered dots instead of vertical lines on the alert crawl. Official USGS stages: 8 ft action, 9 ft minor flood. See https://waterdata.usgs.gov/ma/nwis/uv/?site_no=01105000 and https://pubs.usgs.gov/wdr/wdr-ma-ri-03-1/pdf/part2.pdf#page=89.
- 43 implements these refinements only; no change to the confirmed side-by-side weather panel or 65 px/s crawl speed. Stale or insufficient observations do not imply a current trend. The 42 local intermediate was not delivered; its version must not be reused.
