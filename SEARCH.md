# Norwood.ma public site search

The quick search on the homepage and the full results page share `site-search.js`. The curated landing pages, aliases, typo tolerance, official Town search, business/resource, food, event, recreation, How Do I?, Library of Things and Town Meeting archive searches remain available.

## Generated content
- `scripts/generate_search_index.py` reads public sitemap URLs and same-site destinations linked from the homepage and Discover page. Add new public destinations to those maintained navigation surfaces and the sitemap.
- It ignores redirects, external canonical URLs, noindex pages, search itself, and admin/private/preview locations. Scripts, styles, SVG, forms, navigation and page chrome are not indexed. The homepage itself is omitted as a self-result.
- The output `data/site-content-search.json` includes titles, meta descriptions, actual body text, headings and valid heading/section anchors. Long documents have a passage budget for download size and preserve additional unique terms beyond that budget. Existing specialist indexes remain the primary way to search extensive live directories, calendar entries and archive records; external linked documents and runtime-only data are not crawled.
- The browser downloads the index only on focus or a query, builds token sets once and ranks matches using page title, heading, exact phrase and term coverage. Page-text matches supplement rather than replace curated results. The homepage shows 12 regular results, and the dedicated results page starts with 30 and offers more.
- News results use the existing public news feed's headline, existing summary and source URL; the generator does not fetch publisher articles. The Town Meeting archive HTML is fetched once per search session for archive matching.
- Regenerate locally with `python scripts/generate_search_index.py`. The `refresh-site-search.yml` workflow rebuilds on public HTML/sitemap changes and once daily (catching bot-generated changes); only a changed index is committed. Dynamic feed sources remain live independently of this generated index.

## Verification
After changing search, confirm representative page names and content text, news, property/map queries, direct anchors, pagination, and the no-fetch initial homepage behavior. Check that private pages and redirect-only URLs are not included. No paid search service is required.
