# Map data: licence and credits

`data.json` and `born.json` are shared under [Creative Commons Attribution-NonCommercial-ShareAlike 2.5](https://creativecommons.org/licenses/by-nc-sa/2.5/). You may reuse and adapt them with credit, not for commercial purposes, and under the same licence.

## Required credit

> Kathryn Ford Thorne, New York Historical Counties, data set, Laura Rico-Beck, digital comp., Atlas of Historical County Boundaries, ed. John H. Long (Chicago: The Newberry Library, 2010), https://publications.newberry.org/ahcb/

**Changes made:** boundaries were projected, simplified, clipped to the modern shoreline and rounded to a 50 metre grid; names were shortened; and each place in the place list was given the county it fell in for every year. `born.json` holds the atlas's own text on how each county was created.

## Why this licence covers both files whole

The county lines, the county each place belonged to, and the creation notes all come from the atlas and are mixed through both files. The parts below that do not come from it are free of this licence at their source, so take them from there if you need them on other terms.

## What the Newberry says today

Its pages disagree. The atlas download, and the [New York page](https://publications.newberry.org/ahcb/pages/New_York.html), carry CC BY-NC-SA 2.5. The newer [downloads page](https://publications.newberry.org/ahcb/downloads/index.html) says the data may be "reused for any lawful purpose, commercial or non-commercial, without licensing or permission fees to the library" and that the "original, out-of-date copyright license" in some files can be ignored. (Both read 23 December 2026.)

This repository keeps the stricter terms for its adapted copy. If you want the boundaries for a commercial project, get them from the Newberry directly and rely on its current terms.

## Other sources

| Part of `data.json` | Source | Terms |
|---|---|---|
| Place names (`gaz`) | USGS Geographic Names Information System; U.S. Census Bureau 2024 gazetteer | U.S. government work, public domain |
| Lakes and reservoirs (`water`) | U.S. Census Bureau TIGER/Line area water, 2024 (Madison County from 2023) | U.S. government work, public domain |
| State outlines (`land`, `states`) | U.S. Census Bureau, by way of [us-atlas](https://github.com/topojson/us-atlas) 3 | Public domain data; us-atlas is ISC |
| Canada, Great Lakes, rivers, today's highways (`land`, `rivers`, `roads`) | [Natural Earth](https://www.naturalearthdata.com/) 1:10m | Public domain |
| Canals (`canals`) | Jeremy Atack, "Historical Geographic Information Systems (GIS) database of Nineteenth Century U.S. Canals" (March 2017) | Used with Professor Atack's permission (23 December 2026) for this free, non-commercial tool. The metadata in his files says the data "may be freely used by anyone provided that their source is properly noted and acknowledged". The [download page](https://my.vanderbilt.edu/jeremyatack/data-downloads/) asks for this citation |
| Railroads (`rail`) | Jeremy Atack, "Historical Geographic Information Systems (GIS) database of U.S. Railroads for 1826-1911" (May 2016; revised October 2023) | Same |

## `population.json` and `counties.json`

These two hold nothing from the atlas, so its licence does not reach them.

| Part | Source | Terms |
|---|---|---|
| Counts, 1790 to 1990 | Richard L. Forstall, comp., *Population of States and Counties of the United States: 1790 to 1990* (U.S. Census Bureau, 1996); 1900 to 1990 by way of the [NBER data file](https://www.nber.org/research/data/census-us-decennial-county-population-data-1900-1990) | U.S. government work, public domain |
| Counts, 2000 to 2020 | U.S. Census Bureau, centers of population files | U.S. government work, public domain |
| County seats to 1860 | J. H. French, *Gazetteer of the State of New York* (Syracuse: R. P. Smith, 1860) | Public domain |
| Later county seats | Named county by county in `counties.json` (`src`); facts only, in our own words | Facts |
| County genealogy sites | The [NYGenWeb county list](https://nygenweb.net/county.htm), read 23 December 2026 | Links only |

## `relief.webp`, `relief.json`, `cities.json`, `villages.json` and `oldnames.json`

These hold nothing from the atlas either.

| File | Source | Terms |
|---|---|---|
| `relief.webp`, `relief.json` | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS. United States 3DEP, GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Canada terrain data contains information licensed under the Open Government Licence - Canada. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration | Free to use with [these credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| `cities.json` | U.S. Census Bureau and Erik Steiner, Spatial History Project, Center for Spatial and Textual Analysis, Stanford University, [*United States Historical City Populations, 1790-2010*](https://github.com/cestastanford/historical-us-city-populations) | Its authors state the data is public domain |
| `villages.json` | J. H. French, *Gazetteer of the State of New York* (Syracuse: R. P. Smith, 1860), village counts read one by one from the [scanned text](https://archive.org/details/gazetteerofstate00fre), mostly from the state census of 1855. A count that could not be read is left out. Printings differ slightly for Brockport, Fredonia and Westfield, without changing the size group. Seneca Falls (4,000) is a round estimate | Public domain |
| `oldnames.json` | Named place by place in the file (`src`) | Facts |

None of these organisations or authors endorses this tool.
