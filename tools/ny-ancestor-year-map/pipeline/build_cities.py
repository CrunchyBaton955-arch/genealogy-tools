# New York places of 2,500 people or more, with their size group at each census from 1790 to 2010. Writes cities.json.
# Reads "United States Historical City Populations, 1790-2010" (U.S. Census Bureau and Erik Steiner, Stanford University).
#   python3 pipeline/build_cities.py [output folder, default data]
import csv, json, math, os, sys, urllib.request
from pyproj import CRS, Transformer

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, sys.argv[1] if len(sys.argv) > 1 else 'data'); os.makedirs(OUT, exist_ok=True)
DATA = next(f for f in (os.path.join(OUT, 'data.json'), os.path.join(HERE, 'data/data.json')) if os.path.exists(f))  # the new map data when it is there
SOURCE = os.path.join(HERE, 'downloads/cities.csv')
if not os.path.exists(SOURCE):
    os.makedirs(os.path.dirname(SOURCE), exist_ok=True)
    urllib.request.urlretrieve('https://raw.githubusercontent.com/cestastanford/historical-us-city-populations/9b267baf1a7a662ca2076cc966166662346f80bc/data/1790-2010_MASTER.csv', SOURCE + '.part')
    os.replace(SOURCE + '.part', SOURCE)
# The map's own projection and 50 metre units (see build_data.py); y runs down the page
MAP = CRS.from_proj4('+proj=aea +lat_1=41 +lat_2=44.5 +lat_0=42.75 +lon_0=-75.8 +datum=NAD83 +units=m')
UNIT, NEAR = 50, 160  # a gazetteer place of the same name within 8 km is the same place
GROUPS = 2500, 5000, 25000
# Names the source writes in its own way
NAMES = {'New York City': 'New York', 'Johnson City/Village': 'Johnson City', 'Lansingburg': 'Lansingburgh', 'Lasalle': 'La Salle', 'Plattsburg': 'Plattsburgh',
         'Rensselaer/Greenbush': 'Rensselaer', 'Rockville Center': 'Rockville Centre', 'Rondaut': 'Rondout', 'Saranac Falls/Lake': 'Saranac Lake',
         'Watervliet (West Troy)': 'Watervliet', 'Bath On Hudson': 'Bath-on-Hudson', 'Fishkill On Hudson': 'Fishkill-on-Hudson'}

places = {}
for line in json.load(open(DATA))['gaz'].split('\n'):
    name, _, x, y = line.split('|')[:4]
    places.setdefault(name.lower(), []).append((int(x), int(y)))
project = Transformer.from_crs('EPSG:4326', MAP, always_xy=True)
rows, far = [], []
for r in csv.DictReader(open(SOURCE, encoding='latin-1')):
    if r['ST'] != 'NY':
        continue
    counts = [int(r[str(y)].replace(',', '') or 0) for y in range(1790, 2011, 10)]
    if max(counts) < GROUPS[0]:
        continue
    name = NAMES.get(r['City'], r['City'])
    x, y = (round(v / UNIT) for v in project.transform(float(r['LON'] or r['LON_BING']), float(r['LAT'] or r['LAT_BING'])))
    y = -y
    same = min(places.get(name.lower(), []), key=lambda p: math.dist(p, (x, y)), default=None)
    if same and math.dist(same, (x, y)) <= NEAR:
        x, y = same
    else:
        far.append(name)
    rows.append([name, x, y, ''.join(str(sum(c >= g for g in GROUPS)) for c in counts), max(counts)])
rows.sort(key=lambda r: -r[4])
json.dump([r[:4] for r in rows], open(os.path.join(OUT, 'cities.json'), 'w'), separators=(',', ':'))
print(len(rows), 'places; placed by the source\'s own coordinates:', ', '.join(far) or 'none')
