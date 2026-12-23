{
const $ = i => document.getElementById(i), D = JSON.parse($('data').textContent), Z = core.gazetteer(D);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Y0 = 1683, Y1 = core.NOW, RES = { 1898: 'Indian Lake', 1906: 'New Croton', 1912: 'Delta', 1915: 'Ashokan and Hinckley', 1917: 'Kensico', 1925: 'Stillwater', 1926: 'Schoharie', 1930: 'Great Sacandaga', 1950: 'Rondout', 1954: 'Neversink', 1955: 'Pepacton', 1964: 'Cannonsville', 1965: 'Allegheny' };
$('resl').textContent = Object.entries(RES).map(([y, n]) => `${n} (${y})`).join(', ');
$('year').max = $('slide').max = Y1;
let T = null, demo = true, root = null, year = 1838, anc = null, sel = null, res = [], fixes = new Map(), limit = {}, recYears = [];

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
    [12, 'Abram /Teller/', 'M', 9, 'BIRT|1836|Kingston, Ulster, New York', 'CENS|1860|Dryden, Tompkins, New York', 'DEAT|1899|Dryden, Tompkins, New York'],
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
    [26, 'Elijah /Slade/', 'M', 0, 'BIRT|1820|Marietta, Washington, Ohio', 'RESI|1848|Auburn, Cayuga, New York', 'DEAT|1889|Auburn, Cayuga, New York'],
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
  T = t; demo = isDemo; fixes = new Map(); sel = null;
  root = T.P[0];
  if (core.ancestors(root, 'all').size < 3) { let best = 0; for (const p of T.P.slice(0, 5000)) { const n = core.ancestors(p, 'all').size; if (n > best) best = n, root = p; } }
  $('linkbox').hidden = !T.odd; $('links').value = 'all'; $('set').value = 'anc'; $('living').checked = false;
  $('forget').hidden = isDemo; $('drop').hidden = !isDemo;
  // The browser's own suggestion list slows down past a few thousand names; typing a full name still works.
  $('people').innerHTML = T.P.slice(0, 4000).map(p => `<option value="${esc(tag(p))}">`).join('');
  $('root').value = tag(root); regroup();
  if (!isDemo) { year = busiest(); home(); }
  setYear(year);
}
const tag = p => `${p.n}${p.b || p.d ? ` (${p.b ? p.b.a : ''}–${p.d ? p.d.b : ''})` : ''} · ${p.id}`;
const people = () => $('set').value === 'all' ? T.P : T.P.filter(p => anc.has(p));
const shown = p => $('living').checked || !p.living;
const rs = (s, y) => fixes.get(s) || Z.resolve(s, y);
const onMap = r => r.k === 'pt' || r.k === 'co';
function regroup() {
  anc = core.ancestors(root, $('links').value);
  const s = new Set(); for (const p of people()) if (shown(p)) for (const e of p.ev) if (e.pl && e.d.ex && onMap(rs(e.pl, e.d.a))) s.add(e.d.a);
  recYears = [...s].filter(y => y >= Y0).sort((a, b) => a - b);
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
    say(`${T.P.length.toLocaleString()} people read. ${T.P.some(p => p.living) ? T.P.filter(p => p.living).length.toLocaleString() + ' may be living and are left off.' : ''} Check the starting person below.`);
  } catch (e) { say(e.message || 'That file could not be read.', 1); }
}
$('file').onchange = e => { load(e.target.files[0]); e.target.value = ''; };
$('forget').onclick = () => { year = 1838; use(demoTree(), true); home(); say('Your file has been forgotten. This is the invented example again.'); };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); load(e.dataTransfer?.files[0]); });

/* ---------- controls ---------- */
function setYear(y) { year = Math.max(Y0, Math.min(Y1, Math.round(y) || year)); $('year').value = $('slide').value = year; limit = {}; draw(); }
document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => setYear(year + +b.dataset.s));
$('year').onchange = e => setYear(+e.target.value); $('year').onkeydown = e => { if (e.key === 'Enter') setYear(+e.target.value); };
let raf = 0; $('slide').oninput = e => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setYear(+e.target.value)); };
$('prevr').onclick = () => { const y = recYears.filter(y => y < year).at(-1); if (y) setYear(y); };
$('nextr').onclick = () => { const y = recYears.find(y => y > year); if (y) setYear(y); };
$('root').onfocus = e => e.target.select();
$('root').onchange = e => {
  const v = e.target.value.trim(), k = core.norm(v), p = T.P.find(p => tag(p) === v) || (k && T.P.find(p => core.norm(p.n) === k)) || (k && T.P.find(p => core.norm(p.n).includes(k)));
  if (p) { root = p; $('set').value = 'anc'; sel = null; } $('root').value = tag(root); regroup(); draw();
};
for (const i of ['set', 'links', 'living']) $(i).onchange = () => { sel = null; regroup(); draw(); };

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
svg.innerHTML = `<g id="base" class="base"><path d="${D.land}" fill="var(--land)" fill-rule="evenodd"/><path d="${D.states}" fill="none" stroke="var(--soft)" stroke-width="1" opacity=".6"/><g id="cty"></g>
<path id="riv" d="${D.rivers}" fill="none" stroke="var(--sealine)" stroke-width="1" opacity=".8"/><g id="water"></g><g id="canal" fill="none" stroke="var(--canal)" stroke-width="2.6" stroke-linejoin="round"></g><g id="rail" fill="none" stroke="var(--ink)"></g><g id="roads" fill="none" stroke="var(--road)" stroke-linejoin="round"><path d="${D.roads[0]}" stroke-width="2"/><path d="${D.roads[1]}" stroke-width="1.1"/></g><g id="lines" fill="none"></g></g><g id="labels"></g><g id="pins"></g>`;
$('water').innerHTML = D.water.map(([y, b, s], i) => `<path class="wb" data-l="${i === 1 ? 'rivers' : 'lakes'}" data-y="${y}" d="${b}" fill-rule="evenodd"/>` + (s ? `<path class="ws" data-l="${i === 1 ? 'rivers' : 'lakes'}" fill="var(--sea)" d="${s}" fill-rule="evenodd"/>` : '')).join('');

/* ---------- layers and reading settings (shared/display-kit/display.js) ---------- */
const line = (c, w, x = '') => `<svg width="26" height="10"><path d="M0 5H26" stroke="${c}" stroke-width="${w}"/>${x}</svg>`, block = (f, x = '') => `<svg width="26" height="14"><rect x="1" y="1" width="24" height="12" rx="3" fill="${f}" stroke="var(--sealine)" ${x}/></svg>`;
const layerOn = displayKit.layers($('layers'), [
  ['lakes', 'Lakes and ponds', 1, block('var(--sea)')], ['rivers', 'Rivers', 1, line('var(--sealine)', 2)], ['dry', 'Reservoirs not built yet', 1, block('none', 'stroke-dasharray="3 3"')],
  ['canals', 'Canals', 1, line('var(--canal)', 3)], ['rail', 'Railroads', 1, line('var(--ink)', 1.6, '<path d="M0 5H26" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 5"/>')], ['roads', 'Today\'s highways', 0, line('var(--road)', 2.4)],
  ['clines', 'County lines', 1, line('var(--cty)', 1.4)], ['ccolors', 'County colors', 1, '<svg width="26" height="14"><path d="M1 1H13V13H1z" fill="var(--w1)"/><path d="M13 1H25V13H13z" fill="var(--w2)"/></svg>'], ['cnames', 'County names', 1], ['pnames', 'Town names', 1],
], { own: 'ny-year-map', onChange: () => draw() });
/* How wide the chosen typeface runs, so map labels never overlap. */
let zs = 1, wide = .56; const ctx = document.createElement('canvas').getContext('2d'), RULER = 'Montgomery Schenectady St. Lawrence';
const reading = displayKit.reading($('read'), { own: 'ny-year-map', onChange: () => { measure(); if (res.map) view(); } });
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
  for (const [i, l] of [['riv', 'rivers'], ['canal', 'canals'], ['rail', 'rail'], ['roads', 'roads']]) show($(i), layerOn(l));
  labels(); pins();
}
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
  const m = b.dataset.m, s = Math.min(W, H) * .3;
  if (m === 'in') return zoom(1.7); if (m === 'out') return zoom(1 / 1.7); if (m === 'home') { home(); return view(); }
  tx += m === 'left' ? s : m === 'right' ? -s : 0; ty += m === 'up' ? s : m === 'down' ? -s : 0; view();
});
const ptr = new Map(); let moved = 0;
svg.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; };
svg.onpointermove = e => {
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
svg.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && k <= k0 * 1.05) return; e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
svg.ondblclick = e => { const r = svg.getBoundingClientRect(); zoom(2, e.clientX - r.left, e.clientY - r.top); };

/* ---------- drawing ---------- */
let act = [], spots = [], busy = new Set();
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
        if (a.r.k === 'pt') { const g = a.r.g; o.key = 'p' + g.i; o.x = g.x; o.y = g.y; o.name = g.n; o.then = Z.at(g, year); o.now = g.c; }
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
  res = compute(); act = active(year); busy = new Set(res.map.map(o => o.county ? o.key.slice(1) : o.then));
  if (sel && !res.map.some(o => o.key === sel)) sel = null;
  $('cty').innerHTML = act.map(i => { const id = D.cv[i][0], nc = /^nca/.test(id); return `<path d="${pathOf(i)}" fill="${nc || !layerOn('ccolors') ? 'none' : `var(--w${D.col[id]})`}" fill-opacity="${busy.has(id) ? 1 : .55}" stroke="${layerOn('clines') ? 'var(--cty)' : 'none'}" stroke-width="1.1" stroke-linejoin="round" fill-rule="evenodd"/>`; }).join('');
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
  $('prevr').disabled = !recYears.some(y => y < year); $('nextr').disabled = !recYears.some(y => y > year);
  document.querySelectorAll('[data-leg]').forEach(e => { e.hidden = !layerOn(e.dataset.leg); });
  list(); facts(); view();
}
function labels() {
  if (!layerOn('cnames')) { $('labels').innerHTML = ''; return; }
  const o = []; const used = [];
  for (const i of [...act].sort((a, b) => (busy.has(D.cv[b][0]) - busy.has(D.cv[a][0])) || D.cv[b][6] - D.cv[a][6])) {
    const v = D.cv[i]; if (/^nca/.test(v[0])) continue;
    const r = v[6] * k, x = v[4] * k + tx, y = v[5] * k + ty; if (x < -80 || y < -20 || x > W + 80 || y > H + 20) continue;
    const s = zs * Math.max(11, Math.min(17, r * 2.5 / v[1].length * 1.5)), w = v[1].length * s * wide;
    if (w > r * 2.9 * Math.max(1, zs * wide / .56)) continue;
    const b = [x - w / 2, y - s, x + w / 2, y + 4]; if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue; used.push(b);
    o.push(`<text class="cn" x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${s.toFixed(1)}">${esc(v[1])}</text>`);
  }
  $('labels').innerHTML = o.join('');
}
function pins() {
  const g = new Map();
  for (const o of res.map || []) { const q = g.get(o.key) || g.set(o.key, { keys: new Set([o.key]), x: o.x * k + tx, y: o.y * k + ty + (o.county ? 20 : 0), c: o.county, o: [], name: o.name }).get(o.key); q.o.push(o); }
  spots = [];
  for (const q of [...g.values()].sort((a, b) => b.o.length - a.o.length)) {
    const n = spots.find(s => !s.c === !q.c && Math.hypot(s.x - q.x, s.y - q.y) < 24);
    if (n) { n.o.push(...q.o); q.keys.forEach(x => n.keys.add(x)); n.more = (n.more || 0) + 1; } else spots.push(q);
  }
  const box = [], out = [];
  for (const s of spots) { const n = s.o.length, r = n > 1 ? (11 + Math.min(6, n / 4)) * zs : 8; s.r = r; box.push([s.x - r, s.y - r, s.x + r, s.y + r]); }
  spots.forEach((s, i) => {
    if (s.x < -30 || s.y < -30 || s.x > W + 30 || s.y > H + 30) return;
    const n = s.o.length, r = s.r, rec = s.o.some(o => o.rec), on = sel && s.keys.has(sel), t = s.name + (s.more ? ` +${s.more}` : ''), w = t.length * 13 * zs * wide;
    let L = null; if (layerOn('pnames')) for (const [dx, a] of [[r + 6, 'start'], [-r - 6, 'end']]) { const x = s.x + dx, b = a === 'start' ? [x, s.y - 8, x + w, s.y + 8] : [x - w, s.y - 8, x, s.y + 8]; if (b[0] > 0 && b[2] < W && !box.some((q, j) => j !== i && b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { L = [x, a]; box.push(b); break; } }
    out.push(`<g class="pin${rec ? ' r' : ''}${on ? ' on' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(t)}: ${n} ${n === 1 ? 'person' : 'people'}">${s.c ? `<rect x="${s.x - r}" y="${s.y - r}" width="${2 * r}" height="${2 * r}" rx="2"/>` : `<circle cx="${s.x}" cy="${s.y}" r="${r}"/>`}${n > 1 ? `<text x="${s.x}" y="${s.y + 4.6 * zs}">${n}</text>` : ''}</g>` + (L ? `<text class="pl" x="${L[0]}" y="${s.y + 4.5 * zs}" text-anchor="${L[1]}">${esc(t)}</text>` : ''));
  });
  $('pins').innerHTML = out.join('');
}
const openPin = e => { const g = e.target.closest?.('.pin'); if (!g || moved > 5) return; const s = spots[+g.dataset.i]; sel = [...s.keys][0]; cap(s); list(); pins(); };
$('pins').onclick = openPin; $('pins').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPin(e); } };
function cap(s) {
  const by = new Map(); for (const o of s.o) (by.get(o.key) || by.set(o.key, []).get(o.key)).push(o);
  $('cap').innerHTML = [...by.values()].map(a => `<div><b>${esc(a[0].name)}</b>${a[0].county ? '' : `, ${esc(cty(a[0]))}`}: ${a.slice(0, 40).map(o => `${esc(o.p.n)} <span style="color:var(--soft)">(${esc(basis(o))})</span>`).join('; ')}</div>`).join('') + '<button aria-label="Close">✕</button>';
  $('cap').hidden = false; $('cap').querySelector('button').onclick = () => { $('cap').hidden = true; sel = null; list(); pins(); };
}

/* ---------- words ---------- */
const cty = o => o.then && !/^nca/.test(o.then) ? `${nameIn(o.then, year)} County` : 'outside any New York county';
const nice = s => s.toLowerCase().replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g, m => m[0].toUpperCase() + m.slice(1)).replace(/^abt\b/, 'about').replace(/^bef\b/, 'before').replace(/^aft\b/, 'after').replace(/^bet\b/, 'between');
const basis = o => o.rec ? o.e.l : o.gap <= 0 ? o.e.l + (o.e.d.raw.match(/^\d{4}$/) ? '' : `, ${nice(o.e.d.raw)}`) : `last recorded ${o.e.d.per ? o.e.d.b : o.e.d.a}, ${o.gap} ${o.gap === 1 ? 'year' : 'years'} earlier: ${o.e.l}`;
function row(o) {
  let h = `<b>${esc(o.p.n)}</b>${o.rel ? ` <i>${esc(o.rel)}</i>` : ''}<br>`;
  if (o.r && onMap(o.r)) {
    h += `<span class="dot${o.rec ? ' r' : ''}${o.county ? ' q' : ''}"></span><span class="w">${esc(o.name)}${o.county ? '' : `, ${esc(cty(o))}`}</span>`;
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
  const sec = (id, t, a, f) => { if (!a.length) return ''; const m = limit[id] || 150; return `<h3>${t} <span>${a.length}</span></h3>` + a.slice(0, m).map(f).join('') + (a.length > m ? `<button data-more="${id}">Show ${Math.min(150, a.length - m)} more</button>` : ''); };
  let h = sec('map', 'On the map', res.map, o => `<div class="p go${sel === o.key ? ' on' : ''}" data-k="${o.key}" tabindex="0" role="button">${row(o)}</div>`);
  if (!h) h = `<h3>On the map</h3><p class="none">Nobody in this file can be placed in New York in ${year}. ${recYears.length ? `The dated New York records run from ${recYears[0]} to ${recYears.at(-1)}.` : 'The file has no dated New York places this page can read. It covers New York State only.'}</p>`;
  h += sec('un', 'Could not be placed', res.un, o => `<div class="p">${row(o)}</div>`) + sec('out', 'Outside New York', res.out, o => `<div class="p">${row(o)}</div>`) + sec('silent', 'Alive, with no place on record yet', res.silent, o => `<div class="p">${row(o)}</div>`);
  const f = []; if (res.living) f.push(`${res.living} who may be living ${res.living === 1 ? 'is' : 'are'} left off.`); if (res.nodate) f.push(`${res.nodate} with no dates at all cannot be shown in any year.`);
  if (f.length) h += `<p class="none">${f.join(' ')}</p>`;
  $('who').innerHTML = h;
}
$('who').onclick = e => {
  const b = e.target.closest('button'), r = e.target.closest('.go');
  if (b?.dataset.more) { limit[b.dataset.more] = (limit[b.dataset.more] || 150) + 150; return list(); }
  if (b?.dataset.fix || b?.dataset.co) { fixes.set(b.dataset.s, b.dataset.fix ? { k: 'pt', g: Z.G.find(g => g.i === +b.dataset.fix), note: 'Placed by your choice' } : { k: 'co', c: b.dataset.co, note: 'Placed by your choice' }); regroup(); return draw(); }
  if (r) { const k1 = r.dataset.k, t = $('who').scrollTop; sel = sel === k1 ? null : k1; list(); $('who').scrollTop = t; if (sel) { const o = res.map.find(o => o.key === sel), x = o.x * k + tx, y = o.y * k + ty; if (x < 40 || y < 40 || x > W - 40 || y > H - 40) { tx += W / 2 - x; ty += H / 2 - y; } view(); const s = spots.find(s => s.keys.has(sel)); if (s) cap(s); } else { $('cap').hidden = true; pins(); } }
};
$('who').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('go')) { e.preventDefault(); e.target.click(); } };
const day = n => `${n % 100} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Math.floor(n / 100) % 100 - 1]}`;
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
function facts() {
  const real = act.filter(i => !/^nca/.test(D.cv[i][0])), f = [], yr = n => Math.floor(n / 1e4);
  $('fh').textContent = `New York in ${year}`;
  f.push(`${new Set(real.map(i => D.cv[i][0])).size} counties, against 62 today.${year < 1777 ? ' New York also claimed what is now Vermont.' : ''}`);
  const nw = Object.keys(born).filter(c => yr(born[c]) === year && year > 1683 && D.born[c]); for (const c of nw) f.push(`${nameIn(c, year)} County was created this year, on ${day(born[c])}, from ${D.born[c]}.`);
  const mv = D.cv.filter(v => yr(v[2]) === year && v[2] !== born[v[0]] && !/^nca/.test(v[0])).map(v => v[1]); if (mv.length) f.push(`Boundaries also moved this year for ${and([...new Set(mv)])}.`);
  const chg = [...new Map(res.map.filter(o => !o.county && o.now !== o.then && o.then).map(o => [o.name + o.now, o])).values()]; if (chg.length) f.push(`Look for records under the old county: ${and(chg.slice(0, 8).map(o => `${o.name} was in ${nameIn(o.then, year)}, not ${Z.cname.get(o.now)}`))}.`);
  const early = [...new Set(res.map.filter(o => o.early).map(o => `${o.name} (created ${yr(o.early)})`))]; if (early.length) f.push(`Your tree names a county that did not exist yet: ${and(early)}.`);
  const cn = [...new Set(D.canals.filter(c => c[0] <= year && year < c[1]).map(c => c[2]))]; if (cn.length) f.push(`Canals open: ${and(cn)}.`); else if (year < 1819) f.push('No canals on this map yet. The first sections open in 1819.');
  if (layerOn('roads')) f.push("Today's highways are drawn for bearings only. They are modern.");
  if (year < 1835) f.push('No railroads in the data until 1835.'); else if (year > 1911) f.push('Railroads are not drawn: the data ends in 1911.');
  const dry = Object.entries(RES).filter(([y]) => +y > year); if (dry.length) f.push(`Still dry land: ${and(dry.map(([y, n]) => `${n} (${y})`))}. ${layerOn('dry') ? 'Zoom in to see the dotted outlines.' : ''}`.trim());
  $('facts').innerHTML = f.map(t => `<li>${esc(t)}</li>`).join('');
}
$('copy').onclick = async e => {
  const st = d => { const t = document.createElement('div'); t.innerHTML = d.replace(/<button.*?<\/button>/g, '').replace(/<br>/g, '\n   '); return '- ' + t.textContent; };
  const s = [`New York in ${year}`, '', 'On the map', ...res.map.map(o => st(row(o))), '', 'Could not be placed', ...res.un.map(o => st(row(o))), '', 'Outside New York', ...res.out.map(o => st(row(o))), '', 'Alive, no place on record yet', ...res.silent.map(o => st(row(o)))].join('\n');
  const b = e.currentTarget; try { await navigator.clipboard.writeText(s); b.textContent = 'Copied'; } catch { b.textContent = 'Copying was blocked'; } setTimeout(() => b.textContent = 'Copy this year as text', 1800);
};
const size = () => { const w = $('map').clientWidth, h = $('map').clientHeight; if (w === W && h === H || !w) return; const was = k / k0, cx = (W / 2 - tx) / k, cy = (H / 2 - ty) / k; W = w; H = h; $('map').style.setProperty('--mh', h + 'px'); fit(); if (Math.abs(was - 1) < .02) home(); else { k = was * k0; tx = W / 2 - k * cx; ty = H / 2 - k * cy; } view(); };
W = $('map').clientWidth; H = $('map').clientHeight; $('map').style.setProperty('--mh', H + 'px'); measure(); home(); use(demoTree(), true); setYear(1838); reading.ready();
const ro = new ResizeObserver(size); ro.observe($('map'));
}
