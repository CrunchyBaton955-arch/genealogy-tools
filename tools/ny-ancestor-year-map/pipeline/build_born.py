"""Builds the county-creation notes: the first CHANGE text for each county in the Newberry shapefile.

Usage: python3 pipeline/build_born.py [output.json]   (default: work/born.json)
"""
import json, os, sys
import shapefile

TOOL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(TOOL, 'work', 'born.json')
shp = os.path.join(TOOL, 'downloads/nb/NY_AtlasHCB/NY_Historical_Counties/NY_Historical_Counties.shp')
born = {}
for rec in shapefile.Reader(shp, encoding='latin1').iterRecords():
    d = rec.as_dict()
    if not d['ID'].startswith('nys_'):
        continue
    county = d['ID'][4:]
    if county not in born or d['START_N'] < born[county][0]:
        born[county] = [d['START_N'], d['CHANGE']]
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
with open(out, 'w') as f:
    json.dump(born, f)
print(len(born), 'counties')
