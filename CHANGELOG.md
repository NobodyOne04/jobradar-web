# Changelog

## Unreleased

### Added
- Sync status strip on the jobs page (jobradar ADR 0017): crawl and scoring in one line, a per-source table behind it; refreshes every 10 s while a sync or scoring is in flight

### Changed
- Formatted job descriptions (headings, lists, links) from the board's HTML, sanitized; a CSS radar logo that keeps spinning (also with reduce motion); no grey band at the bottom of long descriptions
- Night-blue theme in the archminimal style (cyan accent, monospace, no green); Apply buttons aligned in a right column; one chip per location (+N more); the Dev Global Jobs credit moves from the footer to its own jobs
- Redesign: dark and light themes, job cards with score rings, filter chips that apply at once, job page with match bars, skill chips, a status panel and history timeline
- Footer link "Powered by Dev Global Jobs" on every page, as its license requires
- "Apply on <source>" button on every job, in the list and on the job page
- Apache-2.0 license: LICENSE file, linked from the README
- Radar favicon in the browser tab

### Added
- Job list with filters and job page with application status buttons, served by nginx
