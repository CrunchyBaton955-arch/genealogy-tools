// Place, date and file-reading rules. Run: npm test
// Every name and place here is made up for the test or is a well-known New York place. Never add lines from a real tree.
const assert = require('assert'), fs = require('fs'), path = require('path');
const core = require('../src/core.js');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../data', f), 'utf8'));
const gaz = core.gazetteer({ ...read('data.json'), was: read('oldnames.json').map(o => [o.now, o.county, o.was, o.from, o.to]) });

// place, year, expected: "town/county today@county then", "co county", "amb" (asks), "st" (state only), "out", "unk"
const show = (s, y) => { const r = gaz.resolve(s, y); return r.k === 'pt' ? `${r.g.n}/${r.g.c}@${gaz.at(r.g, y)}` : r.k === 'co' ? 'co ' + r.c : r.k; };
const places = [
  ['Sing Sing, Westchester, New York', 1880, 'Ossining/westchester@westchester'], ['West Troy, Albany, New York', 1880, 'Watervliet/albany@albany'], ['Greenbush, Rensselaer, New York', 1880, 'Rensselaer/rensselaer@rensselaer'], ['Greenbush, Schoharie, New York', 1880, 'Greenbush/schoharie@schoharie'], ['Hornellsville, Steuben, New York', 1880, 'Hornellsville/steuben@steuben'],
  ['Ithaca, Tompkins, New York, USA', 1850, 'Ithaca/tompkins@tompkins'],
  ['Lockport, New York', 1850, 'Lockport/niagara@niagara'],
  ['Buffalo, Niagara, New York', 1815, 'Buffalo/erie@niagara'],
  ['Cherry Valley, Tryon, New York, British Colonial America', 1775, 'Cherry Valley/otsego@montgomery'],
  ['Tompkins County, New York', 1850, 'co tompkins'],
  ['Fulton, New York', 1850, 'amb'],
  ['Oneida, New York', 1850, 'amb'],
  ['Franklin, New York', 1850, 'amb'],
  ['New York', 1850, 'st'],
  ['New York, USA', 1850, 'st'],
  ['New York, New York', 1850, 'New York/newyork@newyork'],
  ['New York City, New York, USA', 1850, 'New York/newyork@newyork'],
  ['Brooklyn, New York, New York, USA', 1850, 'Brooklyn/kings@kings'],
  ['Brooklyn, NY', 1850, 'Brooklyn/kings@kings'],
  ['Bronx, New York', 1905, 'Bronx/bronx@newyork'],
  ['Hempstead, Nassau, New York', 1850, 'Hempstead/nassau@queens'],
  ['Staten Island, New York', 1850, 'Staten Island/richmond@richmond'],
  ['Town of Kingston, Ulster Co., N.Y.', 1850, 'Kingston/ulster@ulster'],
  ['Mt. Morris, Livingston, NY', 1850, 'Mount Morris/livingston@livingston'],
  ['12 Main St, Troy, Rensselaer, New York 12180', 1850, 'Troy/rensselaer@rensselaer'],
  ['Nowhereville, Tompkins, New York', 1850, 'co tompkins'],
  ['Ithaca', 1850, 'unk'],
  ['Columbus, Franklin, Ohio', 1850, 'out'],
  ['Baden, Germany', 1850, 'out'],
  // An address or building sits in the city of that name; an unknown village only gets its county
  ['123 Broadway, New York, New York', 1880, 'New York/newyork@newyork'], ['St. Patrick Church, Brooklyn, New York', 1880, 'Brooklyn/kings@kings'], ['Ward 4, Albany, New York', 1880, 'Albany/albany@albany'],
  ['123 Main St, Albany, New York', 1880, 'Albany/albany@albany'], ['Nowhereville, Albany, New York', 1880, 'co albany'], ['12 Main St, Oneida, New York', 1880, 'amb'],
  ['Willemstad, Curacao', 1700, 'out'], ['Boston, ma', 1880, 'out'], ['Portland, Me.', 1880, 'out'],
];
for (const [s, y, want] of places) assert.equal(show(s, y), want, `${s} in ${y}`);

// date text, then first year, last year, exact, period, before, after
const dates = [
  ['ABT 1850', 1850, 1850, 0, 0, 0, 0], ['BET 1850 AND 1855', 1850, 1855, 0, 0, 0, 0], ['FROM 1850 TO 1855', 1850, 1855, 0, 1, 0, 0],
  ['12 FEB 1731/32', 1732, 1732, 1, 0, 0, 0], ['BEF 1900', 1900, 1900, 0, 0, 1, 0], ['AFT 1920', 1920, 1920, 0, 0, 0, 1],
  ['@#DJULIAN@ 3 MAR 1700', 1700, 1700, 1, 0, 0, 0], ['1850-1855', 1850, 1855, 0, 0, 0, 0], ['12/03/1850', 1850, 1850, 1, 0, 0, 0],
  ['1850/1855', 1850, 1855, 0, 0, 0, 0], ['1699/1700', 1700, 1700, 1, 0, 0, 0], ['1850/51', 1850, 1851, 0, 0, 0, 0],
];
for (const [s, ...want] of dates) { const d = core.date(s); assert.deepEqual([d.a, d.b, +d.ex, +d.per, +d.bef, +d.aft], want, s); }

// County changes take effect in the year they happened
const at = (n, c, y) => gaz.at(gaz.G.find(g => g.n === n && g.c === c), y);
assert.equal(at('Buffalo', 'erie', 1820), 'niagara'); assert.equal(at('Buffalo', 'erie', 1821), 'erie');
assert.equal(at('Ithaca', 'tompkins', 1816), 'seneca'); assert.equal(at('Ithaca', 'tompkins', 1817), 'tompkins');
assert.equal(at('Mineola', 'nassau', 1898), 'queens');

// Old ANSEL files keep their accents
const ansel = new Uint8Array([...Buffer.from('0 HEAD\n1 CHAR ANSEL\n0 @I1@ INDI\n1 NAME Ren'), 0xe2, 0x65, ...Buffer.from(' /X/\n')]);
assert.ok(core.decode(ansel.buffer).includes('René'));

// Family Tree Maker's _FREL / _MREL tags separate adoptive from birth parents
const ged = ['0 HEAD', '1 CHAR UTF-8',
  ...[1, 2, 3, 4, 5].flatMap(i => [`0 @I${i}@ INDI`, `1 NAME Test ${i} /Sample/`, '1 BIRT', `2 DATE ${i === 1 ? 1900 : 1870}`, '1 DEAT', '2 DATE 1950']),
  '0 @F1@ FAM', '1 HUSB @I2@', '1 WIFE @I3@', '1 CHIL @I1@', '2 _FREL Natural', '2 _MREL Natural',
  '0 @F2@ FAM', '1 HUSB @I4@', '1 WIFE @I5@', '1 CHIL @I1@', '2 _FREL Adopted', '2 _MREL Adopted', '0 TRLR'].join('\n');
const tree = core.parse(ged), ids = mode => [...core.ancestors(tree.byId.get('I1'), mode).keys()].map(p => p.id).sort().join();
assert.equal(ids('all'), 'I1,I2,I3,I4,I5'); assert.equal(ids('birth'), 'I1,I2,I3'); assert.equal(ids('adopt'), 'I1,I4,I5');
// Relationship names, and burials that reach the timeline but never the map
const fam = (n, h, w, ...kids) => [`0 @F${n}@ FAM`, `1 HUSB @P${h}@`, `1 WIFE @P${w}@`, ...kids.map(k => `1 CHIL @P${k}@`)];
const kinTree = core.parse(['0 HEAD', '1 CHAR UTF-8', ...Array.from({ length: 16 }, (_, i) => i + 1).flatMap(i => [`0 @P${i}@ INDI`, `1 NAME Test ${i} /Sample/`, `1 SEX ${i % 2 ? 'M' : 'F'}`, ...(i === 1 ? ['1 BURI', '2 DATE 1901', '2 PLAC Ithaca, Tompkins, New York'] : [])]),
  ...fam(1, 1, 2, 3, 5), ...fam(2, 3, 4, 7, 8), ...fam(3, 5, 6, 9), ...fam(4, 7, 10, 11), ...fam(5, 3, 12, 13), ...fam(6, 9, 14, 15), '0 TRLR'].join('\n'));
const P = i => kinTree.byId.get('P' + i), kin = (a, b) => core.kin(P(a), P(b), 'all')?.l ?? null;
for (const [a, b, want] of [[11, 1, 'great-grandfather'], [7, 8, 'sister'], [7, 13, 'half brother'], [7, 5, 'uncle'], [11, 5, 'great-uncle'], [5, 7, 'nephew'], [7, 9, '1st cousin'], [11, 9, '1st cousin once removed'], [11, 15, '2nd cousin'], [1, 11, 'great-grandson'], [3, 7, 'son'], [11, 16, null], [11, 11, 'starting person']]) assert.equal(kin(a, b), want, `${b} to ${a}`);
assert.equal(P(1).ev.length, 0); assert.deepEqual(P(1).late.map(e => [e.l, e.d.a]), [['buried', 1901]]);

// One person: events as [tag, date, place], then who may be living, which records are kept, and where the map puts them
const one = (...ev) => core.parse(['0 HEAD', '1 CHAR UTF-8', '0 @I1@ INDI', '1 NAME Test /Sample/', ...ev.flatMap(([t, d, pl]) => [`1 ${t}`, `2 DATE ${d}`, ...(pl ? [`2 PLAC ${pl}`] : [])]), '0 TRLR'].join('\n')).P[0];
const IT = 'Ithaca, Tompkins, New York', LO = 'Lockport, Niagara, New York', OH = 'Columbus, Franklin, Ohio', life = (...ev) => one(['BIRT', 1820], ...ev, ['DEAT', 1880]);
assert.equal(one(['RESI', 'AFT 1900']).living, true); assert.equal(one(['CENS', 1910], ['CENS', 1940]).living, false); assert.equal(one(['CENS', core.NOW - 50]).living, true);
assert.equal(one(['BIRT', 1850], ['CENS', 1910], ['DEAT', 'AFT 1900']).ev.length, 3); assert.equal(one(['BIRT', 1850], ['CENS', 1910], ['DEAT', 1900]).ev.length, 2);
for (const [p, y, want] of [
  [one(['BIRT', 'BEF 1850'], ['CENS', 1840, IT], ['DEAT', 1890]), 1845, IT],
  [life(['RESI', 'FROM 1840 TO 1860', IT], ['CENS', 1850, LO]), 1865, IT], // the longer stay ended later
  [life(['RESI', 'AFT 1850', IT]), 1850, ''], [life(['RESI', 'AFT 1850', IT]), 1851, IT], [life(['RESI', 'FROM 1850', IT]), 1850, IT],
  [life(['RESI', 'JAN 1850', IT], ['RESI', 'DEC 1850', OH]), 1855, OH], [life(['RESI', 1850, IT], ['RESI', 1850, OH]), 1855, IT],
]) assert.equal(core.where(p, y, gaz.resolve).at.map(a => a.e.pl).join('|'), want, `${p.ev.map(e => e.d.raw)} in ${y}`);
// A long value split at a space, and a tag with no name
const split = core.parse('0 HEAD\n0 @I1@ INDI\n1 BIRT\n2 DATE 1850\n2 PLAC Town of\n3 CONC  Kingston, Ulster, New York\n1 _\n2 DATE 1851\n0 TRLR').P[0];
assert.equal(split.ev[0].pl, 'Town of Kingston, Ulster, New York'); assert.equal(split.ev[1].l, 'record');

// Every reservoir the page names by year is in the map data
const named = /RES = (\{[^}]*\})/.exec(fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8'))[1].match(/\d{4}/g).map(Number);
assert.deepEqual([...new Set(read('data.json').water.map(w => w[0]))].filter(Boolean), named);

assert.throws(() => core.parse('hello'), /does not look like a GEDCOM/);

// County details: a page for all 62 counties, seats in date order, and censuses that add up to the published state totals
const info = JSON.parse(fs.readFileSync(__dirname + '/../data/counties.json')), pop = JSON.parse(fs.readFileSync(__dirname + '/../data/population.json'));
assert.equal(Object.keys(pop).length, 62); assert.deepEqual(Object.keys(info).filter(c => info[c].web).sort(), Object.keys(pop).sort());
for (const [c, i] of Object.entries(info)) { const y = (i.seats || []).map(s => s[0]); assert.deepEqual(y, [...new Set(y)].sort((a, b) => a - b), c); }
for (const [y, t] of [[1790, 340120], [1850, 3097394], [1890, 6003174 - 5321], [1900, 7268894], [1950, 14830192], [2020, 20201249]]) assert.equal(Object.values(pop).reduce((n, p) => n + (p[y] || 0), 0), t, y); // 1890: reservations counted outside the counties

for (const [n, y, want] of [['Ossining', 1900, 'Sing Sing'], ['Ossining', 1901, 'Ossining'], ['Ossining', 1800, 'Ossining'], ['Johnson City', 1910, 'Lestershire'], ['Albany', 1880, 'Albany']]) assert.equal(gaz.called(n, y), want);
assert.deepEqual([['Hudson Falls', 1900], ['Hudson Falls', 1920], ['Watkins Glen', 1925], ['Watkins Glen', 1926]].map(q => gaz.called(...q)), ['Sandy Hill', 'Hudson Falls', 'Watkins', 'Watkins Glen']);
for (const [d, want] of [['1731/2', 1732], ['1739/0', 1740], ['1850/1', 1850], ['1850/1/12', 1850]]) assert.deepEqual([core.date(d).a, core.date(d).b], [want, want], d);
for (const s of ['E.D. 12, Albany, New York', 'Assembly District 3, Albany, New York', 'Precinct 2, Albany, New York']) assert.equal(gaz.resolve(s, 1900).g?.n, 'Albany', s);
console.log(`ok: ${places.length} places, ${dates.length} dates, county history, ANSEL, adoptive links`);
