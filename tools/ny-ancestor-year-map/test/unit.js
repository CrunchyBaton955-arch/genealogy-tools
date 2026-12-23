// Place, date and file-reading rules. Run: npm test
// Every name and place here is made up for the test or is a well-known New York place. Never add lines from a real tree.
const assert = require('assert'), fs = require('fs'), path = require('path');
const core = require('../src/core.js');
const gaz = core.gazetteer(JSON.parse(fs.readFileSync(path.join(__dirname, '../data/data.json'), 'utf8')));

// place, year, expected: "town/county today@county then", "co county", "amb" (asks), "st" (state only), "out", "unk"
const show = (s, y) => { const r = gaz.resolve(s, y); return r.k === 'pt' ? `${r.g.n}/${r.g.c}@${gaz.at(r.g, y)}` : r.k === 'co' ? 'co ' + r.c : r.k; };
const places = [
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
];
for (const [s, y, want] of places) assert.equal(show(s, y), want, `${s} in ${y}`);

// date text, then first year, last year, exact, period, before, after
const dates = [
  ['ABT 1850', 1850, 1850, 0, 0, 0, 0], ['BET 1850 AND 1855', 1850, 1855, 0, 0, 0, 0], ['FROM 1850 TO 1855', 1850, 1855, 0, 1, 0, 0],
  ['12 FEB 1731/32', 1732, 1732, 1, 0, 0, 0], ['BEF 1900', 1900, 1900, 0, 0, 1, 0], ['AFT 1920', 1920, 1920, 0, 0, 0, 1],
  ['@#DJULIAN@ 3 MAR 1700', 1700, 1700, 1, 0, 0, 0], ['1850-1855', 1850, 1855, 0, 0, 0, 0], ['12/03/1850', 1850, 1850, 1, 0, 0, 0],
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
assert.throws(() => core.parse('hello'), /does not look like a GEDCOM/);

console.log(`ok: ${places.length} places, ${dates.length} dates, county history, ANSEL, adoptive links`);
