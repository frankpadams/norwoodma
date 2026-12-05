# v2.4.0 — Monthly liquor-license refresh

Released December 5, 2026.

- The Super Map liquor-license layer now reads a maintained data snapshot instead of a list embedded in the map script.
- A GitHub Actions workflow downloads the Massachusetts ABCC active retail-license spreadsheet monthly, validates the workbook and Norwood record count, and publishes the refreshed snapshot.
- The layer displays the snapshot's last checked date and current on-/off-premises counts. Approximate locations are still geocoded on demand.

The ABCC source does not include violation history. Marker positions are approximate, and the official ABCC record should be checked for current license status.
