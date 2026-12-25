# NY ancestor year map

Load a GEDCOM file, choose one year, and see where each ancestor was living in New York State, drawn on the county lines, lakes, canals and railroads of that year. New York only, one year at a time.

The result is one HTML file of about 1.9 MB. It works offline and can be hosted anywhere.

## Your tree stays with you

The page reads the file inside your browser. It is **never uploaded** and nothing from it is saved: no account, no cookies, no tracking. A Content-Security-Policy line near the top of the page (`connect-src 'none'`) tells the browser to refuse connections, and `test/browser.js` checks that it does. The same line lists a fingerprint of each script, so only the page's own code runs. A script added by a web host, such as a visitor counter or bot check, is refused. The page remembers only the visitor's own display choices (typeface, size, colors, map layers), in their browser. People who may be living are left off unless you ask for them.

If you host or change the page, keep that policy line. `build.js` works out the fingerprints, so change the source and rebuild rather than editing the built file: one altered character in a script stops the page working. For the same reason, turn off any host setting that rewrites or minifies scripts.

The example family in the page is invented.

## Four views

- **Map**: one year at a time.
- **All years**: every New York place on record at once, for the ancestors, one side of the family or everyone. Choose the kinds of record (births, marriages, homes, deaths, burials, everything else), for all time or up through a year. One person's places are numbered in order and joined by arrows.
- **Timeline**: every year with a New York record, with the people and events. Burials and probate are listed here but never place anyone on the map of a year; All years shows them as hollow marks.
- **Tree**: one person's branch and their relationship to the starting person, oldest at the top. A branch can also be used to filter the map and timeline.

People who may be living are left off the map and timeline, and appear without a name in the tree, unless the visitor asks for them.

## County details

Click a county, or pick it from the list, for that county in the chosen year: when it was created and from what, its seat then, the nearest census counts, who in the tree was there, and its NYGenWeb site. Seats, links and sources are kept by hand in `data/counties.json`. A date that could not be traced is described as not traced, never guessed.

## Display choices

"Map layers" on the map switches lakes, rivers, unbuilt reservoirs, canals, railroads, today's highways, hill shading, county lines, county colors, county names and the names beside pins. Six more switches name places without a pin: every place in the visitor's file, county seats, and four sizes of city, place and village. Highways and hill shading start off, and everything else starts on. Every kind of place has its own shape as well as its own color, and the same places are listed as text below the map. "Text and colors" sets the typeface, size, weight and color theme. Both come from the [display kit](../../shared/display-kit/), which every tool here should use. On the map and the tree, hold and drag to move and use the wheel to zoom; the buttons do the same.

## Build

Needs Node 18 or later.

```sh
npm ci
npm run build      # writes dist/index.html
npm test           # place, date and file-reading rules
```

`npm run test:browser` checks the built page in Chromium. Install Playwright first: `npm i --no-save playwright && npx playwright install chromium`.

To put your own site's bars on the page: `node build.js --header top.html --footer foot.html` writes `dist/site.html` as well.

| Folder | Holds |
|---|---|
| `src/` | `page.html` (words and styles), `core.js` (GEDCOM, dates, places, who was where), `app.js` (map and lists) |
| `data/` | The finished map data, and its licence |
| `pipeline/` | Everything needed to make that data again from the original downloads |
| `test/` | Tests. Every tree in them is generated |

## Rebuild the map data

You only need this to change the map itself. It downloads about 200 MB and takes about two minutes. Needs Python 3, `curl`, `unzip` and `pdftotext` (Poppler).

```sh
npm ci
pip install -r pipeline/requirements.txt
npm run data                   # downloads/, then work/data.json, born.json and population.json
cp data/counties.json data/oldnames.json data/villages.json work/     # kept by hand, not built
python3 pipeline/build_relief.py work               # hill shading
python3 pipeline/build_cities.py work               # cities and their size at each census
node build.js --data work      # try the page with the new data
```

If it looks right, copy the built files from `work/` into `data/`.

**Why the finished data is in git:** the page cannot be built or tested without it, the sources can move or change, and a rebuild is not identical to the byte. On 23 December 2026 a rebuild from fresh downloads matched exactly for the place list, county histories, rivers, canals, railroads and creation notes. The outlines and lakes differed slightly from rounding and simplifying; county label points moved by 800 metres at most. The downloads and the built page are not in git, because both can be made from what is.

## Versions

Below 1.0.0 until the tool is finished. Versions first labelled 1.0.0, 1.1.0, 1.2.0 and 1.2.1 are now counted as 0.1.0, 0.2.0, 0.3.0 and 0.3.1. The current version is in `package.json` and at the foot of the page.

## Limits

- County lines are as of 31 December of the chosen year, from 1683. Town lines are not shown.
- Lakes have today's shapes. Fourteen reservoirs appear from the year they were filled; others are left off because their dates were not checked.
- Railroads appear in their opening year to 1845, then mostly in the year of the first source map that shows them (maps two to eight years apart). None are drawn after 1911, where the data ends. Simplifying can shift a line by up to about 400 feet.
- Hill shading is of the land today, with slopes steepened, so a valley that is now a reservoir looks flat.
- City sizes come from the last census before the chosen year. Many smaller places were not counted separately before 1870. Seven renamed places, listed with sources in `data/oldnames.json`, carry the name of the year; the rest have their names of 2010.

## Sources and licence

County boundaries: Kathryn Ford Thorne, New York Historical Counties, data set, Laura Rico-Beck, digital comp., Atlas of Historical County Boundaries, ed. John H. Long (Chicago: The Newberry Library, 2010). Other data: USGS, U.S. Census Bureau, Terrain Tiles, Stanford University's Spatial History Project, Natural Earth, and Jeremy Atack (Vanderbilt University). Full credits: [data/LICENSE.md](data/LICENSE.md).

Free for personal, academic and other noncommercial use. The code is PolyForm Noncommercial 1.0.0. The county lines are CC BY-NC-SA 2.5. The canal and railroad lines are used by permission given for this tool. See [LICENSE.md](../../LICENSE.md).
