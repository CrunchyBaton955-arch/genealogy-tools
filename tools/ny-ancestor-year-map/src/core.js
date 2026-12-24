/* Reads a GEDCOM and works out who was where in one year. No network, no storage: text in, objects out. */
const core = (() => {
  const NOW = new Date().getFullYear();
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\bsaint\b/g, 'st').replace(/\bmt\b\.?/g, 'mount').replace(/\bft\b\.?/g, 'fort').replace(/[^a-z0-9]/g, '');

  /* ---------- file to text ---------- */
  function decode(buf) {
    const u = new Uint8Array(buf);
    if (u[0] === 0x50 && u[1] === 0x4b) throw Error('That is a zip file. Unzip it first, then load the .ged file inside.');
    if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
    if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
    if (u[0] === 0x30 && u[1] === 0) return new TextDecoder('utf-16le').decode(u);
    const head = new TextDecoder('latin1').decode(u.subarray(0, 4000));
    const cs = (/^\s*1\s+CHAR\s+(\S+)/m.exec(head) || [])[1] || '';
    if (/ANSEL/i.test(cs)) return ansel(u);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u); }
    catch { return new TextDecoder('windows-1252').decode(u); }
  }
  function ansel(u) {
    const comb = { 0xe0: 0x309, 0xe1: 0x300, 0xe2: 0x301, 0xe3: 0x302, 0xe4: 0x303, 0xe5: 0x304, 0xe6: 0x306, 0xe7: 0x307, 0xe8: 0x308, 0xe9: 0x30c, 0xea: 0x30a, 0xf0: 0x327, 0xf1: 0x328, 0xf2: 0x323 };
    const one = { 0xa1: 'Ł', 0xa2: 'Ø', 0xa3: 'Đ', 0xa4: 'Þ', 0xa5: 'Æ', 0xa6: 'Œ', 0xb1: 'ł', 0xb2: 'ø', 0xb3: 'đ', 0xb4: 'þ', 0xb5: 'æ', 0xb6: 'œ', 0xb8: 'ı', 0xcf: 'ß' };
    const out = []; let hold = '';
    for (const c of u) {
      if (comb[c]) { hold += String.fromCharCode(comb[c]); continue; }
      out.push(c < 128 ? String.fromCharCode(c) : one[c] || '\ufffd');
      if (hold) { out.push(hold); hold = ''; }
    }
    return out.join('').normalize('NFC');
  }

  /* ---------- dates ---------- */
  const MON = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
  // {a,b: first and last possible year; ex: a definite single year; per: a stated period; bef, aft; o: sort order}
  // "1731/32" is one winter under the old and new calendars, which ended in 1752. Later, or further apart, a slash means a range.
  function slash(a, t) {
    if (!t) return [a];
    if (t.length < 2) return [a < 1752 && (a + 1) % 10 === +t ? a + 1 : a]; // "1731/2"
    let b = t.length > 2 ? +t : a - a % 100 + +t; if (t.length < 3 && b < a && a % 100 === 99) b += 100;
    return b === a + 1 && a < 1752 ? [b] : b > a ? [a, b] : [a];
  }
  function date(raw) {
    if (!raw) return null;
    let s = raw.toUpperCase();
    if (/@#D(FRENCH|HEBREW)|\bB\.?C\b/.test(s)) return null;
    s = s.replace(/@#D[^@]*@/g, ' ');
    const cut = s.replace(/\([^)]*\)/g, ' '); if (/\d{3}/.test(cut)) s = cut;
    const ys = [...s.matchAll(/(?<!\d)(\d{3,4})(?:\/(\d{1,4})(?![\d/]))?(?!\d)/g)].flatMap(m => slash(+m[1], m[2])).filter(y => y > 100 && y <= NOW + 1);
    if (!ys.length) return null;
    const a = Math.min(ys[0], ys[1] ?? ys[0]), b = Math.max(ys[0], ys[1] ?? ys[0]);
    const m = /\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)/.exec(s), d = /(?<!\d)(\d{1,2})\s+[A-Z]{3}/.exec(s);
    const o = a + (m ? (MON[m[1]] + (d ? +d[1] / 32 : 0)) / 12 : 0);
    const per = /\b(FROM|FRM|TO)\b/.test(s) && ys.length > 1;
    const bef = /\b(BEF|BEFORE)\b|^\s*TO\b/.test(s), aft = /\b(AFT|AFTER|SINCE)\b/.test(s) || (/\bFROM\b/.test(s) && ys.length < 2);
    const vague = /\b(ABT|ABOUT|CAL|EST|CIRCA|CA|C|SAY)\b/.test(s) || bef || aft || (a !== b && !per);
    return { a, b, ex: !vague && !per, per, bef, aft, o, raw: raw.trim() };
  }

  /* ---------- GEDCOM ---------- */
  const LABEL = { BIRT: 'born', CHR: 'baptised', BAPM: 'baptised', DEAT: 'died', RESI: 'residence', CENS: 'in a census', OCCU: 'working', MARR: 'married', MARB: 'marriage banns', MARL: 'marriage licence', ENGA: 'engaged', IMMI: 'arrived', EMIG: 'left from', NATU: 'naturalised', EDUC: 'at school', GRAD: 'graduated', RETI: 'retired', WILL: 'made a will', PROP: 'owned property', ADOP: 'adopted', CONF: 'confirmed', FCOM: 'first communion', DIV: 'divorced', _MILT: 'military record', _EMPLOY: 'working', _SEPR: 'separated', ORDN: 'ordained' };
  // Burial, probate and the like happen after a life, and some facts carry a place that is not a whereabouts.
  const SKIP = new Set(['BURI', 'CREM', 'PROB', 'SSN', '_FUN', '_DNA', 'NATI', 'CAST', 'DSCR', 'TITL', 'CHAN', 'SOUR', 'OBJE', 'NOTE', 'FAMC', 'FAMS', 'NAME', 'SEX', 'REFN', 'RELI', 'ALIA', 'ASSO', 'IDNO', 'BLES', 'BAPL', 'ENDL', 'SLGC', 'SLGS', 'CONL', '_PHOTO']);
  const SKIPTYPE = /obit|funeral|burial|cremat|probate|estate|grave|dna|ssn|social security/i;

  // Still New York records, so the timeline lists them, but they never place a living person on the map.
  const LATE = { BURI: 'buried', CREM: 'cremated', PROB: 'probate' }, LATETYPE = /funeral|burial|cremat|probate|estate|grave/i;

  function parse(text) {
    if (!/^\ufeff?\s*0\s+HEAD/.test(text.slice(0, 200))) throw Error('That does not look like a GEDCOM file. A GEDCOM ends in .ged and starts with the line "0 HEAD".');
    const recs = []; let st = [], skipped = 0;
    const re = /[^\r\n]+/g, ln = /^\s*(\d{1,2})\s+(?:@([^@]+)@\s+)?([A-Za-z0-9_]+)(?: ?(.*))?$/;
    let m, keep = false;
    while ((m = re.exec(text))) {
      const q = ln.exec(m[0].replace(/^\ufeff/, '')); if (!q) { skipped++; continue; }
      const L = +q[1], n = { t: q[3].toUpperCase(), v: q[4] || '', c: [] };
      if (L === 0) { keep = n.t === 'INDI' || n.t === 'FAM'; if (keep) { n.id = q[2]; recs.push(n); } st = [n]; continue; }
      if (!keep || L > 4 || !st[L - 1]) continue;
      if (n.t === 'CONC' || n.t === 'CONT') { const p = st[L - 1]; p.v += (n.t === 'CONT' ? ' ' : '') + n.v; continue; } // a line can be split at a space, so nothing is trimmed until all parts are joined
      st[L - 1].c.push(n); st[L] = n; st.length = L + 1;
    }
    const trim = n => { n.v = n.v.trim(); n.c.forEach(trim); }; recs.forEach(trim);
    const get = (n, t) => n.c.find(x => x.t === t), all = (n, t) => n.c.filter(x => x.t === t), ref = v => v.replace(/@/g, '');
    const P = new Map();
    const evs = (n, into, late, und) => {
      for (const e of n.c) {
        const ty = get(e, 'TYPE')?.v || '', after = LATE[e.t] || (!SKIP.has(e.t) && LATETYPE.test(ty) ? ty.toLowerCase() : '');
        if (!after && (SKIP.has(e.t) || SKIPTYPE.test(ty))) continue;
        const d = date(get(e, 'DATE')?.v); let pl = get(e, 'PLAC')?.v || '';
        if (!pl) { const ad = get(e, 'ADDR'); if (ad) pl = ['CITY', 'STAE', 'CTRY'].map(t => get(ad, t)?.v).filter(Boolean).join(', '); }
        if (!d && !pl.trim()) continue;
        (d ? after ? late : into : und).push({ t: e.t, d, pl: pl.trim(), l: after || LABEL[e.t] || (ty || e.t.replace(/^_+/, '') || 'record').toLowerCase() });
      }
    };
    for (const r of recs) if (r.t === 'INDI') {
      const nm = (get(r, 'NAME')?.v || '').replace(/\//g, ' ').replace(/\s+/g, ' ').trim() || 'Name not given';
      const p = { id: r.id, n: nm, sex: get(r, 'SEX')?.v[0] || '', ev: [], late: [], und: [], par: [], i: P.size };
      evs(r, p.ev, p.late, p.und);
      const dt = (...t) => { for (const k of t) for (const e of all(r, k)) { const d = date(get(e, 'DATE')?.v); if (d) return d; } return null; };
      p.b = dt('BIRT', 'CHR', 'BAPM'); p.d = dt('DEAT', 'BURI', 'CREM');
      p.dead = ['DEAT', 'BURI', 'CREM', 'PROB'].some(t => get(r, t) && get(r, t).v !== 'N');
      p.priv = !!get(r, '_PRIV') || /privacy|confidential/i.test(get(r, 'RESN')?.v || '');
      p.famc = all(r, 'FAMC').map(f => ({ f: ref(f.v), k: get(f, 'PEDI')?.v || '' }));
      const ad = get(r, 'ADOP'), af = ad && get(ad, 'FAMC'); if (af) p.adop = { f: ref(af.v), w: (get(af, 'ADOP')?.v || 'BOTH').toUpperCase() };
      p.bp = get(r, 'BIRT') && get(get(r, 'BIRT'), 'PLAC')?.v || '';
      P.set(r.id, p);
    }
    const nonbirth = k => /adopt|foster|step|guardian|sealing|friend|related|sponsor/i.test(k);
    const kindOf = k => /adopt/i.test(k) ? 'adoptive' : /foster/i.test(k) ? 'foster' : /step/i.test(k) ? 'step' : 'other';
    let odd = 0; const kidsOf = new Map();
    for (const p of P.values()) for (const f of p.famc) kidsOf.has(f.f) ? kidsOf.get(f.f).push(p) : kidsOf.set(f.f, [p]);
    for (const r of recs) if (r.t === 'FAM') {
      const h = P.get(ref(get(r, 'HUSB')?.v || '')), w = P.get(ref(get(r, 'WIFE')?.v || '')), fe = [], fl = [], fu = [];
      evs(r, fe, fl, fu); for (const x of [h, w]) if (x) { x.ev.push(...fe); x.late.push(...fl); x.und.push(...fu); }
      const kids = new Map(all(r, 'CHIL').map(c => [ref(c.v), c]));
      for (const p of kidsOf.get(r.id) || []) if (!kids.has(p.id)) kids.set(p.id, { c: [] });
      for (const [id, c] of kids) {
        const kid = P.get(id); if (!kid) continue;
        const pedi = kid.famc.find(f => f.f === r.id)?.k || '';
        for (const [x, tag, who] of [[h, '_FREL', 'HUSB'], [w, '_MREL', 'WIFE']]) if (x) {
          // Family Tree Maker and Ancestry write _FREL and _MREL on the child line; the standard writes PEDI on the child.
          let k = get(c, tag)?.v || pedi;
          if (kid.adop?.f === r.id && (kid.adop.w === 'BOTH' || kid.adop.w === who)) k = 'adopted';
          const nb = nonbirth(k); if (nb) odd++;
          if (!kid.par.some(q => q.p === x)) kid.par.push({ p: x, birth: !nb, k: nb ? kindOf(k) : '' });
          if (!nb && kid.b && kid.bp) x.ev.push({ t: 'child', d: x === w ? kid.b : { ...kid.b, ex: false }, pl: kid.bp, l: 'a child was born here', kid: 1, who: kid });
        }
      }
    }
    for (const p of P.values()) {
      p.ev = p.ev.filter(e => (!p.b || p.b.aft || p.b.bef || e.d.b >= p.b.a) && (!p.d || p.d.aft || e.d.a <= p.d.b)).sort((x, y) => x.d.o - y.d.o || (x.kid || 0) - (y.kid || 0));
      // Born by the earliest record. "After 1900" sets no latest year, so it says nothing here.
      p.max = Math.min(9999, ...[p.b, ...p.ev.map(e => e.d)].filter(d => d && !d.aft).map(d => d.per ? d.a : d.b));
    }
    // Latest year each person can have been born, carried through the family, so undated people of 1800 are not taken for living ones.
    for (let i = 0, ch = true; ch && i < 40; i++) {
      ch = false;
      const cut = (p, y) => { if (y < p.max) { p.max = y; ch = true; } };
      for (const p of P.values()) for (const { p: q, birth } of p.par) if (birth) {
        if (p.max < 9999) cut(q, p.max - 12); cut(p, q.max + (q.sex === 'F' ? 60 : 90)); if (q.d && !q.d.aft) cut(p, q.d.b + 1);
      }
    }
    for (const p of P.values()) p.living = p.priv || (!p.dead && p.max > NOW - 110);
    return { P: [...P.values()], byId: P, odd, skipped };
  }

  /* ---------- ancestors ---------- */
  // mode: all | birth | adopt (an adoptive parent replaces the birth parents where both are recorded)
  function parents(p, mode) {
    if (mode === 'birth') return p.par.filter(x => x.birth);
    if (mode === 'adopt' && p.par.some(x => x.k === 'adoptive')) return p.par.filter(x => x.k === 'adoptive');
    return p.par;
  }
  function ancestors(root, mode) {
    const g = new Map([[root, { g: 0, k: '' }]]); let q = [root];
    while (q.length) {
      const nx = [];
      for (const p of q) {
        for (const x of parents(p, mode)) if (!g.has(x.p)) { const me = g.get(p); g.set(x.p, { g: me.g + 1, k: x.k || me.k, s: x.p.sex, from: p }); nx.push(x.p); }
      }
      q = nx;
    }
    return g;
  }
  function rel(g, sex) {
    if (g === 0) return 'Starting person';
    const w = sex === 'M' ? 'father' : sex === 'F' ? 'mother' : 'parent';
    if (g === 1) return w[0].toUpperCase() + w.slice(1);
    if (g === 2) return 'Grand' + w;
    if (g === 3) return 'Great-grand' + w;
    const n = g - 2, o = n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
    return n + o + ' great-grand' + w;
  }

  // How p is related to root through their nearest shared ancestor m: up is the line from root to m, down the line from p to m.
  function kin(root, p, mode) {
    const A = ancestors(root, mode), B = ancestors(p, mode); let m = null, best = Infinity;
    for (const [q, b] of B) { const a = A.get(q); if (a && a.g + b.g < best) { best = a.g + b.g; m = q; } }
    if (!m) return null;
    const line = (M, q) => { const o = []; for (; q; q = M.get(q).from) o.unshift(q); return o; };
    const up = line(A, m), down = line(B, m), a = up.length - 1, b = down.length - 1, s = p.sex, k = A.get(m).k || B.get(m).k;
    const sx = (m, f, x) => s === 'M' ? m : s === 'F' ? f : x, nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
    const great = (n, w) => n === 0 ? w : n === 1 ? 'great-' + w : `${nth(n)} great-${w}`;
    let l;
    if (!b) l = rel(a, s).toLowerCase();
    else if (!a) l = b === 1 ? sx('son', 'daughter', 'child') : great(b - 2, sx('grandson', 'granddaughter', 'grandchild'));
    else {
      const pa = parents(up[a - 1], mode), pb = parents(down[b - 1], mode), half = pa.length === 2 && pb.length === 2 && pa.filter(x => pb.some(y => y.p === x.p)).length === 1;
      if (a === 1 && b === 1) l = sx('brother', 'sister', 'sibling');
      else if (b === 1) l = great(a - 2, sx('uncle', 'aunt', 'aunt or uncle'));
      else if (a === 1) l = great(b - 2, sx('nephew', 'niece', 'niece or nephew'));
      else { const r = Math.abs(a - b); l = `${nth(Math.min(a, b) - 1)} cousin${r ? r === 1 ? ' once removed' : r === 2 ? ' twice removed' : ` ${r} times removed` : ''}`; }
      if (half) l = 'half ' + l;
    }
    return { m, up, down, a, b, k, l };
  }

  /* ---------- places ---------- */
  const US = 'alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming|district of columbia|washington dc|dc|puerto rico'.split('|');
  const AB = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR'.split(' ');
  const AB2 = 'ala ariz ark calif colo conn del fla ill ind kans mass mich minn miss mont nebr okla ore oreg penn penna pa tenn tex vt va wash wis wisc nj nh nc sc ct ri md ohio'.split(' ');
  const LAND = 'england|scotland|wales|ireland|northern ireland|united kingdom|uk|great britain|canada|ontario|quebec|upper canada|lower canada|canada west|canada east|nova scotia|new brunswick|newfoundland|prince edward island|manitoba|saskatchewan|alberta|british columbia|germany|deutschland|prussia|preussen|bavaria|bayern|baden|hesse|hessen|wurttemberg|saxony|hanover|holy roman empire|palatinate|pfalz|netherlands|holland|nederland|belgium|france|luxembourg|switzerland|austria|hungary|austria hungary|slovakia|czechoslovakia|czech republic|bohemia|moravia|poland|polska|galicia|russia|russian empire|ukraine|lithuania|latvia|estonia|finland|sweden|norway|denmark|iceland|italy|italia|kingdom of the two sicilies|sicily|spain|portugal|azores|greece|turkey|ottoman empire|syria|lebanon|israel|palestine|romania|bulgaria|serbia|croatia|slovenia|yugoslavia|albania|armenia|china|japan|korea|philippines|india|australia|new zealand|south africa|mexico|cuba|jamaica|barbados|haiti|dominican republic|trinidad|bermuda|bahamas|brazil|argentina|colombia|peru|chile|guyana|curacao|new france|at sea|atlantic ocean|egypt|algeria|nigeria|ghana|isle of man|channel islands|jersey channel islands'.split('|');
  const OUT = new Set([...US, ...LAND].map(norm)), OUTAB = new Set(AB), OUTAB2 = new Set(AB2);
  const CTRY = new Set(['usa', 'us', 'unitedstates', 'unitedstatesofamerica', 'america', 'britishcolonialamerica', 'britishamerica', 'colonialamerica', 'americancolonies', 'thirteencolonies', 'northamerica']);
  const NYS = new Set(['newyork', 'ny', 'newyorkstate', 'stateofnewyork', 'provinceofnewyork', 'colonyofnewyork', 'newyorkcolony', 'newyorkprovince', 'nystate', 'newnetherland', 'newnetherlands', 'nieuwnederland']);
  const ALIAS = { newyorkcity: 'New York', nyc: 'New York', nycity: 'New York', newyorkny: 'New York', manhattanisland: 'Manhattan', newamsterdam: 'Manhattan', nieuwamsterdam: 'Manhattan', beverwyck: 'Albany', beverwijck: 'Albany', fortorange: 'Albany', wiltwyck: 'Kingston', wiltwijck: 'Kingston', bronxborough: 'Bronx', thebronx: 'Bronx', boroughofbrooklyn: 'Brooklyn', cityofnewyork: 'New York' };
  const NYC5 = ['newyork', 'kings', 'queens', 'richmond', 'bronx'];

  const ADDR = /^\d|^e\.? ?d\.? ?\d|\b(enumeration|assembly|election) district\b|\bprecinct\b|\d(st|nd|rd|th)\b|\b(ward|church|chapel|cathedral|synagogue|temple|parish|hospital|infirmary|asylum|almshouse|sanatorium|cemetery|school|college|hotel|prison|courthouse)\b|\b(st|street|ave|avenue|rd|road|blvd|boulevard|ln|lane|pl|place|broadway|court|terrace)\.?$/i;

  function gazetteer(D) {
    const G = [], by = new Map(), hist = D.hist.map(h => h.split(';').map(x => [+x.slice(0, 4), x.slice(4)]));
    const cname = new Map(), cid = new Map();
    for (const v of D.cv) if (!/^nca/.test(v[0])) { cid.set(norm(v[1]), v[0]); if (!cname.has(v[0]) || v[3] > 9e7) cname.set(v[0], v[1]); }
    cid.set('brooklyn', 'kings'); cid.set('statenisland', 'richmond'); cid.set('manhattan', 'newyork');
    D.gaz.split('\n').forEach((l, i) => {
      const [n, c, x, y, k, h] = l.split('|'); if (n === 'New York' && c !== 'newyork') return; const g = { i, n, c, x: +x, y: +y, k, h: hist[+h] };
      g.all = new Set(g.h.map(q => q[1])); G.push(g);
      const key = norm(n); by.has(key) ? by.get(key).push(g) : by.set(key, [g]);
    });
    // A place that changed its name is found under the old one too, and is called by the name of the year
    const was = new Map((D.was || []).map(w => [w[0], w]));
    for (const [n, c, old] of was.values()) {
      const g = G.find(g => g.n === n && g.c === c), key = norm(old), same = by.get(key) || [];
      if (g && !same.some(q => q.k === 'c')) by.set(key, [...same, g]);
    }
    const called = (n, y) => { const w = was.get(n); return w && w[3] <= y && y < w[4] ? w[2] : n; };
    const at = (g, y) => { let r = null; for (const [s, c] of g.h) if (s <= y) r = c; return r ?? ''; };
    const look = s => {
      const t = s.replace(/\([^)]*\)/g, ' ').replace(/\b(e\.?d\.?|ward|wards|district|precinct|assembly district)\b.*$/i, ' ').replace(/^(town|village|city|township|hamlet|borough) of /i, '').trim();
      let k = norm(t); if (ALIAS[k]) k = norm(ALIAS[k]);
      return by.get(k) || by.get(norm(t.replace(/\b(town|township|village|city|hamlet|twp)\.?$/i, ''))) || [];
    };
    const county = s => {
      const ex = /\b(county|co)\b\.?/i.test(s), k = norm(s.replace(/\b(county of|county|co)\b\.?/ig, ''));
      return cid.has(k) ? { c: cid.get(k), ex, n: s } : null;
    };
    const civ = a => { const c = a.filter(g => g.k === 'c'); return c.length === 1 ? c[0] : null; };
    // choose among same-named places given the county the tree states
    function pick(a, c, y) {
      for (const f of [g => g.c === c, g => at(g, y) === c, g => g.all.has(c)]) {
        const m = a.filter(f); if (m.length === 1) return m[0]; if (m.length > 1) return civ(m) || { amb: m };
      }
      if (c === 'newyork') { const m = a.filter(g => NYC5.includes(g.c)); if (m.length === 1) return m[0]; }
      return null;
    }
    const cache = new Map(), forget = () => cache.clear();
    function resolve(str, y) { const k = str + '|' + y; if (cache.size > 2e5) cache.clear(); if (!cache.has(k)) cache.set(k, res(str, y)); return cache.get(k); }
    function res(str, y) {
      let parts = str.replace(/\b\d{5}(-\d{4})?\b/g, '').split(/[,;]/).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s));
      if (!parts.length) return { k: 'unk', why: 'No place name' };
      if (parts.length === 1) { const m = /^(.*\S)\s+(new york|n\.?\s?y\.?)(\s+(usa|u\.s\.a\.?))?$/i.exec(parts[0]); if (m && !/^(city|state|county|colony|province) of$/i.test(m[1])) parts = [m[1], 'New York']; }
      let us = false; while (parts.length && CTRY.has(norm(parts.at(-1)))) { parts.pop(); us = true; }
      if (!parts.length) return { k: 'unk', why: 'Only the country is given' };
      const last = parts.at(-1), ln = norm(last);
      const bareNY = parts.length === 1 && ln === 'newyork';
      if (bareNY) return { k: 'st', why: us ? 'Only the state is given' : 'Only "New York": the state or the city, it does not say' };
      let ny = NYS.has(ln);
      if (!ny && !/\b(county|co)\b/i.test(last) && (OUT.has(ln) || OUTAB.has(last) || (parts.length > 1 && (OUTAB.has(ln.toUpperCase()) || OUTAB2.has(ln))))) return { k: 'out' };
      const rem = ny ? parts.slice(0, -1) : parts.slice();
      if (!rem.length) return { k: 'st', why: 'Only the state is given' };
      if (!ny && ['newyorkcity', 'nyc'].includes(ln)) ny = true;
      const co = rem.length > 1 || /\b(county|co)\b/i.test(rem[0]) ? county(rem.at(-1)) : null;
      const note = ny ? '' : 'No state given; matched to New York on town and county together';
      if (co) {
        const towns = rem.slice(0, -1);
        for (const t of towns) {
          const a = look(t); if (!a.length) continue;
          const g = pick(a, co.c, y); if (g?.amb) return { k: 'amb', cand: g.amb, why: `More than one ${t} fits` };
          if (g) return { k: 'pt', g, note };
        }
        // "Dryden, Ithaca, New York": the right-hand name was a town after all
        if (!ny) return { k: 'unk', why: 'No state or country given', cand: towns.flatMap(look).slice(0, 6) };
        // "123 Main St, Albany, New York": an address or building sits in the city, not the county, of that name
        if (!co.ex && towns.length && towns.every(t => ADDR.test(t)) && look(rem.at(-1)).length) return res(rem.at(-1) + ', New York', y);
        return { k: 'co', c: co.c, note: towns.length ? `"${towns[0]}" was not found in that county, so only the county is marked` : '' };
      }
      if (!ny) return { k: 'unk', why: rem.length > 1 ? 'Not a place this page recognises as New York' : 'No state or country given', cand: rem.length === 1 ? look(rem[0]).slice(0, 6) : [] };
      for (let i = rem.length - 1; i >= 0; i--) {
        const a = look(rem[i]); const same = county(rem[i]);
        if (!a.length) { if (same) return { k: 'co', c: same.c, note: '' }; continue; }
        let g = a.length === 1 ? a[0] : civ(a), note = 'County not given';
        if (g && a.length > 1) note = `County not given; took the city, village or town, though ${a.length - 1} smaller ${a.length > 2 ? 'places share' : 'place shares'} the name`;
        if (same && a.filter(q => q.k === 'c').length > 1) return { k: 'amb', cand: a.filter(q => q.k === 'c').slice(0, 6), co: same.c, why: `New York has more than one ${rem[i]}, and a county of that name` };
        if (same && !a.some(q => q.c === same.c)) return { k: 'amb', cand: a.slice(0, 6), co: same.c, why: `"${rem[i]}" is both a town and a county` };
        if (same) { g = a.find(q => q.c === same.c); note = 'Taken as the town, not the county of the same name'; }
        if (norm(rem[i]) in ALIAS || NYC5.includes(g?.c)) note = '';
        if (!g) return { k: 'amb', cand: a.slice(0, 8), why: `New York has more than one ${rem[i]}, and no county is given` };
        for (let j = 0; j < i; j++) { const f = look(rem[j]).filter(q => q.c === g.c); if (f.length === 1) return { k: 'pt', g: f[0], note: '' }; }
        return { k: 'pt', g, note };
      }
      return { k: 'unk', why: 'In New York, but the name is not in the place list', ny: 1 };
    }
    return { G, at, called, cname, cid, resolve, forget };
  }

  /* ---------- one year ---------- */
  const inYear = (e, Y) => (e.d.ex && e.d.a === Y) || (e.d.per && e.d.a <= Y && Y <= e.d.b);
  function where(p, Y, rs) {
    const b = p.b ? (p.b.bef ? Math.min(p.b.a, p.ev[0]?.d.a ?? 9999) : p.b.b) : p.ev[0]?.d.a; // "before 1850" with a record of 1840: known from 1840
    if (b === undefined) return { s: 'nodate' };
    if (Y < (p.b && !p.b.bef ? p.b.a : b)) return { s: 'no' };
    const lastEv = p.ev.length ? Math.max(...p.ev.map(e => e.d.aft ? e.d.a : e.d.b)) : b;
    let guess = false;
    if (p.d && !p.d.aft) { if (Y > p.d.b) return { s: 'no' }; }
    else if (Y > Math.max(lastEv, p.d ? p.d.a : 0)) { if (!p.b || Y > p.b.a + 90) return { s: 'no' }; guess = true; }
    const pl = p.ev.filter(e => e.pl), out = [], seen = new Set();
    for (const e of pl.filter(e => inYear(e, Y))) if (!seen.has(e.pl)) { seen.add(e.pl); out.push({ e, r: rs(e.pl, Y), rec: true }); }
    if (out.length) {
      const pt = out.filter(o => o.r.k === 'pt');
      const keep = pt.length ? out.filter(o => o.r.k === 'pt' || o.r.k === 'out').filter((o, i, a) => a.findIndex(q => q.r.g && q.r.g === o.r.g || q === o) === i) : out.slice(-1);
      return { s: 'yes', guess, at: keep };
    }
    // A stay counts from its last year. "After 1850" starts the year after; "from 1850" starts that year.
    const end = e => e.d.per ? e.d.b : e.d.a, when = e => e.d.per ? e.d.b : e.d.o;
    const before = pl.filter(e => /^\s*aft/i.test(e.d.raw) ? e.d.a < Y : end(e) <= Y).sort((a, b) => when(a) - when(b) || (a.kid || 0) - (b.kid || 0));
    if (!before.length) return { s: 'yes', guess, at: [], next: pl[0] };
    const top = before.at(-1), y0 = end(top), tie = before.filter(e => end(e) === y0).reverse(); // latest first
    // Within one year a known New York town wins, unless a later month puts the person outside New York
    const e = tie.find(e => !e.kid && (k => k === 'pt' || (k === 'out' && e.d.o > e.d.a))(rs(e.pl, y0).k)) || tie.find(e => rs(e.pl, y0).k === 'pt') || top;
    const nx = pl.find(q => q.d.a > Y);
    return { s: 'yes', guess, at: [{ e, r: rs(e.pl, e.d.a), rec: false, gap: Y - end(e), same: nx && nx.pl === e.pl ? nx : null }] };
  }
  return { NOW, norm, decode, date, parse, parents, ancestors, rel, kin, gazetteer, where };
})();
if (typeof module !== 'undefined') module.exports = core;
