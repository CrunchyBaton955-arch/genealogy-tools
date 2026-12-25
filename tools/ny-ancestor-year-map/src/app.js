{
const $ = i => document.getElementById(i), D = JSON.parse($('data').textContent), Z = core.gazetteer(D);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Y0 = 1683, Y1 = core.NOW, RES = { 1898: 'Indian Lake', 1906: 'New Croton', 1912: 'Delta', 1915: 'Ashokan and Hinckley', 1917: 'Kensico', 1925: 'Stillwater', 1926: 'Schoharie', 1930: 'Great Sacandaga', 1950: 'Rondout', 1954: 'Neversink', 1955: 'Pepacton', 1964: 'Cannonsville', 1965: 'Allegheny' };
$('resl').textContent = Object.entries(RES).map(([y, n]) => `${n} (${y})`).join(', ');
$('year').max = $('slide').max = Y1;
let T = null, demo = true, root = null, year = 1838, anc = null, sel = null, res = [], fixes = new Map(), limit = {}, recYears = [], view1 = 'map', focus = null, branch = null, solo = null, kept = 1838, side = {}, thru = null, recs = null;

/* An invented family, so the page opens working. id, name, sex, child-of-family, events */
const demoTree = () => {
  const I = [
    [1, 'Eleanor /Whitlock/', 'F', 1, 'BIRT|4 MAY 1931|Rochester, Monroe, New York', 'DEAT|2009|Rochester, Monroe, New York'],
    [2, 'Harold /Whitlock/', 'M', 2, 'BIRT|1902|Lockport, Niagara, New York', 'CENS|1930|Rochester, Monroe, New York', 'DEAT|1971|Rochester, Monroe, New York'],
    [3, 'Marian /Teller/', 'F', 3, 'BIRT|1905|Ithaca, Tompkins, New York', 'DEAT|1988|Rochester, Monroe, New York'],
    [4, 'George /Whitlock/', 'M', 4, 'BIRT|1868|Lockport, Niagara, New York', 'DEAT|1940|Lockport, Niagara, New York'],
    [5, 'Ada /Kessler/', 'F', 5, 'BIRT|1872|Buffalo, Erie, New York', 'DEAT|1951|Lockport, Niagara, New York'],
    [6, 'Frank /Teller/', 'M', 6, 'BIRT|1874|Dryden, Tompkins, New York', 'DEAT|1946|Ithaca, Tompkins, New York'],
    [7, 'Cora /Vandewater/', 'F', 7, 'BIRT|1879|Seneca Falls, Seneca, New York', 'DEAT|1962|Ithaca, Tompkins, New York'],
    [8, 'Silas /Whitlock/', 'M', 8, 'BIRT|9 OCT 1838|Cazenovia, Madison, New York', 'CENS|1860|Lockport, Niagara, New York', 'DEAT|1911|Lockport, Niagara, New York'],
    [9, 'Bridget /Doyle/', 'F', 0, 'BIRT|ABT 1842|Ireland', 'IMMI|1851|New York, New York', 'DEAT|1903|Lockport, Niagara, New York'],
    [10, 'Conrad /Kessler/', 'M', 0, 'BIRT|1840|Baden, Germany', 'IMMI|1866|New York, New York', 'CENS|1870|Buffalo, Erie, New York', 'DEAT|1908|Buffalo, Erie, New York'],
    [11, 'Louisa /Hauck/', 'F', 0, 'BIRT|1846|Buffalo, Erie, New York', 'DEAT|1919|Buffalo, Erie, New York'],
    [12, 'Abram /Teller/', 'M', 9, 'BIRT|1836|Kingston, Ulster, New York', 'CENS|1860|Dryden, Tompkins, New York', 'DEAT|1899|Dryden, Tompkins, New York', 'BURI|1899|Groton, Tompkins, New York'],
    [13, 'Mercy /Coon/', 'F', 10, 'BIRT|1841|Groton, Tompkins, New York', 'DEAT|1917|Dryden, Tompkins, New York'],
    [14, 'Peter /Vandewater/', 'M', 11, 'BIRT|1845|Hudson, Columbia, New York', 'CENS|1870|Seneca Falls, Seneca, New York', 'DEAT|1921|Seneca Falls, Seneca, New York'],
    [15, 'Hannah /Slade/', 'F', 13, 'BIRT|1850|Auburn, New York', 'DEAT|1926|Seneca Falls, Seneca, New York'],
    [16, 'Josiah /Whitlock/', 'M', 0, 'BIRT|1799|Litchfield, Connecticut', 'RESI|1825|Cazenovia, Madison, New York', 'CENS|1850|Cazenovia, Madison, New York', 'DEAT|1866|Cazenovia, Madison, New York'],
    [17, 'Phebe /Lord/', 'F', 15, 'BIRT|1806|Cherry Valley, Otsego, New York', 'DEAT|1872|Cazenovia, Madison, New York'],
    [18, 'Hendrick /Teller/', 'M', 16, 'BIRT|1795|Kingston, Ulster, New York', 'OCCU|1838|Kingston, Ulster, New York', 'DEAT|1861|Kingston, Ulster, New York'],
    [19, 'Maria /Decker/', 'F', 0, 'BIRT|1803|New York', 'DEAT|1870|Kingston, Ulster, New York'],
    [20, 'Amos /Coon/', 'M', 0, 'BIRT|1808|Franklin, New York', 'RESI|1840|Groton, Tompkins, New York', 'DEAT|1877|Groton, Tompkins, New York'],
    [21, 'Lydia /Fuller/', 'F', 0, 'BIRT|1815|Cortland County, New York', 'DEAT|1884|Groton, Tompkins, New York'],
    [22, 'Cornelius /Vandewater/', 'M', 0, 'BIRT|1811|Hudson, Columbia, New York', 'DEAT|1880|Hudson, Columbia, New York'],
    [23, 'Jane /Rowe/', 'F', 0, 'BIRT|1818|Catskill, Greene, New York', 'DEAT|1893|Hudson, Columbia, New York'],
    [26, 'Elijah /Slade/', 'M', 0, 'BIRT|1820|Marietta, Washington, Ohio', 'RESI|1848|Auburn, Cayuga, New York', 'DEAT|1889|Auburn, Cayuga, New York', 'BURI|1889|Auburn, Cayuga, New York'],
    [27, 'Nancy /Beach/', 'F', 0, 'BIRT|1824|Genoa, Cayuga, New York', 'DEAT|1901|Auburn, Cayuga, New York'],
    [30, 'Reuben /Lord/', 'M', 0, 'BIRT|1776|Cherry Valley, Tryon, New York', 'DEAT|1851|Cherry Valley, Otsego, New York'],
    [31, 'Sarah /Finch/', 'F', 0, 'BIRT|1781|Cherry Valley, Montgomery, New York', 'DEAT|1849|Cherry Valley, Otsego, New York'],
    [32, 'Jacobus /Teller/', 'M', 0, 'BIRT|1762|Kingston, Ulster, New York', 'DEAT|1839|Kingston, Ulster, New York'],
    [33, 'Annatje /Elting/', 'F', 0, 'BIRT|1767|New Paltz, Ulster, New York', 'DEAT|1841|Kingston, Ulster, New York']];
  const F = [[1, 2, 3], [2, 4, 5], [3, 6, 7], [4, 8, 9, 'MARR|1862|Lockport, Niagara, New York'], [5, 10, 11], [6, 12, 13], [7, 14, 15], [8, 16, 17, 'MARR|1827|Cazenovia, Madison, New York'], [9, 18, 19], [10, 20, 21], [11, 22, 23], [13, 26, 27], [15, 30, 31], [16, 32, 33]];
  const ev = e => { const [t, d, p] = e.split('|'); return `1 ${t}\n2 DATE ${d}\n2 PLAC ${p}\n`; };
  return '0 HEAD\n1 CHAR UTF-8\n' + I.map(([i, n, s, f, ...e]) => `0 @I${i}@ INDI\n1 NAME ${n}\n1 SEX ${s}\n${f ? `1 FAMC @F${f}@\n` : ''}${e.map(ev).join('')}`).join('')
    + F.map(([i, h, w, m]) => `0 @F${i}@ FAM\n1 HUSB @I${h}@\n1 WIFE @I${w}@\n${m ? ev(m) : ''}${I.filter(x => x[3] === i).map(x => `1 CHIL @I${x[0]}@\n`).join('')}`).join('') + '0 TRLR\n';
};

/* ---------- loading ---------- */
const say = (t, bad) => { $('msg').textContent = t; $('msg').className = bad ? 'bad' : ''; };
function use(text, isDemo) {
  const t = core.parse(text); if (!t.P.length) throw Error('No people were found in that file.');
  // Nothing of the last file stays: not its places in the cache, nor its people in the hidden tabs
  Z.forget(); tdata = null; closeCounty(); for (const i of ['tl', 'ti', 'bars', 'tsum', 'trel', 'cap']) $(i).textContent = '';
  T = t; demo = isDemo; fixes = new Map(); more.clear(); sel = null; focus = solo = thru = null; $('span').value = '';
  root = T.P[0];
  if (core.ancestors(root, 'all').size < 3) { let best = 0; for (const p of T.P.slice(0, 5000)) { const n = core.ancestors(p, 'all').size; if (n > best) best = n, root = p; } }
  $('linkbox').hidden = !T.odd; $('links').value = 'all'; $('set').value = 'anc'; $('living').checked = false;
  $('forget').hidden = isDemo; $('drop').hidden = !isDemo;
  // The browser's own suggestion list slows down past a few thousand names; typing a full name still works.
  suggest(); regroup();
  if (!isDemo) { year = busiest(); home(); }
  setYear(year);
}
const suggest = () => { $('people').innerHTML = T.P.filter(shown).slice(0, 4000).map(p => `<option value="${esc(tag(p))}">`).join(''); };
const tag = p => !shown(p) ? `Living person · ${p.id}` : `${p.n}${p.b || p.d ? ` (${p.b ? p.b.a : ''}–${p.d ? p.d.b : ''})` : ''} · ${p.id}`;
const people = () => { const v = $('set').value, s = v === 'branch' && branch || side[v] || anc; return v === 'all' ? T.P : T.P.filter(p => s.has(p)); };
const nameOf = p => shown(p) ? p.n : 'Living person';
const shown = p => $('living').checked || !p.living;
const rs = (s, y) => fixes.get(s) || Z.resolve(s, y);
const onMap = r => r.k === 'pt' || r.k === 'co';
function regroup() {
  recs = null; const mode = $('links').value; anc = core.ancestors(root, mode);
  side = { pat: new Set(), mat: new Set() }; for (const x of core.parents(root, mode)) { const s = side[{ M: 'pat', F: 'mat' }[x.p.sex]]; if (s) for (const p of core.ancestors(x.p, mode).keys()) if (p !== root) s.add(p); }
  for (const i of ['pat', 'mat']) { $('set-' + i).hidden = $('set-' + i).disabled = !side[i].size; if (!side[i].size && $('set').value === i) $('set').value = 'anc'; }
  // A branch: the line between the starting person and the chosen one, and everyone above the chosen one
  const b = focus && focus !== root, kn = b && core.kin(root, focus, mode);
  branch = b ? new Set([...(kn ? [...kn.up, ...kn.down] : []), ...core.ancestors(focus, mode).keys()]) : null;
  $('setb').hidden = $('setb').disabled = !b; $('setb').textContent = b ? `Branch of ${nameOf(focus)}` : 'Branch'; if (!b && $('set').value === 'branch') $('set').value = 'anc';
  $('root').value = tag(root); $('focus').value = tag(focus || root); $('solo').value = solo ? tag(solo) : '';
  const s = new Set(); for (const p of people()) if (shown(p)) for (const e of p.ev) if (e.pl && e.d.ex && onMap(rs(e.pl, e.d.a))) s.add(e.d.a);
  recYears = [...s].filter(y => y >= Y0).sort((a, b) => a - b); fileSpots = placesInFile();
}
function busiest() {
  let b = 0, by = 1850;
  for (let y = 1690; y <= Y1; y += 10) { let n = 0; for (const p of people()) if (shown(p)) { const w = core.where(p, y, rs); if (w.s === 'yes') n += w.at.some(a => onMap(a.r)) ? w.guess ? .3 : 1 : 0; } if (n > b) b = n, by = y; }
  return by;
}
async function load(f) {
  if (!f) return;
  if (/\.(ftm|ftmb|rmtree|rmgc|paf|ged7z|gdz|zip)$/i.test(f.name)) return say('That is a program file or an archive, not a GEDCOM. Export a GEDCOM (.ged) from your program and load that.', 1);
  say('Reading your file…'); await new Promise(r => setTimeout(r, 30));
  try {
    use(core.decode(await f.arrayBuffer()), false);
    say(`${T.P.length.toLocaleString()} people read. ${T.P.some(p => p.living) ? T.P.filter(p => p.living).length.toLocaleString() + ' may be living and are left off.' : ''} ${shown(root) ? 'Check the starting person below.' : 'The starting person may be living, so the name is hidden. Type another name below, or tick "Include people who may be living" to see it.'}`);
  } catch (e) { say(e.message || 'That file could not be read.', 1); }
}
$('file').onchange = e => { load(e.target.files[0]); e.target.value = ''; };
$('forget').onclick = () => { year = 1838; home(); use(demoTree(), true); say('Your file has been forgotten. This is the invented example again.'); };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); load(e.dataTransfer?.files[0]); });

/* ---------- controls ---------- */
// The All years tab draws today's map, or the map of the last year asked for, and keeps the other tabs' year for the way back
function setYear(y) { const n = Math.max(Y0, Math.min(Y1, Math.round(y) || year)); if (view1 !== 'all') year = n; else if (thru === null) { kept = n; year = Y1; } else year = thru = n; yearBox(); limit = {}; draw(); }
function yearBox() { // in All years the year is there only for "up through"
  const all = view1 === 'all', off = all ? thru === null : view1 !== 'map'; $('year').value = $('slide').value = year; $('ybox').hidden = $('slide').hidden = off;
  $('ybox').firstChild.textContent = all ? 'Up through' : 'Year'; $('slide').setAttribute('aria-label', all ? 'Up through the year' : 'Year');
}
$('span').onchange = e => { thru = e.target.value ? kept : null; year = thru ?? Y1; sel = null; $('cap').hidden = true; limit = {}; yearBox(); draw(); };
document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => setYear(year + +b.dataset.s));
$('year').onchange = e => setYear(+e.target.value); $('year').onkeydown = e => { if (e.key === 'Enter') setYear(+e.target.value); };
let raf = 0; $('slide').oninput = e => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setYear(+e.target.value)); };
$('prevr').onclick = () => { const y = recYears.filter(y => y < year).at(-1); if (y) setYear(y); };
$('nextr').onclick = () => { const y = recYears.find(y => y > year); if (y) setYear(y); };
const find = s => { const v = s.trim(), k = core.norm(v); return T.P.find(p => tag(p) === v) || (k && T.P.find(p => core.norm(p.n) === k)) || (k && T.P.find(p => core.norm(p.n).includes(k))) || null; };
// Safari does not send a change event on Enter, so Enter runs the choice itself. One entry never runs twice.
const pick = (id, run) => {
  const b = $(id); let done = null, typing = false; const go = () => { typing = false; if (b.value === done) return; run(b.value); done = b.value; };
  // The suggestion list can take the focus and give it back in mid-word: selecting then would wipe what was typed
  b.onfocus = () => { if (!typing) b.select(); }; b.oninput = () => { done = null; typing = true; }; b.onchange = go;
  b.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
};
pick('root', v => {
  const p = find(v);
  if (p) { root = p; focus = solo = null; $('set').value = 'anc'; sel = null; } regroup(); draw();
});
for (const i of ['set', 'links', 'living']) $(i).onchange = () => { sel = null; $('cap').hidden = true; if (i === 'living') suggest(); if (i === 'set' && solo) return follow(null); regroup(); draw(); };

/* ---------- map geometry ---------- */
const NS = 'http://www.w3.org/2000/svg', svg = $('svg');
const verPath = D.cv.map(() => null);
const pathOf = i => verPath[i] ??= D.cv[i][7].map(poly => poly.map(ring => {
  let s = '', first = true;
  for (const a of ring) {
    const r = a < 0, arc = D.arcs[r ? ~a : a]; let x = 0, y = 0; const pts = [];
    for (let j = 0; j < arc.length; j += 2) pts.push([x += arc[j], y += arc[j + 1]]);
    if (r) pts.reverse();
    for (const p of first ? pts : pts.slice(1)) { s += (first ? 'M' : 'L') + p[0] + ' ' + p[1]; first = false; }
  }
  return s + 'Z';
}).join('')).join('');
const active = Y => { const k = Y * 1e4 + 1231, o = []; D.cv.forEach((v, i) => { if (v[2] <= k && k <= v[3]) o.push(i); }); return o; };
const born = {}; D.cv.forEach(v => { if (!born[v[0]] || v[2] < born[v[0]]) born[v[0]] = v[2]; });
const ended = {}; D.cv.forEach(v => { ended[v[0]] = Math.max(ended[v[0]] || 0, v[3]); });
const nameIn = (id, Y) => { const k = Y * 1e4 + 1231, v = D.cv.find(v => v[0] === id && v[2] <= k && k <= v[3]); return v ? v[1] : Z.cname.get(id); };
svg.innerHTML = `<g id="base" class="base"><path d="${D.land}" fill="var(--land)" fill-rule="evenodd"/><path d="${D.states}" fill="none" stroke="var(--soft)" stroke-width="1" opacity=".6"/><g id="cty"></g><image id="relief" class="relief" x="${D.relief.x}" y="${D.relief.y}" width="${D.relief.w}" height="${D.relief.h}" preserveAspectRatio="none" href="${D.relief.src}"/>
<path id="riv" d="${D.rivers}" fill="none" stroke="var(--sealine)" stroke-width="1" opacity=".8"/><g id="water"></g><g id="canal" fill="none" stroke="var(--canal)" stroke-width="2.6" stroke-linejoin="round"></g><g id="rail" fill="none" stroke="var(--ink)"></g><g id="roads" fill="none" stroke="var(--road)" stroke-linejoin="round"><path d="${D.roads[0]}" stroke-width="2"/><path d="${D.roads[1]}" stroke-width="1.1"/></g><g id="lines" fill="none"></g></g><g id="labels"></g><g id="towns"></g><g id="path"></g><g id="pins"></g>`;
$('water').innerHTML = D.water.map(([y, b, s], i) => `<path class="wb" data-l="${i === 1 ? 'rivers' : 'lakes'}" data-y="${y}" d="${b}" fill-rule="evenodd"/>` + (s ? `<path class="ws" data-l="${i === 1 ? 'rivers' : 'lakes'}" fill="var(--sea)" d="${s}" fill-rule="evenodd"/>` : '')).join('');

/* ---------- layers and reading settings (shared/display-kit/display.js) ---------- */
const line = (c, w, x = '') => `<svg width="26" height="10"><path d="M0 5H26" stroke="${c}" stroke-width="${w}"/>${x}</svg>`, block = (f, x = '') => `<svg width="26" height="14"><rect x="1" y="1" width="24" height="12" rx="3" fill="${f}" stroke="var(--sealine)" ${x}/></svg>`;
/* Marks for named places. Each kind has its own shape as well as its own color; circles are kept for the visitor's own places. */
const MARK = {
  c3: { r: 6, d: 'M-5 -5H5V5H-5Z' }, c2: { r: 8, d: 'M0 -7.6L7.8 5.8H-7.8Z' }, c1: { r: 7, d: 'M0 -6.8L6.8 0L0 6.8L-6.8 0Z' }, c0: { r: 5.5, d: 'M-1.8 -5.4H1.8V-1.8H5.4V1.8H1.8V5.4H-1.8V1.8H-5.4V-1.8H-1.8Z' },
  own: { r: 4, d: 'M-3.6 0A3.6 3.6 0 1 0 3.6 0A3.6 3.6 0 1 0 -3.6 0Z' }, seat: { r: 7, d: 'M0 -7L1.9 -2.4L6.7 -2.2L2.9 .9L4.1 5.7L0 3L-4.1 5.7L-2.9 .9L-6.7 -2.2L-1.9 -2.4Z' }
};
const mark = (kind, x, y, z = 1) => `<path class="m ${kind}" d="${MARK[kind].d}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${z === 1 ? '' : ` scale(${z.toFixed(2)})`}"/>`;
const swatch = kind => `<svg width="26" height="20" aria-hidden="true">${mark(kind, 13, 10)}</svg>`, SIZES = ['Villages, 500 to 2,500', 'Places, 2,500 to 5,000', 'Places, 5,000 to 25,000', 'Cities, 25,000 and up'];
const layerOn = displayKit.layers($('layers'), [
  ['lakes', 'Lakes and ponds', 1, block('var(--sea)')], ['rivers', 'Rivers', 1, line('var(--sealine)', 2)], ['dry', 'Reservoirs not built yet', 1, block('none', 'stroke-dasharray="3 3"')],
  ['canals', 'Canals', 1, line('var(--canal)', 3)], ['rail', 'Railroads', 1, line('var(--ink)', 1.6, '<path d="M0 5H26" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 5"/>')], ['roads', 'Today\'s highways', 0, line('var(--road)', 2.4)],
  ['relief', 'Hills and valleys', 0, '<svg width="26" height="14"><path d="M1 13L8 3L12 8L17 1L25 13Z" fill="var(--soft)"/></svg>'], ['clines', 'County lines', 1, line('var(--cty)', 1.4)], ['ccolors', 'County colors', 1, '<svg width="26" height="14"><path d="M1 1H13V13H1z" fill="var(--w1)"/><path d="M13 1H25V13H13z" fill="var(--w2)"/></svg>'], ['cnames', 'County names', 1], ['pnames', 'Names beside pins', 1],
  ['ptree', 'Every place in your file', 1, swatch('own')], ['seats', 'County seats', 1, swatch('seat')], ...[3, 2, 1, 0].map(c => ['c' + c, SIZES[c], 1, swatch('c' + c)]),
], { own: 'ny-year-map', onChange: () => draw() });
document.querySelectorAll('[data-mark]').forEach(e => { e.insertAdjacentHTML('afterbegin', swatch(e.dataset.mark)); });
/* How wide the chosen typeface runs, so map labels never overlap. */
let zs = 1, wide = .56; const ctx = document.createElement('canvas').getContext('2d'), RULER = 'Montgomery Schenectady St. Lawrence';
const reading = displayKit.reading($('read'), { own: 'ny-year-map', onChange: () => { measure(); if (res.map) draw(); } });
function measure() {
  zs = reading.scale(); const cs = getComputedStyle(document.documentElement), w = (v, b) => { ctx.font = `${b} 100px ${cs.getPropertyValue(v)}`; return ctx.measureText(RULER).width / RULER.length / 100; };
  const b = document.documentElement.dataset.dbold; wide = Math.max(w('--body', b ? 800 : 650), w('--head', b ? 750 : 500)) * 1.03;
}
for (const i of ['laybox', 'readbox']) $(i).addEventListener('keydown', e => { if (e.key === 'Escape') { $(i).open = false; $(i).querySelector('summary').focus(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#readbox')) $('readbox').open = false; });

/* ---------- view ---------- */
let W = 800, H = 600, k = 1, tx = 0, ty = 0, k0 = 1;
const [bx0, by0, bx1, by1] = D.bbox;
function fit() { const m = W < 600 ? 10 : 26; k0 = Math.min((W - 2 * m) / (bx1 - bx0), (H - 2 * m) / (by1 - by0)); }
function home() { fit(); k = k0; tx = W / 2 - k * (bx0 + bx1) / 2; ty = H / 2 - k * (by0 + by1) / 2; }
function clamp() {
  k = Math.max(k0 * .9, Math.min(k0 * 60, k));
  const cx = (W / 2 - tx) / k, cy = (H / 2 - ty) / k, x = Math.max(bx0, Math.min(bx1, cx)), y = Math.max(by0, Math.min(by1, cy));
  tx = W / 2 - k * x; ty = H / 2 - k * y; svg.classList.toggle('in', k > k0 * 1.05);
}
function zoom(f, x = W / 2, y = H / 2) { const n = Math.max(k0 * .9, Math.min(k0 * 60, k * f)); tx = x - (x - tx) * n / k; ty = y - (y - ty) * n / k; k = n; view(); }
function view() {
  clamp(); $('base').setAttribute('transform', `translate(${tx} ${ty}) scale(${k})`);
  const z = k / k0, show = (e, v) => { e.style.display = v ? '' : 'none'; };
  svg.querySelectorAll('.ws').forEach(e => show(e, layerOn(e.dataset.l) && z > 2.4));
  svg.querySelectorAll('.wb').forEach(e => show(e, e.classList.contains('dry') ? layerOn('dry') && z > 1.8 : layerOn(e.dataset.l)));
  for (const [i, l] of [['riv', 'rivers'], ['canal', 'canals'], ['rail', 'rail'], ['roads', 'roads'], ['relief', 'relief']]) show($(i), layerOn(l));
  pins(); towns();
}
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
  const m = b.dataset.m, s = Math.min(W, H) * .3;
  if (m === 'in') return zoom(1.7); if (m === 'out') return zoom(1 / 1.7); if (m === 'home') { home(); return view(); }
  tx += m === 'left' ? s : m === 'right' ? -s : 0; ty += m === 'up' ? s : m === 'down' ? -s : 0; view();
});
const ptr = new Map(); let moved = 0;
svg.onpointerdown = e => { if (e.button) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; };
svg.onpointermove = e => {
  if (e.pointerType === 'mouse' && !e.buttons) ptr.delete(e.pointerId); // let go outside the map
  const p = ptr.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY];
  if (ptr.size === 1) {
    if (e.pointerType === 'touch' && k <= k0 * 1.05) return;
    moved += Math.abs(n[0] - p[0]) + Math.abs(n[1] - p[1]); if (moved > 5 && !svg.hasPointerCapture(e.pointerId)) { svg.setPointerCapture(e.pointerId); svg.classList.add('drag'); }
    tx += n[0] - p[0]; ty += n[1] - p[1]; ptr.set(e.pointerId, n); view();
  } else if (ptr.size === 2) {
    const o = [...ptr.entries()].find(q => q[0] !== e.pointerId)[1], r = svg.getBoundingClientRect(), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const f = d(n, o) / Math.max(1, d(p, o)); ptr.set(e.pointerId, n); moved = 9; zoom(f, (n[0] + o[0]) / 2 - r.left, (n[1] + o[1]) / 2 - r.top);
  }
};
svg.onpointerup = svg.onpointercancel = e => { ptr.delete(e.pointerId); svg.classList.remove('drag'); };
// The wheel zooms where the pointer is. A scroll of the page that runs onto the map or tree stays a page scroll until it pauses,
// and once everything is in view, scrolling further out moves the page again, so nobody gets stuck.
let paging = -1e9; const wheelPx = e => e.deltaY * (e.deltaMode ? 32 : 1), wheelBy = e => Math.exp(-wheelPx(e) * (e.ctrlKey ? .01 : .0022)), sideways = e => e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
addEventListener('wheel', e => { if (!e.target.closest?.('#svg, #tree')) paging = e.timeStamp; }, { passive: true, capture: true });
const passing = e => { if (e.ctrlKey || e.metaKey || e.timeStamp - paging > 250) return false; paging = e.timeStamp; return true; };
svg.addEventListener('wheel', e => {
  const pinch = e.ctrlKey || e.metaKey; if (passing(e) || !pinch && !sideways(e) && e.deltaY > 0 && k <= k0 * 1.001) return;
  e.preventDefault(); if (sideways(e) && !pinch) { tx -= e.deltaX || e.deltaY; return view(); }
  const r = svg.getBoundingClientRect(); zoom(wheelBy(e), e.clientX - r.left, e.clientY - r.top); // back out stops at the whole state
  if (!pinch && k < k0) home(), view();
}, { passive: false });
svg.ondblclick = e => { const r = svg.getBoundingClientRect(); zoom(2, e.clientX - r.left, e.clientY - r.top); };

/* ---------- drawing ---------- */
let act = [], spots = [], pinBox = [], busy = new Set();
function compute() {
  const out = { map: [], out: [], un: [], silent: [], living: 0, nodate: 0 }, all = $('set').value === 'all';
  for (const p of people()) {
    const w = core.where(p, year, rs);
    if (w.s === 'no') continue; if (!shown(p)) { if (w.s === 'yes') out.living++; continue; }
    if (w.s === 'nodate') { out.nodate++; continue; }
    const g = anc.get(p), base = { p, guess: w.guess, g: g ? g.g : 999, rel: g ? core.rel(g.g, p.sex) + (g.k ? `, through ${g.k === 'adoptive' ? 'an adoptive' : g.k === 'foster' ? 'a foster' : g.k === 'step' ? 'a step' : 'a non-birth'} link` : '') : '' };
    if (!w.at.length) { out.silent.push({ ...base, next: w.next }); continue; }
    for (const a of w.at) {
      const o = { ...base, ...a, r: a.r };
      if (onMap(a.r)) {
        if (a.r.k === 'pt') { const g = a.r.g; o.key = 'p' + g.i; o.x = g.x; o.y = g.y; o.name = Z.called(g.n, year); if (o.name !== g.n) o.nowName = g.n; o.then = Z.at(g, year); o.now = g.c; }
        else {
          const v = D.cv.filter(v => v[0] === a.r.c), t = year * 1e4 + 1231, q = v.find(v => v[2] <= t && t <= v[3]) || (t < v[0][2] ? v.reduce((a, b) => a[2] < b[2] ? a : b) : v.reduce((a, b) => a[3] > b[3] ? a : b));
          o.key = 'c' + a.r.c; o.x = q[4]; o.y = q[5]; o.county = 1; o.name = q[1] + ' County'; if (t < q[2]) o.early = q[2];
        }
        out.map.push(o);
      } else (a.r.k === 'out' ? out.out : out.un).push(o);
    }
  }
  const s = (a, b) => a.g - b.g || a.p.n.localeCompare(b.p.n); for (const l of ['map', 'out', 'un', 'silent']) out[l].sort(s);
  return out;
}
function draw() {
  if (view1 === 'time') timeline(); if (view1 === 'tree') tree();
  const whole = view1 === 'all'; res = whole ? everywhere() : compute(); filePlaces = whole ? [] : fileSpots.map(g => ({ n: Z.called(g.n, year), x: g.x, y: g.y, own: 1 })); act = active(year); busy = new Set(res.map.map(o => o.county ? o.key.slice(1) : o.then));
  if (sel && !res.map.some(o => o.key === sel)) sel = null;
  $('cty').innerHTML = act.map(i => { const id = D.cv[i][0], nc = /^nca/.test(id); return `<path data-c="${id}" d="${pathOf(i)}" fill="${nc || !layerOn('ccolors') ? 'none' : `var(--w${D.col[id]})`}" fill-opacity="${busy.has(id) ? 1 : .55}" stroke="${layerOn('clines') ? 'var(--cty)' : 'none'}" stroke-width="1.1" stroke-linejoin="round" fill-rule="evenodd"/>`; }).join('');
  svg.querySelectorAll('.wb').forEach(e => {
    const y = +e.dataset.y, wet = y <= year; e.classList.toggle('dry', !wet);
    e.setAttribute('fill', wet ? 'var(--sea)' : 'none'); e.setAttribute('stroke', 'var(--sealine)'); e.setAttribute('stroke-width', wet ? .8 : 1.4); e.setAttribute('stroke-dasharray', wet ? 'none' : '3 3');
  });
  $('canal').innerHTML = D.canals.filter(c => c[0] <= year && year < c[1]).map(c => `<path d="${c[3]}"/>`).join('');
  const rl = year <= 1911 ? D.rail.filter(r => r[0] <= year).map(r => r[1]).join('') : '';
  $('rail').innerHTML = rl ? `<path d="${rl}" stroke-width="1.1" opacity=".75"/><path d="${rl}" stroke-width="5" stroke-dasharray="1 6" opacity=".55"/>` : '';
  $('sy').textContent = year;
  const n = new Set(res.map.map(o => o.p)).size;
  $('ss').textContent = n ? `${n} ${$('set').value === 'all' ? (n === 1 ? 'person' : 'people') : (n === 1 ? 'ancestor' : 'ancestors')} in New York${demo ? ', from an invented example tree' : ''}` : 'Nobody to place in New York this year';
  if (whole) {
    const ys = res.map.flatMap(o => o.ys), at = new Set(res.map.map(o => o.key)).size, pl = `${at} ${at === 1 ? 'place' : 'places'}`, when = ys.length ? `, ${years(ys)}` : '';
    const on = KINDS.filter(q => kinds.has(q[0])), off = KINDS.filter(q => !kinds.has(q[0])), low = a => and(a.map(q => q[1].toLowerCase())), only = !off.length ? '' : !on.length ? '. No kind of record is ticked' : off.length < 3 ? `. Without ${low(off).replace('everything else', 'other records')}` : `. Only ${low(on).replace('everything else', 'other records')}`;
    $('sy').textContent = thru === null ? 'All years' : `Through ${thru}`; $('ss').textContent = (solo ? `${nameOf(solo)}: ${at ? pl + when : 'no New York place to show'}` : at ? `${n} ${n === 1 ? 'person' : 'people'} in ${pl}${when}` : 'Nobody to place in New York') + only + (demo ? `${only ? '. From' : ', from'} an invented example tree` : '');
  }
  svg.setAttribute('aria-label', whole ? `Map of New York State with places from every year${thru === null ? '' : ` through ${thru}`}` : 'Map of New York State in the chosen year');
  $('copy').textContent = whole ? 'Copy these places as text' : 'Copy this year as text';
  $('prevr').disabled = !recYears.some(y => y < year); $('nextr').disabled = !recYears.some(y => y > year);
  document.querySelectorAll('[data-leg]').forEach(e => { e.hidden = !layerOn(e.dataset.leg) || whole && (thru === null ? ['ptree', 'rail', 'dry'] : ['ptree']).includes(e.dataset.leg); });
  list(); facts(); placeList(); view(); pickList(); if (county) countyBox();
}
/* County names give way to pins and large cities: each moves up or down inside its county, or is left out. */
function labels(used) {
  if (!layerOn('cnames')) { $('labels').innerHTML = ''; return; }
  const o = [];
  for (const i of [...act].sort((a, b) => (busy.has(D.cv[b][0]) - busy.has(D.cv[a][0])) || D.cv[b][6] - D.cv[a][6])) {
    const v = D.cv[i]; if (/^nca/.test(v[0])) continue;
    const r = v[6] * k, x = v[4] * k + tx, y = v[5] * k + ty; if (x < -80 || y < -20 || x > W + 80 || y > H + 20) continue;
    const s = zs * Math.max(11, Math.min(17, r * 2.5 / v[1].length * 1.5)), w = v[1].length * s * wide;
    if (w > r * 2.9 * Math.max(1, zs * wide / .56)) continue;
    const at = dy => [x - w / 2, y + dy - s, x + w / 2, y + dy + 4], dy = [0, .35, -.35, .7, -.7].map(f => f * r).find(d => { const b = at(d); return !used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]); });
    if (dy === undefined) continue; used.push(at(dy));
    o.push(`<text class="cn" x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" font-size="${s.toFixed(1)}">${esc(v[1])}</text>`);
  }
  $('labels').innerHTML = o.join('');
}
function pins() {
  // Grouped by place once per draw, so moving the map stays quick in a large file
  if (!res.places) { const g = new Map(); for (const o of res.map || []) (g.get(o.key) || g.set(o.key, []).get(o.key)).push(o); res.places = [...g.values()].sort((a, b) => b.length - a.length).map(o => ({ o, n: new Set(o.map(o => o.p)).size, rec: o.some(o => o.rec), ks: [...new Set(o.flatMap(o => o.ks ? [...o.ks.keys()] : []))] })); }
  const trail = view1 === 'all' && solo, tags = view1 === 'all' && !solo && kinds.size > 1, under = [];
  spots = [];
  for (const { o: a, n: count, rec, ks } of res.places) {
    const o = a[0], q = { keys: new Set([o.key]), x: o.x * k + tx, y: o.y * k + ty + (o.county ? 20 : 0), c: o.county, o: a, n: count, rec, ks: new Set(ks), name: o.name }, n = spots.find(s => !s.c === !q.c && Math.hypot(s.x - q.x, (s.y - q.y) * (tags ? .65 : 1)) < 24); // pins join sooner one above the other when letters hang below
    if (n) { n.o = n.o.concat(q.o); n.n = 0; n.rec ||= q.rec; q.keys.forEach(x => n.keys.add(x)); q.ks.forEach(x => n.ks.add(x)); n.more = (n.more || 0) + 1; } else spots.push(q);
  }
  const box = [], out = [];
  // s.w is half the width: a mark with several stop numbers is longer than it is high
  for (const s of spots) { const n = s.n ||= new Set(s.o.map(o => o.p)).size, r = (s.t = trail ? stopsAt(s) : n > 1 ? '' + n : '') ? (trail ? 11 : Math.max(11 + Math.min(6, n / 4), s.t.length * 3.7 + 4)) * zs : 8; s.w = trail && s.t.length > 2 ? (s.t.length * 3.4 + 6) * zs : r; s.r = r; box.push([s.x - s.w, s.y - r, s.x + s.w, s.y + r]); }
  // The letters under a pin say which kinds of record are there. They lie below every pin, so none hides a pin.
  if (tags) for (const s of spots) {
    const q = KINDS.filter(q => s.ks.has(q[0])), z = 13 * zs, y = s.y + s.r + 3; s.said = q.map(q => q[2]).join(', '); box.push([s.x - q.length * z / 2, y, s.x + q.length * z / 2, y + z]);
    under.push(`<g class="kt" data-n="${q.length}">${q.map((q, j) => { const x = s.x + (j - s.ks.size / 2) * z; return `<rect class="k-${q[0]}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${z}" height="${z}"/><text x="${(x + z / 2).toFixed(1)}" y="${(y + z * .81).toFixed(1)}" font-size="${(z * .85).toFixed(1)}">${q[3]}</text>`; }).join('')}</g>`);
  }
  spots.forEach((s, i) => {
    if (s.x < -30 || s.y < -30 || s.x > W + 30 || s.y > H + 30) return;
    const n = s.n, r = s.r, rec = s.rec, on = sel && s.keys.has(sel), t = s.name + (s.more ? ` +${s.more}` : ''), w = t.length * 13 * zs * wide;
    let L = null; if (layerOn('pnames')) for (const [dx, a] of [[s.w + 6, 'start'], [-s.w - 6, 'end']]) { const x = s.x + dx, b = a === 'start' ? [x, s.y - 8, x + w, s.y + 8] : [x - w, s.y - 8, x, s.y + 8]; if (b[0] > 0 && b[2] < W && b[1] > 0 && b[3] < H && !box.some((q, j) => j !== i && b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { L = [x, a]; box.push(b); break; } }
    out.push(`<g class="pin${rec ? ' r' : ''}${on ? ' on' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(t)}: ${trail ? `${s.t ? `stop ${s.t}, ` : ''}${years(s.o.flatMap(o => o.ys))}` : `${n} ${n === 1 ? 'person' : 'people'}${s.said ? `: ${s.said}` : ''}`}">${s.c || s.w > r ? `<rect x="${s.x - s.w}" y="${s.y - r}" width="${2 * s.w}" height="${2 * r}" rx="${s.c ? 2 : r}"/>` : `<circle cx="${s.x}" cy="${s.y}" r="${r}"/>`}${s.t ? `<text x="${s.x}" y="${s.y + 4.6 * zs}">${s.t}</text>` : ''}</g>` + (L ? `<text class="pl" x="${L[0]}" y="${s.y + 4.5 * zs}" text-anchor="${L[1]}">${esc(t)}</text>` : ''));
  });
  $('pins').innerHTML = under.join('') + out.join(''); pinBox = box; $('path').innerHTML = trail ? moves() : '';
}
/* Names of places with no pin this year: those in the file, then large cities, county names and smaller places. Each is drawn only where its name fits, so more appear on zooming in. */
let filePlaces = [], fileSpots = [];
const spot = p => p.x + ',' + p.y;
function placesInFile() {
  const m = new Map();
  for (const p of people()) if (shown(p)) for (const e of [...p.ev, ...p.late]) if (e.pl) { const r = rs(e.pl, e.d?.a ?? p.b?.a ?? 1850); if (r.k === 'pt') m.set(spot(r.g), r.g); }
  return [...m.values()];
}
// The buttons over the map, measured again only when the map or the text changes size
let ctl = [], ctlFor = '';
function controls() {
  const now = [W, H, zs, wide, view1 === 'all' && $('sy').textContent + $('ss').textContent].join();
  if (now !== ctlFor) { const m = svg.getBoundingClientRect(); if (!m.width) return ctl; /* another tab is open */ ctlFor = now; ctl = ['.pad', '#laybox summary', '#sy', '#ss'].map(q => document.querySelector(q).getBoundingClientRect()).map(r => [r.left - m.left, r.top - m.top, r.right - m.left, r.bottom - m.top]); }
  return ctl;
}
const near = (a, b) => { const d = Math.hypot(a.x - b.x, a.y - b.y); return d < 20 || a.n === b.n && d < 160; }; // under 1 km apart, or one name within 8 km
/* Places by size in the chosen year. The census leaves most villages out before 1870, so a gazetteer of 1860 fills in from 1855. */
// Kept in the order of the data file, largest first, so where names collide the bigger place wins
function sized() {
  const last = Math.min(22, Math.floor((year - 1790) / 10)); if (last < 0) return [];
  return D.cities.map(([n, x, y, s, g]) => ({ n: Z.called(n, year), x, y, c: +s[last] || (year > 1854 && year < 1870 ? g : undefined) })).filter(p => p.c !== undefined).sort((a, b) => b.c - a.c);
}
function seatsNow() {
  const on = new Set(act.map(i => D.cv[i][0])), o = [];
  for (const [id, from, to, name, x, y] of D.seats) if (from <= year && year < to && on.has(id)) { const n = Z.called(name, year), q = o.find(p => p.n === n && near(p, { n, x, y })); if (q) q.of.push(id); else o.push({ n, x, y, of: [id] }); }
  return o;
}
function towns() {
  const o = [], taken = [...pinBox, ...controls()], cities = sized(), seats = seatsNow();
  const pinned = res.places.map(q => q.o[0]).filter(o => !o.county).map(o => ({ n: o.name, x: o.x, y: o.y })), own = layerOn('ptree') ? filePlaces : [];
  const free = b => b[0] > 0 && b[2] < W && b[1] > 0 && b[3] < H && !taken.some(q => b[0] < q[2] + 3 && b[2] > q[0] - 3 && b[1] < q[3] + 2 && b[3] > q[1] - 2);
  const showSeats = layerOn('seats'), isSeat = p => showSeats && seats.some(q => near(p, q));
  const others = cities.filter(p => layerOn('c' + p.c) && !own.some(q => near(p, q)));
  const onlySeats = showSeats ? seats.filter(p => !own.some(q => near(p, q)) && !others.some(q => near(p, q))) : [];
  const put = p => {
    const x = p.x * k + tx, y = p.y * k + ty; if (x < 0 || y < 0 || x > W || y > H || pinned.some(q => near(p, q))) return;
    // One mark for the size, or a ring for a place in the file, or a star. A seat that has another mark carries its star right beside it.
    const g = p.c ?? cities.find(q => near(p, q) && layerOn('c' + q.c))?.c, kind = g !== undefined ? 'c' + g : p.own ? 'own' : 'seat', star = kind !== 'seat' && isSeat(p);
    const r = MARK[kind].r, s = [12, 12, 12.5, 14][g || 0] * zs, w = p.n.length * s * wide, d = r + 4;
    for (const [lx, ly, a, side] of [[x + d, y + s * .35, 'start', 1], [x - d, y + s * .35, 'end', -1], [x, y - d, 'middle', 1], [x, y + d + s * .8, 'middle', 1], ...(star ? [[x, y - d, 'middle', -1], [x, y + d + s * .8, 'middle', -1]] : [])]) {
      const e = star ? 15 : 0, tx = a === 'middle' ? lx : lx + side * e, l = a === 'start' ? tx : a === 'end' ? tx - w : tx - w / 2, b = [l, ly - s * .85, l + w, ly + s * .25];
      const dot = [x - r - (side < 0 ? e : 0), y - r, x + r + (side > 0 ? e : 0), y + r]; if (!free(dot) || !free(b)) continue;
      taken.push(b, dot);
      o.push(mark(kind, x, y) + (star ? mark('seat', x + side * (r + 8.5), y) : '') + `<text class="tn${p.own ? ' t' : ''}" x="${tx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="${s.toFixed(1)}" text-anchor="${a}">${esc(p.n)}</text>`); break;
    }
  };
  // Cities first, largest to smallest, whether or not the file names them; then the rest of the file's places
  const big = cities.filter(p => p.c === 3 && layerOn('c3')).map(p => own.find(q => near(p, q)) || p); new Set([...big, ...own]).forEach(put); [...others.filter(p => p.c < 3 && isSeat(p)), ...onlySeats].forEach(put); labels(taken); others.filter(p => p.c < 3 && !isSeat(p)).forEach(put);
  $('towns').innerHTML = o.join('');
  // How many places each switch holds this year, so a switch that adds nothing says why
  for (const [id, n] of [['c0', 0], ['c1', 1], ['c2', 2], ['c3', 3]].map(([id, c]) => [id, cities.filter(p => p.c === c).length]).concat([['seats', seats.length]])) {
    const l = document.querySelector(`[data-layer=${id}]`).parentNode, e = l.querySelector('.n') || l.appendChild(Object.assign(document.createElement('span'), { className: 'n' }));
    e.innerHTML = `${n || 'none'}<span> in ${year}</span>`;
  }
}
const glide = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
/* The same places as words, for screen readers and for names that do not fit on the map */
function placeList() {
  const cities = sized(), seats = seatsNow(), row = (h, a) => a.length ? `<h3>${h}</h3><p>${a.map(esc).join(', ')}</p>` : '';
  $('plh').textContent = `Cities, villages and county seats in ${year}`;
  $('plb').innerHTML = [3, 2, 1, 0].map(c => row(SIZES[c], cities.filter(p => p.c === c).map(p => p.n).sort((a, b) => a.localeCompare(b)))).join('') + row('County seats', seats.map(p => `${p.n} (${p.of.map(c => nameIn(c, year)).join(', ')})`).sort()) +
    `<p class="none">${year < 1790 ? 'There are no sizes before the first census, in 1790.' : year < 1855 ? 'The census counted few villages separately before 1870, so a place missing here may still have been a real village or town.' : year < 1870 ? 'Most village sizes for 1855 to 1869 are from a gazetteer of 1860. A place missing here may only lack a count.' : 'Places under 2,500 people are not listed after 1869.'}</p>`;
}
const openPin = e => { const g = e.target.closest?.('.pin'); if (!g || moved > 5) return; const s = spots[+g.dataset.i]; sel = [...s.keys][0]; cap(s); list(); pins(); };
$('pins').onclick = openPin; $('pins').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPin(e); } };
const nowIs = o => o.nowName ? ` (now ${esc(o.nowName)})` : '';
function cap(s) {
  county = null; $('pickc').value = '';
  const by = new Map(); for (const o of s.o) (by.get(o.key) || by.set(o.key, []).get(o.key)).push(o);
  $('cap').innerHTML = [...by.values()].map(a => `<div><b>${esc(a[0].name)}</b>${a[0].county ? '' : `, ${esc(cty(a[0]))}`}${nowIs(a[0])}: ${a.slice(0, 40).map(o => `${esc(o.p.n)} <span style="color:var(--soft)">(${esc(basis(o))})</span>`).join('; ')}${a.length > 40 ? ` and ${a.length - 40} more, listed ${W < 600 ? 'below' : 'beside the map'}` : ''}</div>`).join('') + '<button aria-label="Close">✕</button>';
  $('cap').hidden = false; $('cap').querySelector('button').onclick = () => { $('cap').hidden = true; sel = null; list(); pins(); };
  outline();
}

/* ---------- one county ---------- */
let county = null;
const closeCounty = () => { county = null; $('pickc').value = ''; $('cap').hidden = true; outline(); };
const out = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
// Census day moved over the years; lines that changed after it make a count and the map disagree
const censusDay = y => y * 1e4 + (y < 1830 ? 801 : y < 1910 ? 601 : y === 1910 ? 415 : y === 1920 ? 101 : 401);
function openCounty(id) { county = id; $('pickc').value = id; sel = null; list(); pins(); countyBox(); outline(); }
function outline() { $('cty').querySelectorAll('path').forEach(e => e.classList.toggle('on', e.dataset.c === county)); }
function pickList() {
  const ids = [...new Set(act.map(i => D.cv[i][0]))].filter(c => !/^nca/.test(c)).map(c => [c, nameIn(c, year)]).sort((a, b) => a[1].localeCompare(b[1]));
  $('pickc').innerHTML = '<option value="">Click the map, or choose</option>' + ids.map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join(''); $('pickc').value = county || '';
}
function countyBox() {
  if (/^nca/.test(county) && !act.some(i => D.cv[i][0] === county)) return closeCounty(); // by this year the land was in a county
  const id = county, I = D.info[id] || {}, here = act.some(i => D.cv[i][0] === id), n = nameIn(id, year), num = x => x.toLocaleString('en-US'), h = [];
  const made = `${day(born[id])} ${String(born[id]).slice(0, 4)}${D.born[id] ? `, from ${esc(D.born[id])}` : ''}`;
  if (/^nca/.test(id)) h.push(`<h3>Not in any county in ${year}</h3><p>New York claimed this land but had not yet put it in a county. Records, if any, sit with a neighboring county or the colony.</p>`);
  else if (!here) h.push(`<h3>${esc(n)} County</h3><p>${born[id] > year * 1e4 + 1231 ? `Did not exist yet in ${year}. It was created ${made}.` : `No longer a New York county in ${year}.`}</p>`);
  else {
    const first = D.cv.filter(v => v[0] === id).sort((a, b) => a[2] - b[2])[0][1], old = I.old && year < I.old[1];
    h.push(`<h3>${esc(n)} County in ${year}</h3><p>Created ${made}${first !== n ? `, as ${esc(first)} County` : ''}.${I.note && !I.seats ? ' ' + esc(I.note) : ''}</p>`);
    if (I.seats) {
      const now = I.seats.filter(s => s[0] <= year).at(-1);
      h.push(`<p><b>County seat:</b> ${now ? esc(now[1]) : `not traced for ${year}`}.${I.seats.length > 1 || !now ? ` <span class="q">All years: ${esc(I.seats.map(([y, t]) => `${t}, from ${y}`).join('; '))}.</span>` : ''}${I.note ? ` <span class="q">${esc(I.note)}</span>` : ''}</p>`);
    }
    const ys = Object.keys(I.pop || {}).map(Number), a = ys.filter(y => y <= year).at(-1), b = ys.find(y => y > year);
    if (ys.length) {
      const moved = a && D.cv.some(v => v[0] === id && v[2] > censusDay(a) && v[2] <= year * 1e4 + 1231);
      h.push(`<p><b>Population:</b> ${a ? `${num(I.pop[a])} in the ${a} census${a !== year && b ? `, ${num(I.pop[b])} in ${b}` : ''}` : year < 1790 ? `no federal census before 1790${b ? `, when it had ${num(I.pop[b])}` : ''}` : `first counted on its own in ${b}, at ${num(I.pop[b])}`}.${moved ? ` <span class="q">Its lines moved after the ${a} count, so that number covers different ground.</span>` : ''}</p>`);
    } else h.push('<p><b>Population:</b> not in the federal census as a New York county.</p>');
    const who = [...new Set(res.map.filter(o => (o.county ? o.key.slice(1) : o.then) === id).map(o => o.p.n))];
    h.push(`<p><b>In this tree:</b> ${who.length ? `${esc(who.slice(0, 12).join('; '))}${who.length > 12 ? ` and ${who.length - 12} more` : ''}` : `nobody placed here in ${year}`}.</p>`);
    const web = [...(old ? [out(I.old[2], `${I.old[0]} County, NYGenWeb`)] : []), ...(I.web ? [out(I.web, `${Z.cname.get(id)} County ${/nygenweb|halseybrooks|mcny|nycattar|stevemorse/.test(I.web) ? 'NYGenWeb site' : 'history site, listed by NYGenWeb'}`)] : [])];
    if (web.length) h.push(`<p><b>Records and local history:</b> ${web.join(' and ')}. <span class="q">Run by volunteers, so coverage varies.</span></p>`);
    if (ys.length) h.push(`<details><summary>Every census</summary><div><table>${ys.map(y => `<tr${y === a ? ' class="on"' : ''}><th scope="row">${y}</th><td>${num(I.pop[y])}</td></tr>`).join('')}</table></div></details>`);
    h.push(`<p class="q">Sources: ${[...(I.seats ? ['<a href="#credits">county seats</a>'] : []), ...(I.src || []).map(([t, u]) => out(u, t)), ...(ys.length ? ['<a href="#credits">census counts</a>'] : []), '<a href="#credits">county lines</a>'].join(', ')}.</p>`);
  }
  $('cap').innerHTML = h.join('') + '<button aria-label="Close">✕</button>'; $('cap').hidden = false;
  $('cap').querySelector('button').onclick = closeCounty; outline();
}
$('cty').onclick = e => { const c = e.target.dataset?.c; if (c && moved <= 5) c === county ? closeCounty() : openCounty(c); };
$('pickc').onchange = e => { if (e.target.value) { openCounty(e.target.value); $('map').scrollIntoView({ block: 'nearest' }); } else closeCounty(); };

/* ---------- words ---------- */
const cty = o => o.then && !/^nca/.test(o.then) ? `${nameIn(o.then, year)} County` : 'outside any New York county';
const nice = s => s.toLowerCase().replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g, m => m[0].toUpperCase() + m.slice(1)).replace(/^abt\b/, 'about').replace(/^bef\b/, 'before').replace(/^aft\b/, 'after').replace(/^bet\b/, 'between');
const basis = o => o.when ? o.when : o.rec ? o.e.l : o.gap <= 0 ? o.e.l + (o.e.d.raw.match(/^\d{4}$/) ? '' : `, ${nice(o.e.d.raw)}`) : `last recorded ${o.e.d.per ? o.e.d.b : o.e.d.a}, ${o.gap} ${o.gap === 1 ? 'year' : 'years'} earlier: ${o.e.l}`;
const relLink = (p, t) => ` <button class="rl" data-tree="${p.i}" title="Show this branch in the tree">${esc(t || 'Tree')}</button>`;
function row(o, pick) {
  let h = `<b>${esc(o.p.n)}</b>${relLink(o.p, o.rel)}<br>`;
  if (o.r && onMap(o.r)) {
    h += `<span class="dot${o.rec ? ' r' : ''}${o.county ? ' q' : ''}"></span>${pick ? `<button class="w" aria-pressed="${sel === o.key}" title="Show on the map">` : '<span class="w">'}${esc(o.name)}${o.county ? '' : `, ${esc(cty(o))}`}${nowIs(o)}${pick ? '</button>' : '</span>'}`;
    if (!o.county && o.now !== o.then) h += ` <i>(${esc(Z.cname.get(o.now))} County today)</i>`;
    if (o.county && o.early) h += ` <i>(not created until ${String(o.early).slice(0, 4)})</i>`;
    h += `<br>${esc(basis(o)[0].toUpperCase() + basis(o).slice(1))}`; if (o.same) h += `; there again in ${o.same.d.a}`; if (o.guess) h += '. Death not recorded';
    if (o.r.note) h += `<br><i>${esc(o.r.note)}. The tree says "${esc(o.e.pl)}".</i>`;
  } else if (o.r) {
    h += `"${esc(o.e.pl)}"<br><i>${esc(basis(o)[0].toUpperCase() + basis(o).slice(1))}${o.r.why ? '. ' + esc(o.r.why) : ''}${o.guess ? '. Death not recorded' : ''}</i>`;
    if (o.r.cand?.length) h += '<br>' + o.r.cand.map(g => `<button data-fix="${g.i}" data-s="${esc(o.e.pl)}">${esc(g.n)}, ${esc(Z.cname.get(g.c))} County</button>`).join('') + (o.r.co ? `<button data-co="${o.r.co}" data-s="${esc(o.e.pl)}">${esc(Z.cname.get(o.r.co))} County, town unknown</button>` : '');
  } else h += `<i>${o.next ? `First place on record: "${esc(o.next.pl)}", ${o.next.d.a}` : 'No dated place anywhere in the file'}</i>`;
  return h;
}
function list() {
  if (view1 === 'all') return listAll();
  const sec = (id, t, a, f) => { if (!a.length) return ''; const m = limit[id] || 150; return `<h2>${t} <span>${a.length}</span></h2>` + a.slice(0, m).map(f).join('') + (a.length > m ? `<button data-more="${id}">Show ${Math.min(150, a.length - m)} more</button>` : ''); };
  let h = sec('map', 'On the map', res.map, o => `<div class="p go${sel === o.key ? ' on' : ''}" data-k="${o.key}">${row(o, 1)}</div>`);
  if (!h) h = `<h2>On the map</h2><p class="none">Nobody in this file can be placed in New York in ${year}. ${recYears.length ? `The dated New York records run from ${recYears[0]} to ${recYears.at(-1)}.` : 'The file has no dated New York places this page can read. It covers New York State only.'}</p>`;
  h += sec('un', 'Could not be placed', res.un, o => `<div class="p">${row(o)}</div>`) + sec('out', 'Outside New York', res.out, o => `<div class="p">${row(o)}</div>`) + sec('silent', 'Alive, with no place on record yet', res.silent, o => `<div class="p">${row(o)}</div>`);
  const f = []; if (res.living) f.push(`${res.living} who may be living ${res.living === 1 ? 'is' : 'are'} left off.`); if (res.nodate) f.push(`${res.nodate} with no dates at all cannot be shown in any year.`);
  if (f.length) h += `<p class="none">${f.join(' ')}</p>`;
  $('who').innerHTML = h;
}
function choose(b) {
  if (b?.dataset.solo) { follow(T.P[b.dataset.solo] || null); $('who').scrollTop = 0; if (W < 900) toView(); $('solo').focus({ preventScroll: true }); return true; }
  if (b?.dataset.y) { const y = +b.dataset.y; tab('map'); setYear(y); toView(); return true; }
  if (b?.dataset.tree) { openTree(T.P[+b.dataset.tree]); return true; }
  if (!b?.dataset.fix && !b?.dataset.co) return false;
  fixes.set(b.dataset.s, b.dataset.fix ? { k: 'pt', g: Z.G.find(g => g.i === +b.dataset.fix), note: 'Placed by your choice' } : { k: 'co', c: b.dataset.co, note: 'Placed by your choice' }); regroup(); draw(); return true;
}
$('who').onclick = e => {
  const b = e.target.closest('button'), r = e.target.closest('.go');
  if (b?.dataset.more) { limit[b.dataset.more] = (limit[b.dataset.more] || 150) + 150; return list(); }
  if (choose(b)) return;
  if (r) { const k1 = r.dataset.k, t = $('who').scrollTop, at = [...$('who').querySelectorAll('.go')].indexOf(r); sel = sel === k1 ? null : k1; list(); $('who').scrollTop = t; if (b) $('who').querySelectorAll('.go')[at].querySelector('.w').focus({ preventScroll: true }); if (sel) { const o = res.map.find(o => o.key === sel), x = o.x * k + tx, y = o.y * k + ty; if (x < 40 || y < 40 || x > W - 40 || y > H - 40) { tx += W / 2 - x; ty += H / 2 - y; } view(); const s = spots.find(s => s.keys.has(sel)); if (s) cap(s); } else { $('cap').hidden = true; pins(); } }
};
const day = n => `${n % 100} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Math.floor(n / 100) % 100 - 1]}`;
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
function facts() {
  if (view1 === 'all' && thru === null) return factsAll();
  const real = act.filter(i => !/^nca/.test(D.cv[i][0])), f = [], yr = n => Math.floor(n / 1e4);
  $('fh').textContent = `New York in ${year}`;
  if (view1 === 'all') f.push(`Records up through ${year} stay on the map once they appear, so one person can be in several places. A date that is only a range counts from the end of the range.`);
  f.push(`${new Set(real.map(i => D.cv[i][0])).size} counties, against 62 today.${year < 1777 ? ' New York also claimed what is now Vermont.' : ''}`);
  const nw = Object.keys(born).filter(c => yr(born[c]) === year && year > 1683 && D.born[c]); for (const c of nw) f.push(`${nameIn(c, year)} County was created this year, on ${day(born[c])}, from ${D.born[c]}.`);
  const dry = Object.entries(RES).filter(([y]) => +y > year);
  const mv = D.cv.filter(v => yr(v[2]) === year && v[2] !== born[v[0]] && !/^nca/.test(v[0])).map(v => v[1]); if (mv.length) f.push(`Boundaries also moved this year for ${and([...new Set(mv)])}.`);
  const chg = [...new Map(res.map.filter(o => !o.county && o.now !== o.then && o.then).map(o => [o.name + o.now, o])).values()]; if (chg.length) f.push(`Look for records under the old county: ${and(chg.slice(0, 8).map(o => `${o.name} was in ${nameIn(o.then, year)}, not ${Z.cname.get(o.now)}`))}.`);
  const early = [...new Set(res.map.filter(o => o.early).map(o => `${o.name} (created ${yr(o.early)})`))]; if (early.length) f.push(`Your tree names a county that did not exist yet: ${and(early)}.`);
  const cn = [...new Set(D.canals.filter(c => c[0] <= year && year < c[1]).map(c => c[2]))]; if (cn.length) f.push(`Canals open: ${and(cn)}.`); else if (year < 1819) f.push('No canals on this map yet. The first sections open in 1819.');
  if (layerOn('roads')) f.push("Today's highways are drawn for bearings only. They are modern.");
  if (year >= 1790 && ['c0', 'c1', 'c2', 'c3'].some(layerOn)) f.push(`City sizes are from the census of ${Math.min(2010, year - year % 10)}${year > 1854 && year < 1870 ? ', with villages from a gazetteer of 1860' : ''}.`);
  if (layerOn('relief') && dry.length) f.push('Hill shading is of the land today, so a valley that is now a reservoir looks flat.');
  const maps = [1845, 1850, 1852, 1854, 1856, 1858, 1861, 1863, 1868, 1872, 1877, 1881, 1889, 1893, 1898, 1903, 1911], next = maps.find(y => y > year);
  if (year < 1831) f.push('No railroads yet. The first on this map opened in 1831.'); else if (year > 1911) f.push('Railroads are not drawn: the data ends in 1911.');
  else if (year > 1845 && !maps.includes(year)) f.push(`Railroads are as of ${maps.findLast(y => y < year)}. Most lines built since then appear from ${next}, the next year mapped.`);
  if (dry.length) f.push(`Still dry land: ${and(dry.map(([y, n]) => `${n} (${y})`))}. ${layerOn('dry') ? 'Zoom in to see the dotted outlines.' : ''}`.trim());
  $('facts').innerHTML = f.map(t => `<li>${esc(t)}</li>`).join('');
}
$('copy').onclick = async e => {
  if (view1 === 'all') return copyText(e.currentTarget, textAll());
  const st = d => { const t = document.createElement('div'); t.innerHTML = d.replace(/<button class="rl"[^>]*>(.*?)<\/button>/g, (m, x) => x === 'Tree' ? '' : x).replace(/<button.*?<\/button>/g, '').replace(/<br>/g, '\n   '); return '- ' + t.textContent; };
  const s = [`New York in ${year}`, '', 'On the map', ...res.map.map(o => st(row(o))), '', 'Could not be placed', ...res.un.map(o => st(row(o))), '', 'Outside New York', ...res.out.map(o => st(row(o))), '', 'Alive, no place on record yet', ...res.silent.map(o => st(row(o)))].join('\n');
  copyText(e.currentTarget, s);
};
async function copyText(b, s) { const t = b.textContent; b.disabled = true; try { await navigator.clipboard.writeText(s); b.textContent = 'Copied'; } catch { b.textContent = 'Copying was blocked'; } setTimeout(() => { b.textContent = t; b.disabled = false; }, 1800); }
/* ---------- tabs ---------- */
function tab(v) {
  const all = v === 'all'; if (all !== (view1 === 'all')) { if (all) { kept = year; year = thru ?? Y1; } else year = kept; sel = null; limit = {}; $('who').scrollTop = 0; closeCounty(); }
  view1 = v; if (all || v === 'map') $('v-map').setAttribute('aria-labelledby', 'tab-' + v);
  for (const e of document.querySelectorAll('[data-in]')) e.hidden = !e.dataset.in.split(' ').includes(v);
  yearBox();
  for (const b of document.querySelectorAll('[data-tab]')) { const on = b.dataset.tab === v; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
  size(); draw();
}
document.querySelectorAll('[data-tab]').forEach((b, i, a) => {
  b.onclick = () => tab(b.dataset.tab);
  b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = a[(i + d + a.length) % a.length]; n.focus(); n.click(); } };
});
const toView = () => document.querySelector('.bar').scrollIntoView({ block: 'start' });

/* ---------- timeline: every dated New York record ---------- */
const isNY = r => onMap(r) || r.k === 'st' || r.k === 'amb' || r.ny;
const more = new Set();
function records(who = people()) {
  const by = new Map(), in1 = new Set(who.filter(shown)); let hid = 0;
  for (const p of who) {
    if (!shown(p)) { if ([...p.ev, ...p.late].some(e => e.pl && isNY(rs(e.pl, e.d.a)))) hid++; continue; }
    const once = new Set();
    for (const e of [...p.ev, ...p.late, ...p.und]) {
      if (!e.pl || e.kid && in1.has(e.who)) continue; // the child's own birth line already says it
      const y = e.d ? e.d.a : null, r = rs(e.pl, y ?? p.b?.a ?? 1850); if (!isNY(r)) continue;
      const same = [e.l, e.d?.raw, e.pl, e.kid && e.who.id].join('|'); if (once.has(same)) continue; once.add(same);
      const key = e.kid ? 'k' + e.who.id + e.pl : e, o = by.get(key); // a marriage is one record shared by two people
      if (o) o.ps.push(p); else by.set(key, { e, r, y, ps: [p] });
    }
  }
  const years = new Map();
  for (const o of [...by.values()].sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999) || (a.e.d?.o ?? 0) - (b.e.d?.o ?? 0) || a.ps[0].n.localeCompare(b.ps[0].n))) (years.get(o.y) || years.set(o.y, []).get(o.y)).push(o);
  return { years, hid };
}
function place(o) {
  const { r, e, y } = o, Y = y && Math.min(y, Y1);
  if (r.k === 'pt') {
    const now = Z.cname.get(r.g.c) + ' County', id = Y >= Y0 ? Z.at(r.g, Y) : '', then = id && !/^nca/.test(id) ? nameIn(id, Y) + ' County' : '';
    const n = y ? Z.called(r.g.n, y) : r.g.n;
    return `<span class="w">${esc(n)}, ${esc(then || now)}</span>${n !== r.g.n ? ` <i>(now ${esc(r.g.n)})</i>` : ''}${then && id !== r.g.c ? ` <i>(${esc(now)} today)</i>` : !then && y ? ' <i>(county today)</i>' : ''}`;
  }
  if (r.k === 'co') return `<span class="w">${esc(Z.cname.get(r.c))} County</span> <i>town not known</i>`;
  return `<span class="w">"${esc(e.pl)}"</span> <i>${esc(r.why || '')}</i>`;
}
function said(o) {
  const { e, r } = o, d = e.d && !/^\d{4}$/.test(e.d.raw) ? `, ${esc(nice(e.d.raw))}` : '';
  const what = e.kid ? `child${shown(e.who) ? ' ' + esc(e.who.n) : ''} born` : esc(e.l);
  const pick = r.k === 'amb' ? '<br>' + r.cand.map(g => `<button data-fix="${g.i}" data-s="${esc(e.pl)}">${esc(g.n)}, ${esc(Z.cname.get(g.c))} County</button>`).join(' ') + (r.co ? ` <button data-co="${r.co}" data-s="${esc(e.pl)}">${esc(Z.cname.get(r.co))} County, town unknown</button>` : '') : '';
  return `${what[0].toUpperCase() + what.slice(1)}${d}: ${place(o)}${pick}`;
}
function entry(o) {
  const who = o.ps.map(p => { const g = anc.get(p); return `<b>${esc(p.n)}</b>${relLink(p, g ? core.rel(g.g, p.sex) : '')}`; }).join(' and ');
  return `<div class="te">${who}<br>${said(o)}</div>`;
}
let tdata = null;
function timeline() {
  tdata = records(); const { years, hid } = tdata, ys = [...years.keys()].filter(y => y !== null), all = [...years.values()].flat(), who = new Set(all.flatMap(o => o.ps));
  const s = (n, w, p = w + 's') => `${n.toLocaleString()} ${n === 1 ? w : p}`, n = all.length - (years.get(null)?.length || 0);
  $('tsum').textContent = (ys.length ? `${s(ys.length, 'year')} with a New York record, ${ys[0]} to ${ys.at(-1)}: ${s(n, 'record')} for ${s(who.size, 'person', 'people')}${demo ? ', from an invented example tree' : ''}. Choose a year to see it on the map.` : 'No dated New York records for these people.') + (hid ? ` ${hid} who may be living ${hid === 1 ? 'is' : 'are'} left off.` : '');
  $('copyt').hidden = !all.length;
  const d0 = ys.length ? Math.floor(ys[0] / 10) : 0, d1 = ys.length ? Math.floor(ys.at(-1) / 10) : -1, c = []; for (let d = d0; d <= d1; d++) c.push(0);
  for (const y of ys) c[Math.floor(y / 10) - d0] += years.get(y).length;
  const top = Math.max(1, ...c), step = Math.ceil(c.length / Math.max(4, Math.min(24, ($('v-time').clientWidth - 40) / (52 * zs * Math.max(1, wide / .56)))));
  $('bars').hidden = c.length < 2;
  $('bars').innerHTML = c.map((n, i) => `<button data-d="${(d0 + i) * 10}" ${n ? '' : 'disabled'} title="${(d0 + i) * 10}s: ${s(n, 'record')}" aria-label="${(d0 + i) * 10}, the decade: ${s(n, 'record')}"><i style="height:${Math.round(n / top * 88)}px"></i><span>${i % step ? '' : (d0 + i) * 10}</span></button>`).join('');
  let h = '', last = 0;
  for (const [y, a] of years) {
    if (y !== null && last && y - last > 10) h += `<p class="gap">${y - last - 1} years with no New York record</p>`; if (y !== null) last = y;
    const m = more.has(y) ? a.length : 12;
    h += `<div class="ty" id="y${y}">${y === null ? '<h3>No date given</h3>' : y < Y0 ? `<h3>${y}</h3>` : `<button class="yb" data-y="${y}" aria-label="Show ${y} on the map">${y}</button>`}<div>${a.slice(0, m).map(entry).join('')}${a.length > m ? `<button data-ym="${y}">Show ${(a.length - m).toLocaleString()} more</button>` : ''}</div></div>`;
  }
  $('tl').innerHTML = h;
}
$('tl').onclick = e => {
  const b = e.target.closest('button'); if (!b || choose(b)) return;
  if (b.dataset.ym) { more.add(b.dataset.ym === 'null' ? null : +b.dataset.ym); timeline(); }
  if (b.dataset.y) { year = +b.dataset.y; $('year').value = $('slide').value = year; limit = {}; tab('map'); toView(); }
};
$('bars').onclick = e => { const d = +e.target.closest('button')?.dataset.d, y = d && [...tdata.years.keys()].find(y => y !== null && y >= d); if (y) $('y' + y).scrollIntoView({ block: 'start', behavior: glide() }); };
$('copyt').onclick = e => {
  const t = document.createElement('div'), txt = o => { t.innerHTML = entry(o).replace(/<button class="rl"[^>]*>(.*?)<\/button>/g, (m, x) => x === 'Tree' ? '' : `(${x})`).replace(/<button.*?<\/button>/g, '').replace(/<br>/g, '. '); return '- ' + t.textContent.trim(); };
  copyText(e.currentTarget, $('tsum').textContent.replace(' Choose a year to see it on the map.', '') + '\n' + [...tdata.years].map(([y, a]) => `\n${y ?? 'No date given'}\n${a.map(txt).join('\n')}`).join('\n'));
};

/* ---------- all years: every New York place on record, for a group or one person ---------- */
const years = ys => { let a = Infinity, b = -Infinity; for (const y of ys) if (y !== null) { if (y < a) a = y; if (y > b) b = y; } if (b < a) return 'no date'; return a === b ? '' + a : `${a} to ${b}`; };
const KINDS = [['b', 'Births and baptisms', 'birth', 'B'], ['m', 'Marriages', 'marriage', 'M'], ['h', 'Homes and censuses', 'home', 'H'], ['d', 'Deaths', 'death', 'D'], ['g', 'Burials', 'burial', 'G'], ['o', 'Everything else', 'other record', '+']];
const KIND = { BIRT: 'b', CHR: 'b', BAPM: 'b', MARR: 'm', MARB: 'm', MARL: 'm', RESI: 'h', CENS: 'h', DEAT: 'd', BURI: 'g', CREM: 'g' }, kinds = new Set(KINDS.map(q => q[0]));
const kindOf = e => KIND[e.t] || (/\bresid|\bcensus|\blived\b/i.test(e.l) ? 'h' : /burial|buried|cremat|grave/i.test(e.l) ? 'g' : 'o'), ktag = q => `<span class="kt k-${q[0]}" role="img" aria-label="${q[2]}" title="${q[2]}">${q[3]}</span>`;
$('kinds').insertAdjacentHTML('beforeend', KINDS.map(q => `<label class="chk"><input type="checkbox" data-kind="${q[0]}" checked>${ktag(q).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"')}${q[1]}</label>`).join(''));
$('kinds').onchange = e => { const c = e.target.dataset.kind; e.target.checked ? kinds.add(c) : kinds.delete(c); sel = null; $('cap').hidden = true; limit = {}; draw(); };
// "Up through 1850" keeps a record only when its date surely falls by then: "between 1840 and 1860" waits for 1860. A period counts from its first year.
const inTime = e => thru === null || !!e.d && (e.d.per ? e.d.a : e.d.b) <= thru && !(e.d.aft && e.d.a >= thru), keep = e => kinds.has(kindOf(e)) && inTime(e);
function everywhere() {
  const all = recs ??= records(solo ? [solo] : people()), out = { map: [], un: [], undated: 0, living: all.hid, stops: [], gaps: new Set(), log: [] }, at = new Map(), spotOf = r => {
    if (r.k === 'pt') return { key: 'p' + r.g.i, x: r.g.x, y: r.g.y, name: thru === null ? r.g.n : Z.called(r.g.n, year), now: r.g.c, then: thru === null ? r.g.c : Z.at(r.g, year) };
    const q = D.cv.filter(v => v[0] === r.c).reduce((a, b) => a[3] > b[3] ? a : b); return { key: 'c' + r.c, x: q[4], y: q[5], county: 1, name: Z.cname.get(r.c) + ' County', now: r.c, then: r.c };
  };
  for (const o of [...all.years.values()].flat()) {
    if (!keep(o.e)) { if (thru !== null && !o.e.d && kinds.has(kindOf(o.e))) out.undated++; continue; }
    if (!onMap(o.r)) { out.un.push(o); continue; }
    const c = kindOf(o.e);
    for (const p of o.ps) {
      const s = spotOf(o.r), id = s.key + ' ' + p.i, g = anc.get(p); let q = at.get(id);
      if (!q) { at.set(id, q = { ...s, p, r: o.r, ys: [], ks: new Map(), nums: [], g: g ? g.g : 999 }); out.map.push(q); }
      q.ys.push(o.y); (q.ks.get(c) || q.ks.set(c, []).get(c)).push(o.y, ...(o.e.d ? [Math.min(o.e.d.b, thru ?? Infinity)] : [])); // both ends of a range or period
      if (o.y !== null && !p.late.includes(o.e)) q.rec = 1; // burials, probate and undated records leave the mark hollow
    }
  }
  for (const q of out.map) q.when = KINDS.filter(c => q.ks.has(c[0])).map(c => `${years(q.ks.get(c[0]))} ${c[2]}`).join('; ');
  out.map.sort((a, b) => a.g - b.g || a.p.n.localeCompare(b.p.n));
  if (solo && shown(solo)) { // one person in order: a new stop each time the place changes; anything off the map breaks the line
    const once = new Set(); let gap = 0;
    for (const e of solo.ev) {
      if (!e.pl || !keep(e)) continue; const r = rs(e.pl, e.d.a), o = { e, r, y: e.d.a, ps: [solo] }, same = [e.l, e.d.raw, e.pl, e.kid && e.who.id].join('|'); if (once.has(same)) continue; once.add(same);
      const last = out.log.at(-1);
      if (!onMap(r)) { gap = 1; if (last && !last.key) last.of.push(o); else out.log.push({ of: [o] }); continue; }
      const key = spotOf(r).key, was = out.stops.at(-1);
      if (last && last.key === key) { last.of.push(o); continue; }
      const s = { key, of: [o], n: out.stops.length + 1 }; if (was && gap) out.gaps.add(s.n); gap = 0; out.stops.push(s); out.log.push(s); out.map.find(q => q.key === key)?.nums.push(s.n);
    }
  }
  return out;
}
const stopsAt = s => { const n = s.o.flatMap(o => o.nums).sort((a, b) => a - b); return n.slice(0, 3).join(', ') + (n.length > 3 ? '…' : ''); };
/* One curved arrow per move. The bend keeps a move and the move back apart. Dashed: something off this map lies between. */
function moves() {
  const at = key => spots.find(s => s.keys.has(key)), o = [];
  res.stops.forEach((s, i) => {
    const a = i && at(res.stops[i - 1].key), b = at(s.key); if (!a || !b || a === b) return;
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < a.r + b.r + 8) return;
    const bend = Math.min(60, L * .16), cx = (a.x + b.x) / 2 - dy / L * bend, cy = (a.y + b.y) / 2 + dx / L * bend, to = (p, d) => { const l = Math.hypot(cx - p.x, cy - p.y); d += Math.min(p.w / Math.max(.01, Math.abs(cx - p.x) / l), Math.max(p.r, p.r / Math.max(.01, Math.abs(cy - p.y) / l))) - p.r; return [p.x + (cx - p.x) / l * d, p.y + (cy - p.y) / l * d]; };
    const f = to(a, a.r + 2), t = to(b, b.r + 3), e = to(b, b.r + 14), ux = (t[0] - e[0]) / 11, uy = (t[1] - e[1]) / 11, n = v => v.toFixed(1), c = `M${n(f[0])} ${n(f[1])}Q${n(cx)} ${n(cy)} ${n(e[0])} ${n(e[1])}`, h = `M${n(t[0])} ${n(t[1])}L${n(e[0] - uy * 6)} ${n(e[1] + ux * 6)}L${n(e[0] + uy * 6)} ${n(e[1] - ux * 6)}Z`;
    o.push(`<path class="mh" d="${c}"/><path class="mh" d="${h}"/><path class="mv${res.gaps.has(s.n) ? ' gap' : ''}" d="${c}"/><path class="ma" d="${h}"/>`);
  });
  return o.join('');
}
function frame() { // bring one person's places into view, no closer than eight times the whole state
  const x = res.map.map(o => o.x), y = res.map.map(o => o.y); home(); if (!x.length) return;
  const x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), m = W < 600 ? 60 : 130;
  k = Math.max(k0, Math.min(k0 * 8, (W - 2 * m) / Math.max(1, x1 - x0), (H - 2 * m) / Math.max(1, y1 - y0))); if (k > k0) { tx = W / 2 - k * (x0 + x1) / 2; ty = H / 2 - k * (y0 + y1) / 2; }
}
function follow(p) { solo = p; sel = null; limit = {}; $('cap').hidden = true; regroup(); draw(); if (p) frame(); else home(); view(); }
pick('solo', s => { const v = s.trim(), p = v ? find(v) : null; if (p || !v) follow(p); else { $('solo').value = solo ? tag(solo) : ''; say('No one by that name is in the file.', 1); } });
const byPlace = () => { const m = new Map(); for (const o of res.map) (m.get(o.key) || m.set(o.key, []).get(o.key)).push(o); return [...m.values()].sort((a, b) => b.length - a.length || a[0].name.localeCompare(b[0].name)); };
const inCounty = o => o.county ? '' : `, ${esc(cty(o))}`;
const filtered = () => thru !== null || kinds.size < KINDS.length, tagged = o => KINDS.filter(c => o.ks.has(c[0])).map(c => `<span class="ky">${ktag(c)}${years(o.ks.get(c[0]))}</span>`).join(' ');
function listAll() {
  const yb = y => y >= Y0 && y <= Y1 ? `<button class="rl" data-y="${y}" title="Show the map of ${y}">${y}</button>` : y, name = o => `<button class="w" aria-pressed="${sel === o.key}" title="Show on the map">${esc(o.name)}</button>${inCounty(o)}`, dot = o => `<span class="dot${o.rec ? ' r' : ''}${o.county ? ' q' : ''}"></span>`;
  const lines = of => of.map(o => `<div class="te">${o.y === null ? '' : yb(o.y) + '. '}${said(o)}</div>`).join(''), go = (o, h) => `<div class="p go${sel === o.key ? ' on' : ''}" data-k="${o.key}">${h}</div>`;
  let h = '';
  if (solo) {
    const g = anc.get(solo), late = [], un = []; h = `<h2>${esc(nameOf(solo))}</h2><p>${g ? `${esc(core.rel(g.g, solo.sex))}. ` : ''}<button class="rl" data-tree="${solo.i}">Show in the tree</button></p><p><button data-solo="none">Show everyone again</button></p>`;
    if (!shown(solo)) h += '<p class="none">This person may be living. Tick "Include people who may be living" to see their places.</p>';
    else {
      for (const s of res.log) { const o = s.key && res.map.find(o => o.key === s.key); h += o ? go(o, `<b>${s.n}.</b> ${dot(o)}${name(o)}${lines(s.of)}`) : `<div class="p"><i>Not on this map</i>${lines(s.of)}</div>`; }
      for (const e of solo.late) if (e.pl && keep(e)) late.push({ e, r: rs(e.pl, e.d.a), y: e.d.a, ps: [solo] }); for (const e of solo.und) if (e.pl && keep(e)) un.push({ e, r: rs(e.pl, solo.b?.a ?? 1850), y: null, ps: [solo] });
      if (late.length) h += `<h2>Burial and probate</h2><div class="p">${lines(late)}</div>`; if (un.length) h += `<h2>No date given</h2><div class="p">${lines(un)}</div>`;
      if (!res.log.length && !late.length && !un.length) h += `<p class="none">No place is recorded for this person${filtered() ? ' among the kinds of record and years chosen above' : ''}.</p>`;
    }
  } else {
    const P = byPlace(), m = limit.map || 60;
    h = `<h2>Places <span>${P.length}</span></h2>` + (P.length ? '<p class="none">Most people first. Choose a person to follow their moves.</p>' : `<p class="none">${filtered() ? 'No New York place for these people among the kinds of record and years chosen above.' : 'No New York place could be read for these people. This page covers New York State only.'}</p>`);
    h += P.slice(0, m).map(a => { const o = a[0], c = sel === o.key ? 200 : 4; return go({ ...o, rec: a.some(o => o.rec) }, `${dot({ ...o, rec: a.some(o => o.rec) })}${name(o)}<br><i>${years(a.flatMap(o => o.ys))}</i><br>${a.slice(0, c).map(o => `<button class="rl" data-solo="${o.p.i}" title="Follow this person">${esc(o.p.n)}</button> ${tagged(o)}`).join('<br>')}${a.length > c ? `<br><i>and ${(a.length - c).toLocaleString()} more${c < 9 ? ': choose the place to list them' : ''}</i>` : ''}`); }).join('') + (P.length > m ? `<button data-more="map">Show ${Math.min(150, P.length - m)} more</button>` : '');
    const u = limit.un || 150; if (res.un.length) h += `<h2>Could not be placed <span>${res.un.length}</span></h2>${res.un.slice(0, u).map(entry).join('')}${res.un.length > u ? `<button data-more="un">Show ${Math.min(150, res.un.length - u)} more</button>` : ''}`;
    if (res.undated) h += `<p class="none">${res.undated.toLocaleString()} ${res.undated === 1 ? 'record' : 'records'} with no date left out: nothing says ${res.undated === 1 ? 'it falls' : 'they fall'} by ${thru}.</p>`;
    if (res.living) h += `<p class="none">${res.living} who may be living ${res.living === 1 ? 'is' : 'are'} left off.</p>`;
  }
  $('who').innerHTML = h;
}
function factsAll() {
  $('fh').textContent = 'About this view';
  $('facts').innerHTML = ['Every New York place in the file is marked, whatever its year. A filled mark has at least one dated record from life.', "Counties, waters and city sizes are today's, because no single older map fits every year. Choose a year in the list to see the map of that year.", 'For one person, numbers give the order of the records and arrows join them. An arrow means the next record is there, not the route or the day of a move.', 'A dashed arrow means that a record outside New York, or one that could not be placed, falls between.', "A child's birth counts as a record of place for both parents. For the father it is a weaker clue."].map(t => `<li>${t}</li>`).join('');
}
function textAll() {
  const t = document.createElement('div'), txt = o => { t.innerHTML = said(o).replace(/<button.*?<\/button>/g, '').replace(/<br>/g, ' '); return `${o.y ?? 'No date'}: ${t.textContent.trim()}`; };
  if (solo) return [$('ss').textContent, '', ...res.log.map(s => `${s.key ? s.n + '.' : 'Not on this map.'} ${s.of.map(txt).join('; ')}`), ...(shown(solo) ? [...solo.late.filter(e => e.pl && keep(e)).map(e => txt({ e, r: rs(e.pl, e.d.a), y: e.d.a })), ...solo.und.filter(e => e.pl && keep(e)).map(e => txt({ e, r: rs(e.pl, solo.b?.a ?? 1850), y: null }))] : [])].join('\n');
  return [$('ss').textContent, '', ...byPlace().map(a => `- ${a[0].name}${a[0].county ? '' : `, ${cty(a[0])}`}: ${a.map(o => `${o.p.n} (${o.when})`).join('; ')}`), ...(res.un.length ? ['', 'Could not be placed', ...res.un.map(o => `- ${o.ps.map(p => p.n).join(' and ')}. ${txt(o)}`)] : [])].join('\n');
}

/* ---------- tree: one branch, oldest at the top ---------- */
let ts = 1, tdim = [1, 1, 0, 0];
function openTree(p) { focus = p === root ? null : p; regroup(); tab('tree'); toView(); }
function span(p) { const y = [...p.ev, ...p.late].filter(e => e.pl && !e.d.bef && !e.d.aft && isNY(rs(e.pl, e.d.a))).map(e => e.d.a); return y.length ? [Math.min(...y), Math.max(...y)] : null; }
const roughly = d => d.a !== d.b ? `${d.a}/${d.b}` : (d.bef ? 'before ' : d.aft ? 'after ' : d.ex ? '' : 'about ') + d.a;
function tree() {
  const mode = $('links').value, F = focus || root, up = +$('gens').value, N = [], L = [], CAP = 600, kn = core.kin(root, F, mode); let next = 0;
  const node = (p, x, r, o) => { const n = { p, x, r, ...o }; N.push(n); return n; }, link = (a, b, k) => L.push([a, b, k]);
  const above = (p, r, seen) => { // parents over their child, father's side first
    const ps = core.parents(p, mode).filter(x => !seen.has(x.p)).sort((a, b) => (b.birth - a.birth) || (a.p.sex === 'F') - (b.p.sex === 'F')), go = ps.length && r < up && N.length < CAP;
    const s2 = new Set(seen).add(p), hi = go ? ps.map(x => [above(x.p, r + 1, s2), x.k]) : [];
    const n = node(p, hi.length ? hi.reduce((s, h) => s + h[0].x, 0) / hi.length : next++, r, { cut: !go && ps.length ? 1 : 0 });
    hi.forEach(([h, k]) => link(h, n, k)); return n;
  };
  const tie = (c, p) => core.parents(c, mode).find(x => x.p === p) || { k: '' };
  if (!kn || !kn.b) { // an ancestor, or no link: everyone above, then the line down to the starting person
    let cur = above(F, 0, new Set());
    if (kn) for (let i = kn.a - 1; i >= 0; i--) {
      const c = kn.up[i], t = tie(c, cur.p), co = core.parents(c, mode).filter(x => x.p !== cur.p && !!x.birth === !!t.birth && x.k === t.k), o = co.find(x => x.p.sex !== cur.p.sex) || (co.length === 1 ? co[0] : null); let x = cur.x, ot = null;
      if (o) { ot = node(o.p, cur.x + (cur.p.sex === 'F' ? -1 : 1), cur.r, {}); x = (cur.x + ot.x) / 2; }
      const n = node(c, x, cur.r - 1, { line: 1 }); link(cur, n, t.k); if (ot) link(ot, n, o.k); cur = n;
    }
  } else { // a cousin, aunt, child and so on: two lines down from the ancestor they share
    const top = node(kn.m, 0, 0, { line: 1 }), first = [kn.up[kn.a - 1], kn.down[kn.b - 1]].filter(Boolean), o = core.parents(first[0], mode).find(x => x.p !== kn.m && first.every(c => core.parents(c, mode).some(q => q.p === x.p)));
    const ot = o && node(o.p, kn.m.sex === 'F' ? -1 : 1, 0, {}), mid = ot ? ot.x / 2 : 0, w = kn.a ? .75 : 0;
    for (const [ln, x] of [[kn.up, mid - w], [kn.down, mid + w]]) { let cur = top; for (let i = ln.length - 2; i >= 0; i--) { const n = node(ln[i], x, cur.r - 1, { line: 1 }); link(cur, n, tie(ln[i], cur.p).k); if (cur === top && ot) link(ot, n, tie(ln[i], ot.p).k); cur = n; } }
  }
  const f = zs * Math.max(1, wide / .56), cw = Math.round(178 * f), ch = Math.round(112 * zs * Math.max(1, wide / .6)), gx = 18, gy = 40, pad = 24;
  const x0 = Math.min(...N.map(n => n.x)), r1 = Math.max(...N.map(n => n.r)), X = n => pad + (n.x - x0) * (cw + gx), Yy = n => pad + (r1 - n.r) * (ch + gy);
  const w = 2 * pad + (Math.max(...N.map(n => n.x)) - x0) * (cw + gx) + cw, h = 2 * pad + (r1 - Math.min(...N.map(n => n.r))) * (ch + gy) + ch;
  const lines = L.map(([a, b, k]) => { const ax = X(a) + cw / 2, bx = X(b) + cw / 2, ay = Yy(a) + ch, by = Yy(b), m = ay + gy / 2 + (k ? 7 : 0); return `<path d="M${ax} ${ay}V${m}H${bx}V${by}"${k ? ' stroke-dasharray="5 4"' : ''}/>`; }).join('');
  const card = n => {
    const { p } = n, ok = shown(p), g = anc.get(p), y = ok && span(p), k = p === root ? 'Starting person' : p === F && kn ? kn.l[0].toUpperCase() + kn.l.slice(1) : g ? core.rel(g.g, p.sex) : '';
    const life = ok && (p.b || p.d) ? `${p.b ? roughly(p.b) : '?'} to ${p.d ? roughly(p.d) : p.dead ? '?' : 'not recorded'}` : '';
    const nb = L.find(l => l[0] === n && l[2]);
    return `<button class="tc${n.line ? ' line' : ''}${p === F ? ' f' : ''}${p === root ? ' r' : ''}" data-p="${p.i}" style="left:${X(n)}px;top:${Yy(n)}px;width:${cw}px;height:${ch}px" title="${esc(nameOf(p))}"><b>${esc(nameOf(p))}</b>${k ? `<i>${esc(k)}${nb ? `, ${esc(nb[2] === 'other' ? 'not by birth' : nb[2])}` : ''}</i>` : nb ? `<i>${esc(nb[2])}</i>` : ''}${life ? `<span>${life}</span>` : ''}${n.cut ? '<u>↑ More above</u>' : ''}<span class="ny">${y ? `New York ${y[0]}${y[1] > y[0] ? ` to ${y[1]}` : ''}` : ''}</span></button>`;
  };
  $('ti').innerHTML = `<svg width="${w}" height="${h}" fill="none" stroke="var(--soft)" stroke-width="2">${lines}</svg>` + N.map(card).join('');
  const fn = N.find(n => n.p === F); tdim = [w, h, X(fn) + cw / 2, Yy(fn) + ch / 2];
  const you = nameOf(root), him = nameOf(F), kt = { adoptive: 'an adoptive', foster: 'a foster', step: 'a step' };
  $('trel').innerHTML = (F === root ? `<b>${esc(you)}</b> and the generations above.` : kn ? `<b>${esc(him)}</b> is the <b>${esc(kn.l)}</b> of ${esc(you)}${kn.k ? `, through ${kt[kn.k] || 'a non-birth'} link` : ''}.` : `<b>${esc(him)}</b> has no parent link in this file to ${esc(you)}, so only ${esc(him)}'s own ancestors are drawn.`) + (demo ? ' Invented example tree.' : '') + (N.length >= CAP ? ` Only the first ${CAP} people are drawn. Choose someone near the top to go further.` : '');
  for (const i of ['b-map', 'b-time', 'b-all']) $(i).hidden = F === root;
  fitTree(.9, 1);
}
// Half a view of room on every side, so any part of the tree can be dragged to the middle: the middle of the view is at scroll / ts
function setTs(s, cx, cy, dx = 0, dy = 0) { // dx, dy: how far from the middle of the view that point should land
  const t = $('tree'), w = t.clientWidth, h = t.clientHeight; ts = Math.max(.15, Math.min(1.6, s)); $('ti').style.transform = `translate(${w / 2}px,${h / 2}px) scale(${ts})`;
  $('tw').style.width = tdim[0] * ts + w + 'px'; $('tw').style.height = tdim[1] * ts + h + 'px'; t.scrollLeft = cx * ts - dx; t.scrollTop = cy * ts - dy;
}
const treeFit = () => Math.min(1, $('tree').clientWidth / tdim[0], $('tree').clientHeight / tdim[1]);
function fitTree(lo, hi) {
  const t = $('tree'), s = Math.max(lo, Math.min(hi, treeFit())), mid = (c, all, view) => all <= view ? all / 2 : Math.max(view / 2, Math.min(all - view / 2, c));
  setTs(s, mid(tdim[2], tdim[0], t.clientWidth / s), mid(tdim[3], tdim[1], t.clientHeight / s));
}
document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
  const m = b.dataset.t, t = $('tree'), cx = t.scrollLeft / ts, cy = t.scrollTop / ts, d = .5;
  if (m === 'home') return fitTree(.15, 1); if (m === 'in' || m === 'out') return setTs(ts * (m === 'in' ? 1.3 : 1 / 1.3), cx, cy);
  t.scrollBy({ left: m === 'left' ? -d * t.clientWidth : m === 'right' ? d * t.clientWidth : 0, top: m === 'up' ? -d * t.clientHeight : m === 'down' ? d * t.clientHeight : 0, behavior: glide() });
});
// Mouse: hold and drag to move, wheel to zoom. A finger scrolls the tree by itself.
{
  const t = $('tree'); let at = null, far = 0;
  t.onpointerdown = e => { far = 0; if (e.pointerType === 'mouse' && !e.button && e.target.closest('#tw')) at = [e.clientX, e.clientY, t.scrollLeft, t.scrollTop]; };
  t.onpointermove = e => {
    if (!at) return; if (!e.buttons) { at = null; return; } const x = e.clientX - at[0], y = e.clientY - at[1]; far = Math.max(far, Math.hypot(x, y)); if (far < 6) return;
    if (!t.hasPointerCapture(e.pointerId)) { t.setPointerCapture(e.pointerId); t.classList.add('drag'); } t.scrollLeft = at[2] - x; t.scrollTop = at[3] - y;
  };
  t.onpointerup = t.onpointercancel = () => { at = null; t.classList.remove('drag'); setTimeout(() => { far = 0; }); };
  t.addEventListener('click', e => { if (far >= 6) { e.stopPropagation(); e.preventDefault(); } }, true); // the end of a drag is not a choice
  t.addEventListener('wheel', e => {
    const pinch = e.ctrlKey || e.metaKey; if (passing(e) || sideways(e) && !pinch) return; e.preventDefault();
    const min = Math.max(.15, Math.min(ts, treeFit())), s = Math.max(min, ts * wheelBy(e)); if (!pinch && e.deltaY > 0 && s >= ts) return scrollBy(0, wheelPx(e));
    const r = t.getBoundingClientRect(), dx = e.clientX - r.left - t.clientWidth / 2, dy = e.clientY - r.top - t.clientHeight / 2; setTs(s, (t.scrollLeft + dx) / ts, (t.scrollTop + dy) / ts, dx, dy);
  }, { passive: false });
}
$('ti').onclick = e => { const b = e.target.closest('.tc'); if (b) { const p = T.P[+b.dataset.p]; focus = p === root ? null : p; regroup(); tree(); } };
pick('focus', v => { const p = find(v); if (p) focus = p === root ? null : p; regroup(); tree(); });
$('gens').onchange = () => tree();
$('b-all').onclick = () => { focus = null; regroup(); tree(); };
$('b-path').onclick = () => { solo = focus || root; tab('all'); follow(solo); toView(); };
for (const [b, v] of [['b-map', 'map'], ['b-time', 'time']]) $(b).onclick = () => { $('set').value = 'branch'; sel = null; regroup(); tab(v); };
const size = () => { const w = $('map').clientWidth, h = $('map').clientHeight; if (w === W && h === H || !w) return; const was = k / k0, cx = (W / 2 - tx) / k, cy = (H / 2 - ty) / k; W = w; H = h; $('map').style.setProperty('--mh', h + 'px'); fit(); if (Math.abs(was - 1) < .02) home(); else { k = was * k0; tx = W / 2 - k * cx; ty = H / 2 - k * cy; } view(); };
W = $('map').clientWidth; H = $('map').clientHeight; $('map').style.setProperty('--mh', H + 'px'); measure(); home(); use(demoTree(), true); reading.ready();
const ro = new ResizeObserver(size); ro.observe($('map'));
new ResizeObserver(() => { const t = $('tree'); if (tdim && t.clientWidth) setTs(ts, t.scrollLeft / ts, t.scrollTop / ts); }).observe($('tree'));
}
