// Puts the page, code, map data and fonts together into one self-contained HTML file: dist/index.html
//
//   node build.js                                        the plain page
//   node build.js --header top.html --footer foot.html   the same page with a site's own bars, as dist/site.html
//   node build.js --data work                            use freshly built data instead of data/
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.resolve(__dirname, f), 'utf8');
const arg = name => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const RELEASED = '25 December 2026'; // shown at the foot of the page with the version in package.json; change both on each release
const dir = arg('--data') || 'data';
const D = JSON.parse(read(dir + '/data.json')), born = JSON.parse(read(dir + '/born.json'));

// Canal names: the source file splits some canals into sections with working names.
const canalName = n => {
  if (/^Feeder/.test(n)) return 'Chemung Canal';
  if (/^(Delaware and Hudson|Chenango Extension|Oneida River)/.test(n)) return n.replace(/Extension/, 'Canal').replace(/Hudson$/, 'Hudson Canal').replace('Improvement', '').trim();
  if (/^Black River/.test(n)) return 'Black River Canal';
  return n.replace(/ ?\(.*\)/, '').trim();
};
D.canals = D.canals.filter(c => !/^(Seneca|Oneida) Lake$/.test(c[2])).map(([open, close, name, d]) => [open, close, canalName(name), d]);

// "created from X and Y", for the facts list. The twelve counties of 1683 have no parent county to name.
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\bAnd\b/g, 'and');
D.born = {};
for (const id in born) {
  const m = /created from ([^.;]+)/.exec(born[id][1]);
  if (m && born[id][0] > 16840000) D.born[id] = title(m[1]);
}

// County seats, links and census counts, for the box that opens when a county is chosen
const counties = JSON.parse(read(dir + '/counties.json')), population = JSON.parse(read(dir + '/population.json'));
D.info = {};
for (const id in counties) D.info[id] = { ...counties[id], pop: population[id] || {} };

// Cities and larger towns, with a size group for each census from 1790
D.cities = JSON.parse(read(dir + '/cities.json'));
// Places that changed their name: [name now, county, old name, first year of the old name, first year of the new one]
D.was = JSON.parse(read(dir + '/oldnames.json')).map(o => [o.now, o.county, o.was, o.from, o.to]);

// Village counts from the gazetteer of 1860, for the years before the census counted most villages on their own
const places = D.gaz.split('\n').map(l => l.split('|')).map(([n, c, x, y, k, h]) => ({ n, c, x: +x, y: +y, k, was: D.hist[+h] }));
const group = n => [2500, 5000, 25000].filter(v => n >= v).length;
for (const v of JSON.parse(read(dir + '/villages.json'))) {
  let row = D.cities.find(c => c[0] === v.n);
  if (!row) { const same = places.filter(p => p.n === v.n && p.c === v.county), p = same.find(p => p.k === 'c') || same[0]; D.cities.push(row = [v.n, p.x, p.y, '0'.repeat(23)]); }
  row[4] = group(v.pop);
}

// County seats on the map: [county, first year, last year, name, x, y]. A seat with no point in the place list is left off.
// A seat whose place changed its name is kept under today's name, and the page calls it by the name of the year.
const AT = { Richmondtown: 'Richmond', 'near Mineola': 'Mineola' }; // seats the place list has under another name
D.seats = [];
for (const id in counties) (counties[id].seats || []).forEach(([from, text], i, all) => {
  if (/^(none|no official)/.test(text)) return;
  for (const part of text.replace(/\([^)]*\)/g, '').replace(/,? (with|in turn|in dispute|in North).*$/, '').split(/ and |, /)) {
    const name = part.trim().replace(/^New York City$/, 'New York'), renamed = new RegExp(name + ' \\(now ([^)]*)\\)').exec(text), old = /\(then ([^)]*)\)/.exec(text), now = D.was.find(w => w[2] === name && w[1] === id)?.[0];
    const find = n => { const a = places.filter(p => p.n === n && (p.c === id || p.was.includes(id))); return a.find(p => p.k === 'c') || a[0]; };
    const p = find(now || AT[name] || name) || renamed && find(renamed[1]);
    if (p) D.seats.push([id, from, all[i + 1] ? all[i + 1][0] : 9999, old ? old[1] : now || name, p.x, p.y]); else if (process.argv.includes('--verbose')) console.log('no point for the seat', id, from, text);
  }
});

// Hill shading: one grey picture and where it sits on the map
D.relief = { ...JSON.parse(read(dir + '/relief.json')), src: 'data:image/webp;base64,' + fs.readFileSync(path.resolve(__dirname, dir, 'relief.webp')).toString('base64') };

const font = (name, weight, file) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'node_modules', file)).toString('base64')}) format("woff2");font-weight:${weight};font-display:swap}`;
const put = (html, mark, text) => { if (!html.includes(mark)) throw Error(mark + ' is missing from page.html'); return html.split(mark).join(text); };

let html = read('src/page.html');
html = put(html, '/*FONTS*/', [
  ...[['Besley', 'besley'], ['Libre Franklin', 'libre-franklin'], ['Lexend', 'lexend']].map(([n, f]) => font(n + ' Variable', '100 900', `@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`)),
  ...[['Atkinson Hyperlegible', 'atkinson-hyperlegible'], ['OpenDyslexic', 'opendyslexic']].flatMap(([n, f]) => [400, 700].map(w => font(n, w, `@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`))),
].join('\n'));
const { version } = JSON.parse(read('package.json')); html = put(put(html, '/*VERSION*/', version + ', ' + RELEASED), '/*NUMBER*/', version);
// The policy line lists the fingerprint of each script below, so the browser runs these and nothing else:
// not a script a web host adds on the way out, and not one inside a --header or --footer file.
const scripts = { KIT: read('../../shared/display-kit/display.js'), CORE: read('src/core.js'), APP: read('src/app.js') };
html = put(html, '/*SCRIPTS*/', Object.values(scripts).map(s => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`).join(' '));
html = put(html, '/*KIT*/', scripts.KIT);
html = put(html, '/*CORE*/', scripts.CORE);
html = put(html, '/*DATA*/', JSON.stringify(D).replace(/</g, '\\u003c'));
html = put(html, '/*APP*/', scripts.APP);

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
const write = (name, text) => { fs.writeFileSync(path.join(__dirname, 'dist', name), text); console.log(`dist/${name}  ${(text.length / 1e6).toFixed(2)} MB`); };
write('index.html', html.replace('<!--CONTACT-->', ''));

// --contact: a sentence for people who would rather not use GitHub
const header = arg('--header'), footer = arg('--footer'), contact = arg('--contact');
if (header || footer || contact) {
  const part = f => f ? fs.readFileSync(f, 'utf8').trim() : '';
  write('site.html', put(put(put(html, '<!--CONTACT-->', part(contact) && ' ' + part(contact)), '<body>', '<body>' + part(header)), '</main>\n', '</main>' + part(footer) + '\n'));
}
