# Norwood.ma v2.3.13

Released December 2, 2026.

- Fixed a JavaScript syntax error that prevented the gas-price page from rendering station rows.
- Changed the map link to a slim button.
- Made the gas-price page and Super Map consume one shared station inventory and price dataset.
- Scheduled GitHub Actions refreshes twice daily. Each run checks Google Places, GasWiser, GasDip, GasBuddy and Costco pages, then keeps the newest acceptable report per fuel grade.
- Added GasDip reports with the source-provided relative age and kept older prices visible with clear age labels.
- Added Hey Norwood deduplication so duplicate notices for the same item and start time appear only once.
- Source coverage can still vary by station and fuel grade; missing reports remain visible as gaps, and older known prices retain their source age.
