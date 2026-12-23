# Genealogy tools

Small tools for family historians. Each one runs in your browser. **Files you load are read on your own device and are never uploaded.**

| Tool | What it does |
|---|---|
| [NY ancestor year map](tools/ny-ancestor-year-map/) | Load a GEDCOM, pick a year, and see where each ancestor was living in New York State, on that year's county lines, canals and railroads |

## Layout

Each tool has its own folder under `tools/`, with its own README, build, tests and data licence. The one shared part is `shared/display-kit/`: the standard reading settings and map layer switches, built into each page.

## House rules

- **No real family trees, ever.** Not as samples, test files, screenshots or issue attachments. Examples are invented. `.gitignore` blocks the usual tree file types, but check what you add.
- A tool that reads a tree must not send it anywhere, and should have a test that proves it.

## Licence

The code is MIT. **Map data is not covered by MIT** and has its own terms in each tool's `data/LICENSE.md`. See [LICENSE.md](LICENSE.md).
