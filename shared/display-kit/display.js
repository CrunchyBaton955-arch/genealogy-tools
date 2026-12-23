/* Display kit: reading settings (typeface, size, bold, colors) and map layer switches, for any single-file tool.
   Choices are kept in this browser only. Font, size and colors use the same key and values as the reader settings
   on scottdegaro.com ('reader-settings'), so on that site a choice made on one page follows to the next.
   Nothing but these choices is ever stored. See kit/README.md. */
const displayKit = (() => {
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const put = (k, v) => { try { Object.keys(v).length ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* storage blocked: the choice lasts until the page closes */ } };
  const el = (t, p, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
  const GROUPS = {
    font: ['Typeface', [['', 'Page default'], ['atkinson', 'Atkinson Hyperlegible'], ['lexend', 'Lexend'], ['opendyslexic', 'OpenDyslexic'], ['serif', 'Serif'], ['system', 'My device\'s font']]],
    size: ['Text size', [['s', 'Small'], ['', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']]],
    theme: ['Colors', [['', 'Match my device'], ['paper', 'Light'], ['blueprint', 'Blueprint (dark)'], ['contrast', 'High contrast'], ['sepia', 'Sepia']]],
  };
  const SCALE = { s: .9375, l: 1.125, xl: 1.25 };
  /* box: element to fill. own: storage key for this tool's extras. onChange: called after each change, and once the font is ready. */
  function reading(box, { own, onChange }) {
    const S = get('reader-settings'), X = get(own), R = document.documentElement;
    const cur = k => GROUPS[k][1].some(o => o[0] === S[k]) ? S[k] : '';
    const apply = () => {
      for (const k in GROUPS) cur(k) ? R.dataset['d' + k] = cur(k) : delete R.dataset['d' + k];
      X.bold ? R.dataset.dbold = 1 : delete R.dataset.dbold;
      R.style.fontSize = SCALE[cur('size')] ? SCALE[cur('size')] * 100 + '%' : '';
    };
    const tell = async () => { onChange(); try { await document.fonts.ready; await new Promise(requestAnimationFrame); await document.fonts.ready; } catch { /* no font loading API */ } onChange(); };
    const inputs = [];
    for (const k in GROUPS) {
      const f = el('fieldset', {}, el('legend', { textContent: GROUPS[k][0] }));
      for (const [v, t] of GROUPS[k][1]) {
        const i = el('input', { type: 'radio', name: 'kit-' + k, value: v });
        i.onchange = () => { v ? S[k] = v : delete S[k]; put('reader-settings', S); apply(); tell(); };
        inputs.push(() => { i.checked = cur(k) === v; }); f.append(el('label', {}, i, t));
      }
      if (k === 'size') { const i = el('input', { type: 'checkbox' }); i.onchange = () => { i.checked ? X.bold = 1 : delete X.bold; put(own, X); apply(); tell(); }; inputs.push(() => { i.checked = !!X.bold; }); f.append(el('label', {}, i, 'Bolder text')); }
      box.append(f);
    }
    const r = el('button', { type: 'button', textContent: 'Back to defaults' });
    r.onclick = () => { for (const k in GROUPS) delete S[k]; delete X.bold; put('reader-settings', S); put(own, X); apply(); inputs.forEach(f => f()); tell(); };
    box.append(r); apply(); inputs.forEach(f => f());
    return { scale: () => SCALE[cur('size')] || 1, ready: tell };
  }
  /* defs: [id, label, on by default, swatch HTML]. Returns on(id). Only differences from the defaults are stored. */
  function layers(box, defs, { own, onChange }) {
    const key = own + '-layers', L = get(key), on = id => id in L ? !!L[id] : !!defs.find(d => d[0] === id)[2], sync = [];
    const set = (id, v) => { v === !!defs.find(d => d[0] === id)[2] ? delete L[id] : L[id] = v ? 1 : 0; };
    const done = () => { put(key, L); sync.forEach(f => f()); onChange(); };
    for (const [id, t, , sw] of defs) {
      const i = el('input', { type: 'checkbox' }); i.dataset.layer = id; i.onchange = () => { set(id, i.checked); done(); };
      sync.push(() => { i.checked = on(id); }); const s = el('span', { className: 'sw', ariaHidden: 'true' }); s.innerHTML = sw || ''; box.append(el('label', {}, i, s, t));
    }
    const all = el('button', { type: 'button', textContent: 'All off' }), def = el('button', { type: 'button', textContent: 'Defaults' });
    all.onclick = () => { defs.forEach(d => set(d[0], false)); done(); }; def.onclick = () => { defs.forEach(d => delete L[d[0]]); done(); };
    box.append(el('div', { className: 'row' }, all, def)); sync.forEach(f => f());
    return on;
  }
  return { reading, layers };
})();
