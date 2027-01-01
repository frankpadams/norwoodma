# Norwood.ma v2.8.0

Norwood.ma is an independent community information site for Norwood, Massachusetts. It combines local events, news, civic information, directories, maps, transit, weather, recreation, calendars, search, and practical resident resources in one mobile-friendly site.

**Production:** https://www.norwood.ma  
**Status:** stable 2.x series
**Current release:** v2.8.0 — comprehensive site content search, direct news results and expanded results browsing.
**Canonical release policy:** `VERSIONING.md`

> Norwood.ma is independent and is not the Town of Norwood government website. Where appropriate, the site links residents to authoritative Town, school, transit, library, organization, and publisher sources.

## Current architecture

### Roku screensaver
- `roku.html` introduces the published Norwood.ma Screensaver with two-stage installation and activation instructions, the direct Roku Store listing, listing artwork, the installed screensaver thumbnail, and five clearly labeled listing previews. It is linked from Discover, site search, the sitemap and the homepage's Hey, Norwood! notices. The browser experience remains at `/tv/`; privacy and terms remain at `/tv/privacy-and-terms.html`.
- Native releases are built only from the canonical `roku/` source using `roku/build-release.py`, the file/routine hash lock and `docs/roku-release-ledger.md`. The Roku regression-guard workflow checks the canonical baseline on relevant changes; existing owner-controlled presentation settings are changed remotely in `tv/roku-settings.json`, not by creating a new native release.

### Events and calendars
- Current and upcoming fundraisers are rendered daily by `.github/workflows/refresh-fundraisers.yml` from the shared calendar and `data/fundraisers-curated.json`. See `FUNDRAISERS.md` for the hybrid discovery and publication workflow.
- `data/events.json` / `data/events-data.js` are the shared generated event dataset used by What's Happening and related event experiences.
- Event ingestion is source-driven, normalized, deduplicated, and expiration-aware. Date-only calendar headings and private library room bookings are rejected; individually scheduled private music lessons remain in the recreation program guide rather than being expanded into public daily events. MyRec date/time cells are stripped of their schedule prefix before displaying a venue.
- Event suggestions arrive through the Contact page and are reviewed, verified, and added to the shared event pipeline as documented in `EVENT-SUBMISSION-SYSTEM.md`.
- The default combined calendar includes curated public community events and scheduled occurrences for multi-session Norwood Recreation programs. Recreation sessions are grouped into one expandable listing per date; one-time events remain separate. Calendar selection and subscriptions remain available for visitors who want a narrower or personalized view.
- Selectable calendars include official/community sources and topic-specific feeds where dependable ingestion is available.
- Daily event priorities are governed by `EVENT-PRIORITIZATION.md` and enforced by the shared `event-agenda.js` comparator for the full calendar. Local election events lead; religious events remain included at the bottom of the local tiers, including events held at churches and events organized by or held at the Knights of Columbus. Ties sort by start time, with untimed events last.
- Regional events are maintained separately from the core Norwood calendar. Curated nearby/regional events may be included when they are reasonably relevant to Norwood residents, with municipality clearly identified and placed after the local tiers each day on the full calendar.
- Recurring/annual event discovery begins up to six months ahead so major community events can be found before the immediate event window.
- Monthly discovery sweeps explicitly cover Health Department, Recreation, and individual school sources in addition to normal recurring ingestion.
- Public 5K/run/walk and similar community events are valid discovery targets.
- One-time public events should not be displaced by routine multi-week session occurrences.

### News
- Official Facebook and Instagram posts embedded on the Town homepage are collected daily by `.github/workflows/town-social.yml` and rendered as dated posts on `town-updates.html`. The reader discovers the public embed feed IDs from the Town homepage, merges matching cross-network posts and retains the last available posts during source failures. Details are in `NEWS-SOURCES.md`.
- The News page displays a single headline feed beside the local source directory. On narrow screens, the directory follows the feed.
- News is aggregated from local/official and regional sources under the policy in `NEWS-SOURCES.md`.
- Developing Norwood incidents covered by several outlets appear as one card with the official update and links to distinct reporting; software download/install pages are excluded from news.
- The system favors current, materially Norwood-related reporting; rejects stale, undated, promotional, obituary, and low-value single-game material; and deduplicates substantially identical coverage.
- Google News is a discovery mechanism, not a publisher or preferred source.
- Weekly Norwood Community Media newscasts come from the official series archive and appear by episode date on the News page.
- News and event refreshes are automated; ordinary generated-content refreshes are not software releases.

### Business directory
- `data/businesses-data.js` maintains business listings; keep existing rows in place when appending so stable business IDs remain unchanged.
- `businesses.js` combines the maintained business data with `data/restaurants-data.js` for directory browsing and search. Matching names and food listings at the same normalized address are deduplicated. Restaurant changes therefore reach the directory through the existing food dataset.
- Every business receives a browsing category. Unmatched classifications remain accessible in Other Local Services.
- City names are inferred only at the end of an address. Street names such as Walpole Street and Norwood Park South must not establish locality. Preserve explicit neighboring towns and omit map links when no specific address is verified.
- Search matches names, categories and streets across the directory. The directory shows categories beside results on desktop and behind a Categories button on mobile. Results start at 20, with 50 and 100 available and additional listings loaded on request. Category pages link to the existing contact form with an editable business suggestion that identifies the selected category. The dedicated Food & Drink directory and Dinner Spinner remain linked alongside the food listings.

### Search
- Public-page content search supplements the curated index with an automatically generated index of public sitemap and navigation pages, real headings, text passages, additional terms from long pages and direct section links. The index is loaded only on search interaction and rebuilt on page changes plus a daily scheduled catch-up; see `SEARCH.md`.
- Search includes individual current news-feed headlines and existing summaries, current recreation programs, and the dedicated jobs, fundraising, games and screensaver pages. The homepage dropdown remains limited to 12 regular results; the full search starts with 30 and can reveal more.
- Site search loads government guide sections directly from the maintained HTML when search is used, including department and board descriptions, membership, contacts, documents and FAQs. Results link to and open the matching section.
- Search is comprehensive but intentionally ranked: Norwood.ma standalone/topic pages first, authoritative Town/school/utility pages second, and individual records/items after the relevant landing page.
- Search supports synonyms, related terms, spelling tolerance, and source indicators.
- Norwood government, Norwood Light, and Norwood Public Schools results receive source-specific indicators; event results receive an event/calendar indicator.
- Directory/category landing pages should rank before individual businesses/resources when the query names the category.

### Directories, resources, and maps
- Assessment owner search groups matching owner names with indented addresses, queries MassGIS only when asked, and shows a loading cue and an explicit scroll cue only when additional matches extend below the visible results list. The Layer Information panel identifies Vision assessment records, the MassGIS parcel service, and the Registry of Deeds and permit sources used by popup links; it explains that owner searches query MassGIS’s `OWNER1` field on demand.
- Sports & Recreation is the single maintained sports hub. Youth, Adult and Places to Play tabs support direct hash links; sport hashes open the relevant expandable group. Resources and Things to Do lead to this same hub. Compact announcements expire by their local America/New_York date; league registration badges derive from unexpired notices. See `SPORTS-RECREATION.md` for maintenance rules.
- Resource topic listings are generated into `resources.html` from the maintained resource/business data using `node scripts/generate-resource-html.cjs`. `scripts/resource-renderer.js` owns the card, category and ordering rules. A GitHub workflow regenerates the page when those inputs change. The resource directory keeps categories beside results on desktop and behind a Categories button on mobile. Browser JavaScript searches the rendered resource cards and applies category filters, with 20, 50, or 100 listings at a time. Category pages link to the contact form with an editable resource suggestion. Without JavaScript, all topic sections are available.
- Local Resources is for nonprofit, civic, public-service, assistance, and community resources; commercial businesses belong in the Business Directory. The resource renderer uses each resource’s provider type or category to identify commercial listings. Descriptions and search tags do not determine whether a provider is commercial.
- Business records may belong to multiple relevant categories. Every record with a usable street address should be mappable.
- Business categories/subcategories should provide a map route so users can compare nearby options.
- Food & Drink is backed by the maintained restaurant dataset and includes the Dinner Spinner.
- Parks/trails/recreation pages expose known amenities and mapping.
- Explore Norwood by Map keeps categories and boundary/live overlays together in a layer sidebar, with related precinct, school-district, DeFlock, and trail links below the controls. The town outline is on by default; other overlays are off by default. Search sits between the map and result list. On an ordinary page load the map does not geocode places until the visitor selects a category or searches. The Community resources selector loads the resource and business inventories on expansion and only offers topics with map-place records or actual directory entries. Selecting a topic with directory-only services opens a notice with a direct link to that topic and keeps the link available beneath the map; phone/online and confidential services are never given invented map locations. Small marker clusters fan out when tapped so nearby businesses remain discoverable; duplicate aliases for the same business are omitted from map pins. The property layer searches by address locally or queries public MassGIS parcel records on demand for owner names, grouping matching owners with their property addresses; it does not bulk-load or store owner names, and it shows the source fiscal year. Voting-precinct boundaries use the official MassGIS 2022 wards-and-precincts service. The MassDOT public GeoJSON work-zone feed is no-signup and CC0. A same-origin PHP relay avoids browser cross-origin blocks; the map displays active events near Norwood and refreshes every 60 seconds while enabled. MBTA V3 data provides live 34E bus and Franklin/Foxboro Line train locations, route paths, and Norwood stops; vehicles refresh every 30 seconds while enabled and appear only when reported. The optional liquor-license overlay reads `data/liquor-licenses.json`, refreshed monthly from the Massachusetts ABCC public license search by `.github/workflows/refresh-liquor-licenses.yml`. Existing premises addresses are retained by matching license numbers; an unrecognized license is held back safely until its address is added from a municipal record. It shows on- and off-premises licenses with approximate geocoded locations, displays its last checked date, and does not include violation history. The optional aircraft layer uses ADSB.lol data (ODbL 1.0). When a recent report appears within 15 nautical miles of Norwood, it displays current/recent aircraft positions across the wider New England area. Positions are clustered at regional zoom, and each marker expires locally at its 180-second position-age deadline even during a shared-feed pause. No extra requests are made for expiry; coverage may be incomplete and this is not a future flight schedule. ALPR locations are community-mapped through OpenStreetMap via DeFlock and may be incomplete. Optional accessibility overlays show wheelchair tags at mapped places and wheelchair-tagged paths, curb details and tactile paving around Norwood. They request tagged OpenStreetMap details from Overpass when enabled, include contextual legends and source information, and may be incomplete; missing tags do not indicate inaccessibility. The optional eBird overlay shows recent public bird observations within 10 miles of Norwood, omits observer names, and refreshes at most every 15 minutes while enabled. Its Worker filters private locations and the layer relies on eBird's sensitive-species controls; the API key is stored as the Cloudflare Worker secret `EBIRD_API_KEY`. The optional Wi-Fi layer combines maintained, publicly documented Norwood visitor locations with supplemental OpenStreetMap tags. It labels free public, customer, paid, and reported access, links maintained markers to their source, and excludes private, residential, and guest-only networks.
- The optional iNaturalist overlays query public observations within 10 miles of Norwood from the prior five years, grouped into plants, fungi, birds, fish, amphibians, reptiles, mammals, insects, arachnids, and mollusks. They omit observer names and photos, show up to the latest 100 records per group, link to the original observation, and refresh only while enabled. iNaturalist geoprivacy is respected; coordinates may be approximate or hidden.
- The optional NOAA/NWS composite radar overlay is in the main layer list, uses the public MRMS base-reflectivity map service, and refreshes while enabled at the source's five-minute update cadence. Its legend appears directly under the map when the radar is enabled, showing dBZ reflectivity and plain-language intensity ranges; reflectivity is a returned-energy measure, not a direct rainfall amount.
- The optional USGS stream-gauge overlay shows the Neponset River gauges at Norwood and Greenlodge Street near Canton, with station-specific gage height and streamflow readings, timestamps, approval status, and direct station links. Readings are refreshed every 15 minutes while enabled; stale or unavailable values are labeled. Gage heights use each station's own datum and must not be directly compared between stations.
- How Do I provides task-oriented resident guidance and links to authoritative departments/services.

- The optional Town-owned land layer uses the [official Norwood MassGIS parcel download](https://www.mass.gov/info-details/massgis-data-property-tax-parcels#downloads). The monthly workflow joins assessor ownership to fee/tax polygons by `LOC_ID`, checks known public and private controls, and retains the last good snapshot on failure. The map displays the assessment fiscal year; boundaries and ownership labels do not establish legal title or public access.

### Civic information and alerts
- The homepage groups remaining same-day International Space Station predictions into one compact Hey Norwood notice with a monochrome satellite icon, local sighting times and a More info dialog. The dialog shows each pass’s directions, duration, maximum elevation, forecast cloud cover when available and official NASA links. It uses the existing shared community feed and freshness limit; completed passes disappear at their predicted end. TV and Roku presentation remain unchanged.
- Hey Norwood notice icons use a consistent monochrome SVG outline treatment, including dynamically added municipal notices. The browser `/tv/` feed loads the current shared events JSON plus civic and curated regional listings, paginates a 14-day public-event horizon, and labels out-of-town events. Weather and river alerts use a persistent yellow banner while active; expanded source information can also appear in the slide rotation.
- Time-sensitive alerts are reserved for genuinely time-sensitive local information such as severe weather, major transit disruption/presence, emergency alerts, elections, major public meetings, and specially identified civic sessions.
- Alerts and homepage civic notices are date-sensitive content and should expire or be removed when no longer useful.
- Norwood Community Media schedules/streams are used when a government meeting has a confirmed live broadcast.
- A meeting start time alone never establishes a live telecast. LIVE NOW / Watch Live requires today's NCM channel schedule to identify the same meeting with an explicit live marker; older recordings, rebroadcasts, other programs, missing data, and expired schedule slots cannot confirm it. Unconfirmed meetings keep their official information link.
- Election alerts link to the maintained Norwood.ma elections page (`elections.html`); the news discovery refresh preserves this destination.
- The site clearly distinguishes itself from Town government.

### Transit, weather, and local tools
- Transit includes MBTA commuter rail and Route 34E context, with live information where available.
- Weather uses National Weather Service forecast data plus local radar and the Norwood Airport webcam. On forecast failures, widgets show a labeled cached forecast only while its period is current and the cache is under three hours old; otherwise they offer the forecast link. Network requests time out after eight seconds.
- Transit predictions beyond two hours use estimated clock times with Tomorrow/date labels in Norwood local time. Invalid or expired predictions are excluded.
- The gas-price page and Super Map use the same station inventory and `data/gas-prices.json`. GitHub Actions refreshes Google, GasWiser, GasDip, GasBuddy and Costco sources twice daily, preserves per-grade provenance, prefers recent explicitly dated GasWiser reports over approximate GasDip ages, anchors relative ages to each distinct retrieval rather than dataset regeneration, and excludes unknown or older reports from headline freshness while preserving their last-known values. See `GAS-PRICES.md` for source and matching rules.
- Interactive tools include Norwood Trivia, How Townie Are You?, the Norwood Pizza Passport, Norwood Bar Crawl Bingo, Dinner Spinner, calendar selection/subscription, maps, gas-price information, and other resident-oriented utilities.

### PWA, navigation, and presentation
- Primary interior navigation is Home · What's Happening · News · Explore · Transit · Calendars · Local Resources; the homepage omits redundant Home. The Explore dropdown includes the Games & Shenanigans hub alongside maps, activities, directories, and recreation.
- Mobile navigation uses the hamburger menu; Support Norwood.ma is intentionally kept there rather than promoted into primary desktop navigation.
- The More page (`discover.html`) groups destinations by subject: News & Events; Everyday Living; Government & Participation; Food, Shopping & Services; Activities & Recreation; Getting Around; and Fun & Games. The dedicated Games & Shenanigans hub (`games.html`) collects Norwood Trivia, How Townie Are You?, Norwood Pizza Passport, and Norwood Bar Crawl Bingo. Each category spans the full page width, with compact descriptive links arranged in as many columns as the window comfortably supports. Browse current news/events, everyday living, transport, food/services, activities, games, civic participation, device access, then site information. Site search sits above the groups; links use the maintained destination pages rather than retired previews. Maintain coverage of every public destination page here, including topic-specific restaurant guides and public detail guides. Exclude error pages, redirects, empty files, admin pages and development/review previews; audit both the root HTML inventory and sitemap when changing coverage.
- Approved blue/gold Norwood.ma branding, favicon/home-screen icon, accessibility controls, and independent-site disclosures are sitewide conventions.
- Interior content pages use a shared compact title treatment: optional category label, consistent title typography, and a short description when useful. Decorative title panels are removed; feature imagery stays separate from the title.
- Asset query-string versions are cache-busters and are separate from the product release number.

## Documentation policy

Documentation records **how Norwood.ma works**, not every ordinary content edit.

A structural or organizational change must be documented when it changes any persistent rule, architecture, workflow, taxonomy, ranking behavior, source strategy, data model, automation, navigation pattern, eligibility rule, or user-facing organization. Examples include changing event priority, adding a new class of monitored sources, creating a regional-events policy, changing search ranking, reorganizing resource/business taxonomy, adding a new calendar subsystem, or changing how alerts expire.

Routine content maintenance normally does **not** require a release note or README entry. Examples include adding/removing one event, deleting an expired notice, correcting one business record, replacing one article, changing a single event's date, or removing an obsolete detail page—unless that individual case also establishes or changes a general rule.

When an individual correction exposes a systemic gap, document the **systemic change**, not the individual item. For example, a missed clinic may lead to “Health Department is now an actively monitored event source”; the permanent documentation should record that monitoring rule rather than preserve the clinic itself as architecture.

See `VERSIONING.md` for the authoritative release/documentation rules.

## Authoritative project documents

- `VERSIONING.md` — product versioning, release procedure, and content-vs-structural documentation rule.
- `DATASET.md` — datasets, source registries, generated-data architecture, and schema notes.
- `EVENT-SUBMISSION-SYSTEM.md` — community submission/moderation/publication pipeline.
- `NEWS-SOURCES.md` — news-source strategy and publication rules.
- `DEVELOPER_TODO.md` — current unfinished work and verification tasks.
- `RECONCILIATION.md` — historical reconciliation record; not the current source of truth.
- `RELEASE-vX.Y.Z.md` — historical release notes for intentional product releases.

## Current stable release

### v2.3.4 — Expandable daily Recreation listings
Released November 26, 2026.

- Includes recurring Norwood Recreation classes and programs in the combined default calendar.
- Groups those scheduled occurrences into one expandable entry per day while keeping one-time event listings separate.
- Keeps calendar selection and subscriptions available as optional filters.

### v2.3.2 — Games & Shenanigans in Explore
Released November 25, 2026.

- Adds the Games & Shenanigans hub to the Explore dropdown so visitors can reach Norwood’s games from the primary navigation.

### v2.3.1 — Certificate artwork and cleaner game pages
Released November 25, 2026.

- Refreshes Pizza Passport and Bar Crawl Bingo certificates with the Town Common photograph and the approved Norwood.ma logo, preserving the navy pin ring, white center, and target detail.
- Removes repeated certificate-attestation explanations and the public-facing venue-source explanation from the game pages while keeping the visit confirmation required to unlock certificates.

### v2.3.0 — Norwood Pizza Passport and Bar Crawl Bingo
Released November 24, 2026.

- Adds two self-guided local games with browser-only progress, accessible interaction, randomized bingo cards, milestone certificates, and download/share/print options.
- Builds the Pizza Passport from the maintained restaurant list, including Mak’s Roast Beef & Pizza; displays current venue details and an advisory for the scheduled Bardo’s trailer.
- Curates Bar Crawl Bingo from the Massachusetts ABCC active on-premises license snapshot and reviewed public-facing venues; excludes member-only and event-only spaces and states the 21+ and no-purchase rules.
- Adds both games to the Games & Shenanigans hub, Discover, and the sitemap.

### v2.1.2 — Compact page titles
Released November 23, 2026.

- Applies a shared, compact title treatment across interior content pages, with consistent label, heading and description spacing.
- Removes the Elections photo hero and duplicate title so the voting information begins sooner.

### v2.1.1 — Mobile navigation reliability
Released November 22, 2026.

- Fixes responsive navigation so screens 760px wide and narrower consistently use the hamburger menu.
- Closes the expanded navigation when the layout changes into the compact mobile mode.

### Earlier releases

### v1.7.1 — Business directory coverage
Released November 10, 2026.

- Adds 18 verified businesses and makes 77 maintained restaurant records searchable from the business directory.
- Adds directory search, repairs missing browsing categories and corrects 64 address strings, including 49 records misclassified by the name Walpole Street.

### v1.7.0 — Daily official social posts
Released November 10, 2026.

- Adds daily collection of the Town homepage’s public Facebook and Instagram embeds, with dated posts on Town Updates and explicit feed failure reporting.
- Updates Get Involved with Town volunteer listings, Recreation contacts, FY2027 senior work-off documents and board position notices.

### v1.6.2 — Weekly newsletter signup
Released November 9, 2026.

- Adds a Substack signup button to homepage Quick Access, between How Townie Are You? and Live Transit.

### Older release history

### v1.6.1 — Community-first event calendar
Released November 6, 2026.

- Applies the permanent nine-tier event ranking independently within each calendar day across the homepage and full calendar.
- Includes public religious events at the bottom and public municipal board and committee meetings ahead of recurring programs.
- Keeps event times inline where space allows and uses compact labels like “9am” and abbreviated dates such as “Jan 24.”

### v1.6.0 — Live work zones and clearer precinct colors
Released November 5, 2026.

- Adds an optional MassDOT work-zone overlay using its public GeoJSON feed; active work zones near Norwood refresh every 60 seconds while enabled.
- Improves precinct fill separation and strengthens boundary outlines.

### v1.5.2 — Voting precinct map styling
Released November 4, 2026.

- Gives each voting precinct a distinct translucent fill and clear outline.
- Keeps precinct names available in map popups.

### v1.5.1 — Compact map category selector
Released November 4, 2026.

- Replaced large map category buttons with compact text rows and checkboxes, matching the Trails selector.
- Kept multi-category filtering and the existing map layers.

### v1.5.0 — Sports & Recreation organization
Released October 27, 2026.

- Added audience tabs, expandable sport groups and compact registration/deadline links.
- Connected Resources, Things to Do and search to the same sports hub.
- Added local-date announcement expiry and direct links that open the matching sport.

### v1.4.4 — Facebook share paste guidance
Released October 27, 2026.

- Added a confirmation popup after the Facebook caption and quiz link are copied and the score graphic is downloaded.
- The popup instructs users to paste the text into a profile post or group, attach the image, then open Facebook.

### v1.4.3 — Facebook score-share caption handling
Released October 27, 2026.

- Removed the unsupported Facebook caption-prefill parameter.
- The Facebook route copies the caption and quiz link and downloads the score graphic for attachment while opening Facebook’s composer.

### v1.4.2 — destination-specific Townie sharing
Released October 27, 2026.

- Facebook, X, Instagram, and Text now open their own destination instead of all opening the system share sheet.
- Facebook’s profile/group choice opens Facebook’s composer; the caption and quiz link are prefilled, and the score graphic is copied or downloaded for attaching.
- Added a separate More apps option for the device share sheet, which shares the score graphic, caption, and quiz link together when supported.
- Updated quiz progress and option-order labels for the final fixed-order question.

### v1.0.2 — event priority and source coverage
Released September 29, 2026.

- Formalized same-day event priority and the one-time/drop-in-over-session rule.
- Added active Health Department event monitoring after a source-coverage gap was identified.
- Strengthened school Fine Arts/theatre discovery and added an NHS Theatre / Drama selectable calendar.

Post-release operational development has also added regional-event organization, six-month advance recurring-event discovery, and monthly Health/Recreation/per-school discovery sweeps. These are documented above as current architecture. They do not turn individual event additions/removals into software releases.

## Release history

- **v1.6.0** — public live MassDOT work zones and higher-contrast precinct colors.
- **v1.5.2** — distinct precinct colors and visible boundary outlines.
- **v1.5.1** — compact map category selector matching Trails.
- **v1.5.0** — organized sports hub, compact announcements and direct sport navigation.
- **v1.4.4** — Facebook share copy confirmation and paste instructions.
- **v1.4.3** — Facebook caption handling for Townie score shares.
- **v1.4.2** — destination-specific Townie sharing, system share option, and final-question order fix.
- **v1.0.2** — event priority, Health Department source coverage, and Fine Arts/theatre monitoring.
- **v1.0.1** — one-time/drop-in events prioritized ahead of session occurrences.
- **v1.0.0** — first stable release; permanent semantic versioning and documentation synchronization established.
- **v0.13.0 and earlier** — pre-1.0 development history is preserved in the corresponding `RELEASE-v*.md` files and Git history rather than duplicated in this README.

## Maintenance rule

Before calling a software release complete, synchronize the current version in `VERSIONING.md`, this README, the matching release note, and `SITE_VERSION` in `nav.js`, then update any authoritative subsystem document affected by the change. Do not bump the product version for routine generated data or one-off content maintenance.

Homepage event summaries display both start and end dates for multi-day events, plus recurrence text when supplied, so seasonal attractions are not presented as single-day or daily events.

Accessibility text-size controls use five distinct page scales: 80%, 90%, 100%, 125%, and 150%. The legacy root-font adjustments are neutralized so each setting has one consistent multiplier, including event and news text.

The Events list uses one shared date badge per day with compact, expandable listings. `event-agenda.js` renders both browser results and the crawlable HTML generated by `node scripts/generate-event-html.cjs`. The content refresh workflow regenerates event HTML and structured data from the default community calendar after each data refresh; search, calendar selection, calendar view, and calendar/sharing dialogs remain interactive.

The Government Overview guide keeps role descriptions, published leadership, contact routes, and available service/document links within each department or board entry. Budget references include the fiscal year, printed section/page, and physical PDF page with a `#page=` link so the reference remains usable when a PDF viewer ignores page fragments. Published minutes archives are linked directly where available; offices that distribute records on request use their published contact route. Editorial verification notes belong in the developer work log rather than public entries.



Civic imports preserve the full official event title, including Information Session and conditional “if needed” wording. An information session must never be shortened to Town Meeting. Calendar listings show Watch Live only while the current NCM schedule explicitly confirms live coverage of that same event; recordings and rebroadcasts do not qualify.

School calendar events explicitly identify the applicable school(s) in their listing titles. Specific school feeds and event URLs retain their school scope even when the organizer is Norwood Public Schools; only confirmed district-wide events are labeled All Norwood Public Schools. Venue and participating school scope are separate: an off-campus venue does not change which school the event belongs to. Athletics imports use Arbiter’s Site and Subsite fields as the named venue and preserve LOCATION as the address for directions; an unconfirmed venue is not inferred from the organizing school.

The unlinked `map-test.html` trail review uses stored MAPC and OpenStreetMap source geometries, with separate existing/planned/proposed controls and 2025 MassGIS aerial comparison. Area selectors control the viewport rather than assigning source paths to a named trail system. `data/trails/TRAIL_MAPPING_HANDOFF.md` records acquisition and coverage; the public map is separate.

## Desktop screensavers (experimental beta)

The separate desktop beta uses native wrappers for the existing Norwood.ma TV feed, not the Roku application. Source and build instructions are in [desktop-screensavers/README.md](desktop-screensavers/README.md). The Windows x64 and universal macOS packages are built on GitHub Actions and published as a versioned pre-release with SHA-256 checksums; no paid signing service is used. The TV feed reads opt-in desktop preferences from its URL only when `desktop=1` is present. The desktop beta has its own version and does not change the Roku release ledger or the stable site version. Real-device compatibility testing is still required.
