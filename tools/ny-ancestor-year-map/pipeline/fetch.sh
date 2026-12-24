#!/usr/bin/env bash
# Downloads every source file the data build needs into downloads/ (about 200 MB, all free, no accounts).
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p downloads/{nb,ne,gnis,gaz,tiger,atack,pop}; cd downloads
get() { [ -s "$1" ] || { echo "$1"; curl -fsSL --retry 3 -o "$1.part" "$2"; mv "$1.part" "$1"; }; }

# County boundaries by date: Newberry Library
get nb/NY_AtlasHCB.zip https://publications.newberry.org/ahcb/downloads/gis/NY_AtlasHCB.zip
unzip -qo nb/NY_AtlasHCB.zip -d nb

# Land, lakes and rivers: us-atlas (Census) and Natural Earth
get ne/us.json https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/counties-10m.json
ne=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson
get ne/adm1.geojson $ne/ne_10m_admin_1_states_provinces.geojson
get ne/lakes.geojson $ne/ne_10m_lakes.geojson
get ne/rivers.geojson $ne/ne_10m_rivers_lake_centerlines.geojson
get ne/rivers_na.geojson $ne/ne_10m_rivers_north_america.geojson
get ne/roads.geojson $ne/ne_10m_roads.geojson

# Place names: USGS GNIS and the Census 2024 gazetteer, cut to New York
get gnis/ny.zip https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_NY_Text.zip
unzip -qo gnis/ny.zip -d gnis
gaz=https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer
get gaz/cousubs.zip $gaz/2024_Gaz_cousubs_national.zip
get gaz/places.zip $gaz/2024_Gaz_place_national.zip
unzip -p gaz/cousubs.zip | awk -F'\t' 'NR==1 || $1=="NY"' > gaz/cousub.txt
unzip -p gaz/places.zip | awk -F'\t' 'NR==1 || $1=="NY"' > gaz/place.txt

# Lakes and reservoirs: Census TIGER/Line area water, one file per county.
# Madison County (053) comes from the 2023 release, as it did when data.json was made.
for n in $(seq -f %03g 1 2 123); do
  y=2024; [ "$n" = 053 ] && y=2023
  get "tiger/tl_${y}_36${n}_areawater.zip" "https://www2.census.gov/geo/tiger/TIGER$y/AREAWATER/tl_${y}_36${n}_areawater.zip"
done

# Canals and railroads: Jeremy Atack, Vanderbilt University
v=https://cdn.vanderbilt.edu/t2-my/my-prd/wp-content/uploads/sites/133
get atack/canals.zip $v/2017/03/19thC_Canals_March2017.zip
get atack/rr.zip $v/2024/09/RR1826-1911Modified103123.zip
unzip -qo atack/canals.zip -d atack/canals
unzip -qo atack/rr.zip -d atack/rr

# County populations: Census Bureau, and NBER's data file of the same book for 1900 to 1990. Needs pdftotext (Poppler).
get pop/forstall.pdf https://www2.census.gov/library/publications/decennial/1990/population-of-states-and-counties-us-1790-1990/population-of-states-and-counties-of-the-united-states-1790-1990.pdf
pdftotext -layout pop/forstall.pdf pop/forstall.txt
get pop/cencounts.csv https://data.nber.org/census/population/cencounts/cencounts.csv
cen=https://www2.census.gov/geo/docs/reference
get pop/cenpop2000.txt $cen/cenpop2000/county/cou_36_ny.txt
get pop/cenpop2010.txt $cen/cenpop2010/county/CenPop2010_Mean_CO36.txt
get pop/cenpop2020.txt $cen/cenpop2020/county/CenPop2020_Mean_CO36.txt
