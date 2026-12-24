# Norwood.ma agent operating guide

Read this before editing the website. This repository is the source of truth; do not rely on remembered paths.

## Start here
- Site: https://www.norwood.ma ; repository: frankpadams/norwoodma ; default branch: main.
- Read README.md, VERSIONING.md, and the relevant existing procedural document before edits.
- List repository contents via GitHub contents API when code search returns nothing. An empty search result does NOT mean a file is absent.
- Do not claim a change is published until the commit and deployment are verified.
- Preserve the independent-from-town-government disclaimer and mobile usability.

## Calendar/event workflow
1. Read EVENT-SUBMISSION-SYSTEM.md and README.md.
2. Inspect scripts/ and data/ to locate source inputs and generation pipeline. data/events.json and data/events-data.js are generated outputs; do not assume editing only those is durable.
3. For each candidate verify date/year, time, organizer/venue, cost, and an official event link when possible.
4. Check duplicates before adding. Include local Norwood events and relevant regional events; clearly mark regional events as Out of Town using existing conventions.
5. Use the existing recurrence and date-range conventions. Multi-day events must be represented accurately, not as a single-day event.
6. Run available validation/tests, commit, check GitHub Actions and site deployment, and report exact outcomes. If verification fails, state precisely what remains undone.

## Other workflows
- Business directory: inspect business-directory.js, businesses.js, data/ and existing categorization rules. Confirm addresses and map eligibility.
- Resource directory: inspect resources.js and existing categorization conventions. Prefer relevant local resources, but relevance beats geography.
- Deployment: consult .github/workflows/, VERSIONING.md, and README.md; check workflow success before claiming live status.

## Roku release workflow (mandatory)
- Canonical native source is `roku/` on main; do not build from an earlier ZIP, scratch directory, remembered code, or a separate chat. Read `docs/roku-release-ledger.md` and `roku/README.md` before editing. Run `python roku/build-release.py` before any edits; if it fails, repair/resolve the baseline first.
- For every new build, compare the repository manifest, last candidate ledger, all outstanding packages, and Roku Developer Dashboard when accessible; the next build must exceed every allocated number. Never reuse an existing number for different bytes.
- Preserve exact prior routines and assets unless the owner requested the change. Add only the intended paths/routines to the guarded build command; never allow all changes just to pass. In particular do not replace the collision, weather, alert, Hey, transit, photo or settings implementation as collateral damage.
- Use `python roku/build-release.py --next --allow-file ... --allow-routine ... --output ...`; never manually ZIP source for distribution. Review the exact diff and current live settings, check the candidate ZIP, then update the canonical source, new baseline lock and ledger together before sharing. Record physical-device testing separately; never claim it from static checks.
- Prefer remotely configurable site data and settings. Do not create a new native release just to change an existing remote setting; confirm actual production deployment.
- Rollback requires a new higher release version and explicit owner approval for any intentional loss of behavior.

## Communication
- When asked to do a task, execute it rather than stopping after planning.
- Distinguish verified facts, unverified leads, committed changes, and live changes.
- Never expose credentials, private moderation records, or sensitive account information.
