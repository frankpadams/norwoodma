# Norwood.ma TV configuration

Edit `tv/roku-settings.json` on Norwood.ma. Both the Roku 2.13.27+ and web renderer fetch the file automatically. Changes apply as the next slide cycle is constructed; no user interaction or executable remote code is required. Browser and Roku presentation are independently rendered.

- `slideEnabled`, `slideSeconds`: existing screen switches and durations. Official alerts are not disableable.
- `slideOrder`: ordered keys (weather, transit, hey, events, news, giving, trivia, dinner, station; use custom:ID for custom screens). Unlisted screens follow. Alerts are inserted when active; photo cadence remains separate.
- `web`: browser-only overrides, e.g. eventDays: 14.
- `eventDays`, `eventPageSeconds`, `eventMaxRows`: event layout. 16 is the upper limit.
- `excludedPhotoIds`, `excludedBackgroundPhotoIds`: independent photo exclusions; checked against hero photo IDs. All eligible Frank Adams photos enter the rotation automatically.
- `photoFraming`, `photoTitleEnabled`, `photoCreditEnabled`, `photoCreditPosition`, `photoCreditStyle`: photo presentation.
- `stationMotionPercent`, `stationClockEnabled`: bounce screen controls.
- `customSlides`: list of reusable data-only screens; an empty array creates none. Example entry:
  
  ```json
  {"id":"winter-reminder","template":"announcement","title":"Winter parking","text":"Check local parking rules before leaving your car overnight.","footer":"Norwood.ma","seconds":18,"startDate":"2026-12-23","endDate":"2027-01-05","enabled":true}
  ```

  Templates: announcement/information (text), image (HTTPS or site-relative image), list/statistics (items with title/detail, up to 8 per slide). Optional eyebrow/footer, platform (`web` or `roku` or omit for both), date range inclusive. Use another screen for additional rows. Images should be reasonably sized. Do not insert HTML or scripts.

`data/tv-holidays.json` is the approved local holiday delay registry; add confirmed dates and expire them after the rescheduled collection. The site's existing refresh workflow generates `data/tv-community.json` with active notices, sunrise/sunset, moon phase and qualifying ISS passes. When the ISS data source fails, the system does not invent passes. Weather visibility is always conditional.

NCM programming and donation content are intentionally not integrated pending permission.
