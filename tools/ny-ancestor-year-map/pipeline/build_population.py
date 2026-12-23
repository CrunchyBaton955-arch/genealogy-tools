"""County populations, 1790 to 2020, into population.json: {"albany": {"1790": 75736, ...}, ...}

Usage: python3 pipeline/build_population.py [output.json]   (default: work/population.json)

Reads downloads/pop, filled by fetch.sh:
  forstall.txt    Forstall, Population of States and Counties of the United States: 1790 to 1990 (used for 1790 to 1890)
  cencounts.csv   Forstall's 1900 to 1990 counts as data, from NBER
  cenpop2000.txt, cenpop2010.txt, cenpop2020.txt   Census Bureau centers of population, which carry each county's count

The PDF is a scan with machine-read text, so every census is added up and compared with the printed state total.
The build stops if one does not match.
"""
import csv, json, re, sys
from pathlib import Path

TOOL = Path(__file__).resolve().parent.parent
src, out = TOOL / 'downloads/pop', Path(sys.argv[1]) if len(sys.argv) > 1 else TOOL / 'work/population.json'
key = lambda n: re.sub(r'[^a-z]', '', n.lower())
pop, state = {}, {}

# Machine-reading errors found by the totals below and settled by eye on the page image: (county, census): (as read, as printed)
FIX = {('fulton', 1890): (31650, 37650)}
# Counted in the state total but in no county: people on Indian reservations, per the book's own note 1
OUTSIDE = {1890: 5321}

rows = [r for r in csv.DictReader(open(src / 'cencounts.csv')) if r['fips'] == '36000']
state.update({y: int(rows[0][f'pop{y}']) for y in range(1900, 2000, 10)})
names = [re.sub(r' (County|city)$', '', re.sub(r'^NY ', '', r['name'])) for r in csv.DictReader(open(src / 'cencounts.csv')) if r['fips'].startswith('36') and r['fips'] != '36000']
for r in csv.DictReader(open(src / 'cencounts.csv')):
    if r['fips'].startswith('36') and r['fips'] != '36000':
        n = key(re.sub(r' (County|city)$', '', re.sub(r'^NY ', '', r['name'])))
        pop[n] = {y: int(r[f'pop{y}']) for y in range(1900, 2000, 10) if r[f'pop{y}'].isdigit() and int(r[f'pop{y}'])}
assert len(pop) == 62, len(pop)

lines = open(src / 'forstall.txt').read().replace('S,eneca', 'Seneca').split('\n')
tables = [i for i, l in enumerate(lines) if re.match(r'POPUL.?ATION OF COUNTIES .* NEW YORK', l)]
end = next(i for i in range(tables[-1], len(lines)) if 'NORTH CAROLINA' in lines[i])
for a, b in zip(tables, tables[1:] + [end]):
    late = '1990' in lines[a]
    for l in lines[a + 1:b]:
        if l.startswith('NEW YORK '): n, rest = None, l[8:]
        else:
            c = next((c for c in names if re.match(re.escape(c) + r'\s{2,}', l)), None)
            if not c: continue
            n, rest = key(c), l[len(c):]
        nums = [int(re.sub(r'\D', '', x)) for x in re.findall(r'\d{1,3}(?:[.,;]\d{3})+', re.sub(r'(\d)\.\.(\d)', r'\1.\2', rest.split('See note')[0]))]
        if not nums: continue
        to = state if n is None else pop[n]
        if late:  # newest first, 1990 to 1890; only 1890 is needed from here
            if n not in ('bronx', 'nassau'): to[1890] = nums[-1]
        else:     # newest first, 1880 back to the county's first census, with no gaps
            to.update(zip(range(1880, 1780, -10), nums))
for (n, y), (read, printed) in FIX.items():
    assert pop[n][y] == read, (n, y, pop[n][y]); pop[n][y] = printed

for y, col in ((2000, 3), (2010, 4), (2020, 4)):
    for r in csv.reader(open(src / f'cenpop{y}.txt', encoding='utf-8-sig')):
        if r and r[0] == '36': pop[key(r[2])][y] = int(r[col])
state.update({2000: 18976457, 2010: 19378102, 2020: 20201249})  # published state counts

for y in range(1790, 2030, 10):
    total = sum(p.get(y, 0) for p in pop.values()) + OUTSIDE.get(y, 0)
    assert total == state[y], f'{y}: counties add to {total}, state total is {state[y]}'
out.parent.mkdir(parents=True, exist_ok=True)
json.dump({n: {str(y): p[y] for y in sorted(p)} for n, p in sorted(pop.items())}, open(out, 'w'), separators=(',', ':'))
print('ok: 62 counties, 24 censuses, every one adds up to the state total')
