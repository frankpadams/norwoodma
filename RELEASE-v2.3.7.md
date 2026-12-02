# v2.3.7 — Owner results overflow cue

Released December 2, 2026.

- The owner-search panel now detects actual overflow and displays a persistent “More records below” cue with a down arrow outside the scrollable list. This works even when the browser hides its native scrollbar.
- Keeps the cue hidden when all results fit in the visible panel and recalculates it after results load or the window is resized.
