// Opens the built page in Chromium and checks the promises it makes. Run: npm run build && npm run test:browser
// Needs Playwright (npm i --no-save playwright). The trees loaded here are generated below; no real tree is ever read.
// Add --shots to save screenshots to work/.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const page0 = 'file://' + path.join(__dirname, '../dist/index.html');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yearmap-'));
const file = (name, text) => { const f = path.join(tmp, name); fs.writeFileSync(f, text); return f; };

// A big invented tree whose names and places try to inject HTML
const N = 40000, gen = i => Math.floor(Math.log2(i)) * 28, big = ['0 HEAD', '1 CHAR UTF-8'];
for (let i = 1; i <= N; i++) big.push(`0 @I${i}@ INDI`, `1 NAME <img src=x onerror=window.pwn=1> P${i} /X/`, '1 BIRT', `2 DATE ${1910 - gen(i)}`, '2 PLAC <b>Troy</b>, Rensselaer, New York', '1 DEAT', `2 DATE ${1980 - gen(i)}`, ...(2 * i <= N ? [`1 FAMC @F${i}@`] : []));
for (let i = 1; 2 * i + 1 <= N; i++) big.push(`0 @F${i}@ FAM`, `1 HUSB @I${2 * i}@`, `1 WIFE @I${2 * i + 1}@`, `1 CHIL @I${i}@`);

(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), p = await ctx.newPage(), net = [], errors = [];
    p.on('request', r => /^(file|data):/.test(r.url()) || net.push(r.url()));
    p.on('pageerror', e => errors.push(e.message));
    const msg = () => p.textContent('#msg'), year = async y => { await p.fill('#year', String(y)); await p.press('#year', 'Enter'); };

    await p.goto(page0);
    assert.match(await p.textContent('#ss'), /ancestors? in New York, from an invented example tree/);
    if (process.argv.includes('--shots')) {
      fs.mkdirSync(path.join(__dirname, '../work'), { recursive: true });
      await p.screenshot({ path: path.join(__dirname, '../work/wide.png') });
    }
    // Leaving the page forgets the tree, so every outside link must open its own tab
    assert.deepEqual(await p.$$eval('a[href^=http]', a => a.filter(e => e.target !== '_blank' || !e.rel.includes('noopener')).map(e => e.href)), []);
    await year(1905); assert.equal(await p.textContent('#sy'), '1905');
    await p.click('.pin'); assert.ok(await p.isVisible('#cap'));

    // Choosing a county, by list or on the map, gives that county as it was in the year shown
    const box = () => p.textContent('#cap'), pick = id => p.selectOption('#pickc', id);
    await year(1840); await pick('fulton'); assert.match(await box(), /Fulton County in 1840.*18 April 1838, from Montgomery.*Johnstown.*18,049 in the 1840 census/s);
    await year(1835); assert.match(await box(), /Did not exist yet in 1835/);
    await year(1780); await pick('montgomery'); assert.match(await box(), /Tryon County in 1780.*Johnstown.*no federal census before 1790.*Tryon County, NYGenWeb/s);
    await year(1840); assert.match(await box(), /created 12 March 1772.*as Tryon County.*Fonda.*35,818 in the 1840 census/is);
    for (const y of [1683, 1700, 1776, 1800, 1899, 2026]) { await year(y); for (const id of await p.$$eval('#pickc option', a => a.map(e => e.value).filter(Boolean))) { await pick(id); const t = await box(); assert.ok(!/undefined|NaN|null/.test(t), id + y + t); } }
    assert.deepEqual(await p.$$eval('#cap a[href^=http]', a => a.filter(e => e.target !== '_blank' || !e.rel.includes('noopener')).length), 0);
    await year(1838); await p.click('#cap > button'); assert.ok(!(await p.isVisible('#cap')));
    const spot = await p.evaluate(() => { for (let x = 300; x < 900; x += 15) for (let y = 150; y < 700; y += 15) { const e = document.elementFromPoint(x, y); if (e?.dataset?.c) return [x, y, e.dataset.c]; } });
    await p.mouse.click(spot[0], spot[1]); assert.match(await box(), / County in 1838/); assert.equal(await p.inputValue('#pickc'), spot[2]);
    await p.mouse.move(spot[0], spot[1]); await p.click('#cap > button'); await p.mouse.move(spot[0], spot[1]); await p.mouse.down(); await p.mouse.move(spot[0] + 60, spot[1] + 20, { steps: 4 }); await p.mouse.up();
    assert.ok(!(await p.isVisible('#cap')), 'a drag opened a county'); await p.click('[data-m=home]');

    // Every map layer switch changes the map and switches back; only the choices are stored
    const drawn = () => p.evaluate(() => [...document.querySelectorAll('#base path, #base image, #labels text, #pins text.pl, #towns path')].filter(e => e.getClientRects().length).map(e => `${e.getAttribute('fill')}${e.getAttribute('stroke')}${e.getAttribute('class')}`).join());
    await year(1838); await p.click('#laybox summary');
    for (let i = 0; i < 2; i++) await p.click('[data-m=in]'); // unbuilt reservoirs show only when zoomed in
    for (const id of await p.$$eval('[data-layer]', a => a.map(e => e.dataset.layer))) {
      const before = await drawn(); await p.click(`[data-layer=${id}]`);
      if (!/^(canals|seats|c\d)$/.test(id)) assert.notEqual(await drawn(), before, id + ' switch does nothing');
      await p.click(`[data-layer=${id}]`); assert.equal(await drawn(), before, id + ' does not switch back');
    }
    // The wheel zooms the map from the full view, and back out lets the page scroll again
    { await p.click('[data-m=home]'); const scale = () => p.$eval('#base', e => +e.getAttribute('transform').match(/scale\((.*)\)/)[1]), z0 = await scale(), m = await p.$eval('#svg', e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 3, r.top + r.height / 2]; });
      await p.waitForTimeout(300); await p.mouse.move(...m); await p.mouse.wheel(0, -200); await p.waitForTimeout(100); assert.ok(await scale() > z0 * 1.3, 'the wheel does not zoom the map');
      for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 200); await p.waitForTimeout(60); } assert.ok(Math.abs(await scale() / z0 - 1) < .001, 'the wheel does not stop at the whole state');
      const y = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 200); await p.waitForTimeout(200); assert.ok(await p.evaluate(() => scrollY) > y, 'the map traps the page scroll'); await p.evaluate(() => scrollTo(0, 0)); }
    // City names follow the census of the year on the map
    await p.click('[data-m=home]'); const names = () => p.$$eval('#towns text', a => a.map(e => e.textContent));
    await year(1900); let n = await names(); for (const c of ['Rochester', 'Syracuse', 'Utica', 'Albany']) assert.ok(n.includes(c), c + ' is missing in 1900');
    for (const id of ['seats', 'c3', 'c2', 'c1']) { const before = (await names()).join(); await p.click(`[data-layer=${id}]`); assert.notEqual((await names()).join(), before, id + ' switch does nothing'); await p.click(`[data-layer=${id}]`); }
    // Where names collide the bigger place wins; hill shading starts off and every size of place starts on
    await year(2000); const top = await names(); for (const c of ['New York', 'Buffalo']) assert.ok(top.includes(c), c + ' lost its place to a smaller neighbor in 2000'); await year(1900);
    assert.deepEqual(await p.$$eval('[data-layer]', a => a.filter(e => !e.checked).map(e => e.dataset.layer)), ['roads', 'relief']);
    assert.match(await p.$eval('[data-layer=c3]', e => e.parentNode.textContent), /12 in 1900/);
    assert.ok(n.includes('Johnstown'), 'a county seat lost its place in 1900'); await year(1780); n = await names(); assert.match(await p.$eval('[data-layer=c3]', e => e.parentNode.textContent), /none in 1780/); assert.ok(n.includes('Johnstown'), 'the Montgomery County seat is missing in 1780'); assert.ok(!n.includes('Schenectady'), 'a city is sized before the first census');
    // Before 1870 village sizes come from the gazetteer, and the list in words has every place whatever the map has room for
    await year(1860); const words = await p.textContent('#plb'); for (const w of ['Johnstown', 'Kingston', 'Ithaca', 'Johnstown (Fulton)', 'Sing Sing']) assert.ok(words.includes(w), w + ' is missing from the 1860 list');
    const kinds = await p.$$eval('#layers .m', a => a.map(e => e.getAttribute('d'))); assert.equal(new Set(kinds).size, 6, 'two kinds of place share a shape');
    await year(1838);
    await p.click('[data-layer=lakes]'); await p.click('#laybox summary');

    // Railroads start in the year the first one opened, and the page says which map a later year stands on
    { const rail = () => p.$$eval('#rail path', a => a.length), says = () => p.textContent('#facts'); await year(1830); assert.equal(await rail(), 0); assert.match(await says(), /opened in 1831/);
      await year(1831); assert.ok(await rail() > 0); await year(1875); assert.match(await says(), /Railroads are as of 1872.*appear from 1877/); await year(1877); assert.ok(!/Railroads are/.test(await says())); await year(1912); assert.equal(await rail(), 0); await year(1838); }
    // Seats go by the name of the year, and none is lost for being written another way in the place list
    for (const [y, has, not] of [[1800, 'near Mineola (Queens)', 'Mineola (Nassau)'], [1860, 'Watkins (Schuyler)', 'Watkins Glen'], [1860, 'Richmondtown (Richmond)', 'Richmond (Richmond)'], [1920, 'Hudson Falls (Washington)', 'Sandy Hill'], [2020, 'Watkins Glen (Schuyler)', 'Watkins (']]) {
      await year(y); const t = (await p.textContent('#plb')).split('County seats')[1] || ''; assert.ok(t.includes(has) && !t.includes(not), `${has} in ${y}`); }
    // A change of text size on another tab must not lose track of the buttons over the map
    { await year(2000); await p.click('#tab-time'); await p.click('#readbox summary'); await p.check('input[name=kit-size][value=xl]'); await p.click('#tab-map');
      assert.deepEqual(await p.evaluate(() => { const at = e => e.getBoundingClientRect(), B = [...document.querySelectorAll('.pad, #sy, #laybox summary')].map(at); return [...document.querySelectorAll('#towns text')].filter(e => { const r = at(e); return B.some(q => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top); }).map(e => e.textContent); }), [], 'names under the buttons');
      await p.click('#readbox summary'); await p.click('#readbox >> text=Back to defaults'); await p.click('#readbox summary'); await year(1838); }

    // Timeline: a year opens the map; a relationship opens that branch in the tree, oldest at the top
    await p.click('#tab-time'); assert.match(await p.textContent('#tsum'), /years with a New York record, 1762 to 2009/);
    assert.match(await p.textContent('#y1776'), /Reuben Lord.*Born: Cherry Valley, Tryon County \(Otsego County today\)/);
    await p.click('#y1862 [data-y]'); assert.ok(await p.isVisible('#map')); assert.equal(await p.textContent('#sy'), '1862');
    await p.click('#tab-time'); await p.click('#y1776 [data-tree]');
    assert.match(await p.textContent('#trel'), /Reuben Lord is the 3rd great-grandfather of Eleanor Whitlock/);
    const tops = await p.$$eval('.tc', a => Object.fromEntries(a.map(e => [e.title, parseFloat(e.style.top)])));
    assert.ok(tops['Reuben Lord'] < tops['Phebe Lord'] && tops['Phebe Lord'] < tops['Eleanor Whitlock']); assert.ok(!('Frank Teller' in tops));
    // Tree by mouse: dragging moves it and picks nobody, the wheel zooms where the pointer is, a plain click still picks
    { const at = () => p.$eval('.tc[title="Phebe Lord"]', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }), said = await p.textContent('#trel');
      await p.$eval('#tree', e => e.scrollIntoView({ block: 'center' })); await p.click('[data-t=home]'); const a = await at();
      await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(a[0] + 80, a[1] + 40, { steps: 5 }); await p.mouse.up(); const b = await at();
      assert.ok(Math.abs(b[0] - a[0] - 80) < 2 && Math.abs(b[1] - a[1] - 40) < 2, 'the tree does not follow the mouse'); assert.equal(await p.textContent('#trel'), said, 'a drag picked someone');
      await p.waitForTimeout(300); await p.mouse.wheel(0, -100); await p.waitForFunction(w => document.querySelector('.tc[title="Phebe Lord"]').getBoundingClientRect().width > w + 1, b[2], { timeout: 5000 }); const c = await at();
      assert.ok(Math.abs(c[0] - b[0]) < 3 && Math.abs(c[1] - b[1]) < 3, 'the wheel does not zoom where the pointer is');
      await p.mouse.click(c[0], c[1]); assert.match(await p.textContent('#trel'), /Phebe Lord is the/); await p.click('#b-all'); await p.click('#tab-time'); await p.click('#y1776 [data-tree]'); }
    await p.click('#b-map'); assert.match(await p.textContent('#set option:checked'), /Branch of Reuben Lord/); assert.ok(!(await p.textContent('#who')).includes('Teller'));
    await p.selectOption('#set', 'anc');

    // All years: everyone's places at once, one side of the family, and one person's moves in order
    { await year(1838); const who = () => p.textContent('#who'), ss = () => p.textContent('#ss');
      await p.click('#tab-all'); assert.equal(await p.textContent('#sy'), 'All years'); assert.match(await ss(), /^\d+ people in \d+ places, 1762 to 2009, from an invented/); assert.ok(!(await p.isVisible('#year')));
      const all = await who(); assert.ok(/Teller/.test(all) && /Whitlock/.test(all)); assert.match(all, /Kingston, Ulster County/);
      await p.selectOption('#set', 'pat'); let t = await who(); assert.ok(/Whitlock/.test(t) && !/Teller/.test(t), "father's side"); await p.selectOption('#set', 'mat'); t = await who(); assert.ok(/Teller/.test(t) && !/Whitlock/.test(t), "mother's side"); await p.selectOption('#set', 'anc');
      await p.fill('#solo', 'Silas Whitlock'); await p.press('#solo', 'Enter'); assert.match(await ss(), /^Silas Whitlock: 2 places, 1838 to 1911/); t = await who();
      assert.match(t, /1\. *Cazenovia, Madison County.*Born.*2\. *Lockport, Niagara County.*1862.*Died/s); assert.equal(await p.$$eval('#path .mv', a => a.length), 1); assert.equal(await p.$$eval('#path .gap', a => a.length), 0);
      assert.deepEqual(await p.$$eval('#pins .pin text', a => a.map(e => e.textContent).sort()), ['1', '2']); await p.click('.pin'); assert.match(await box(), /Silas Whitlock \(\d{4}/);
      await p.fill('#solo', 'Conrad Kessler'); await p.press('#solo', 'Enter'); assert.match(await who(), /Not on this map.*1840.*Baden.*New York/s);
      assert.equal(await p.$$eval('#rail path', a => a.length), 0, 'the all-years map is not drawn as of today');
      await p.click('#who [data-y]'); assert.ok(await p.isVisible('#year')); assert.match(await p.textContent('#sy'), /^18\d\d$/); await p.click('#tab-all'); await p.click('#who [data-solo=none]'); assert.equal(await p.$$eval('#path path', a => a.length), 0);
      await p.click('#tab-tree'); await p.click('#b-path'); assert.match(await ss(), /^Reuben Lord: 1 place/); await p.click('#who [data-solo=none]');
      // Kinds of record, for all time or up through a year
      { const kind = (c, on) => p.setChecked(`[data-kind=${c}]`, on), only = async s => { for (const c of 'bmhdgo') await kind(c, s.includes(c)); }, letters = () => p.$$eval('#pins .kt text', a => [...new Set(a.map(e => e.textContent))].sort().join(''));
        await p.selectOption('#set', 'all'); assert.equal(await letters(), '+BDGHM'); assert.match(await who(), /Abram Teller *G *1899/);
        await only('g'); assert.match(await ss(), /^2 people in 2 places, 1889 to 1899\. Only burials/); assert.equal(await letters(), ''); assert.equal(await p.$$eval('#pins .pin.r', a => a.length), 0, 'a burial is not a record from life');
        await only(''); assert.match(await ss(), /No kind of record is ticked/); await only('bmhdgo'); assert.ok(!(await p.isVisible('#year')) && !(await p.isVisible('#slide')));
        await p.selectOption('#span', 'y'); await year(1850); assert.equal(await p.textContent('#sy'), 'Through 1850'); assert.match(await ss(), /, 1762 to 1850/); assert.ok(!/1851|1866/.test(await who())); assert.equal(await p.textContent('#fh'), 'New York in 1850'); assert.ok(await p.$$eval('#rail path', a => a.length) > 0);
        await year(1851); assert.match(await who(), /Reuben Lord *B *1776 *D *1851/); await p.click('#tab-map'); assert.equal(await p.inputValue('#year'), await p.textContent('#sy')); assert.notEqual(await p.inputValue('#year'), '1851', 'the Map tab keeps its own year'); await p.click('#tab-time'); assert.ok(!(await p.isVisible('#year')));
        await p.click('#tab-all'); assert.equal(await p.textContent('#sy'), 'Through 1851'); await p.selectOption('#span', ''); assert.equal(await p.textContent('#sy'), 'All years'); await p.selectOption('#set', 'anc'); }
      // Safari sends no change event on Enter: the key alone must work, once, and leave the box in focus
      for (const [id, tab, name] of [['root', 'map', 'Silas Whitlock'], ['focus', 'tree', 'Silas Whitlock'], ['solo', 'all', 'Silas Whitlock']]) {
        await p.click(`#tab-${tab}`); const was = await p.inputValue(`#${id}`);
        const enter = n => p.$eval(`#${id}`, (b, n) => { b.focus(); b.value = n; b.dispatchEvent(new Event('input')); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return [b.value, document.activeElement === b]; }, n);
        await p.fill(`#${id}`, 'Sil'); await p.$eval(`#${id}`, b => { b.setSelectionRange(3, 3); b.dispatchEvent(new Event('focus')); }); assert.equal(await p.$eval(`#${id}`, b => b.selectionStart), 3, 'getting the focus back selects a half-typed name');
        const [now, kept] = await enter(name); assert.match(now, /^Silas Whitlock \(/, id); assert.ok(kept); await enter(was); assert.equal(await p.inputValue(`#${id}`), was);
      }
      await p.click('#tab-all'); if (await p.$('#who [data-solo=none]')) await p.click('#who [data-solo=none]'); await p.click('#tab-map'); await year(1838); }

    await p.click('#readbox summary'); await p.check('input[name=kit-font][value=lexend]'); await p.check('input[name=kit-size][value=l]');
    await p.reload();
    assert.equal(await p.evaluate(() => document.documentElement.dataset.dfont + document.documentElement.style.fontSize), 'lexend112.5%');
    const stored = () => p.evaluate(() => JSON.stringify({ ...localStorage })), choices = await stored();
    assert.deepEqual(JSON.parse(choices), { 'reader-settings': '{"font":"lexend","size":"l"}', 'ny-year-map-layers': '{"lakes":0}' });

    // Loading works with the network off, hostile text stays text, and nothing is stored
    await ctx.setOffline(true);
    await p.setInputFiles('#file', file('big.ged', big.join('\n')));
    await p.waitForFunction(() => /40,000 people read/.test(document.getElementById('msg').textContent));
    for (const t of ['time', 'tree', 'map']) { const s = Date.now(); await p.click('#tab-' + t); assert.ok(Date.now() - s < 5000, t + ' is slow'); }
    await p.selectOption('#set', 'all'); await p.click('#tab-time'); await p.click('#tab-map');
    assert.equal(await p.evaluate(() => window.pwn), undefined);
    assert.equal(await p.evaluate(() => document.cookie), ''); assert.equal(await stored(), choices);
    await p.setInputFiles('#file', file('x.ged', 'hello'));
    await p.waitForFunction(() => /does not look like a GEDCOM/.test(document.getElementById('msg').textContent));
    await p.click('#tab-map'); await p.click('[data-m=in]'); await p.click('#forget'); assert.match(await msg(), /has been forgotten/); { const v = () => p.getAttribute('#base', 'transform'), f = await v(); await p.click('[data-m=home]'); assert.equal(f, await v(), 'the map stays zoomed in'); }

    // A person who may be living is named nowhere until the visitor asks; both parents show whatever their sex; forgetting leaves nothing
    const indi = (i, n, fam, ...ev) => [`0 @K${i}@ INDI`, `1 NAME ${n} /Quagga/`, ...(fam ? [`1 FAMC @${fam}@`] : []), ...ev.flatMap(([t, d, pl]) => [`1 ${t}`, `2 DATE ${d}`, ...(pl ? [`2 PLAC ${pl}`] : [])])];
    await p.setInputFiles('#file', file('small.ged', ['0 HEAD', ...indi(1, 'Hidden', 'F1', ['BIRT', 1990, 'Ithaca, Tompkins, New York']), ...indi(2, 'Ma', 'F2', ['BIRT', 'BEF 1850', 'Quaggaville, New York'], ['DEAT', 1890]), ...indi(3, 'Sam', 0, ['BIRT', 1820], ['DEAT', 1890]), ...indi(4, 'Sid', 0, ['BIRT', 1820], ['DEAT', 1890]), ...indi(5, 'Pa'), ...indi(6, 'Mum'),
      '0 @F1@ FAM', '1 HUSB @K5@', '1 WIFE @K6@', '1 CHIL @K1@', '0 @F2@ FAM', '1 HUSB @K3@', '1 WIFE @K4@', '1 CHIL @K2@', '0 TRLR'].join('\n')));
    await p.waitForFunction(() => /^6 people read/.test(document.getElementById('msg').textContent));
    const seen = re => p.evaluate(s => { const re = RegExp(s); return re.test(document.body.innerHTML) || [...document.querySelectorAll('input')].some(e => re.test(e.value)); }, re);
    assert.equal(await seen('Hidden Quagga'), false); await p.check('#living'); assert.match(await p.inputValue('#root'), /^Hidden Quagga/); await p.uncheck('#living'); assert.equal(await p.inputValue('#root'), 'Living person · K1');
    const who = async (id, n) => { await p.fill(id, n); await p.press(id, 'Enter'); };
    await who('#root', 'Ma Quagga'); await p.click('#tab-time'); await p.click('#tab-tree'); await who('#focus', 'Sam Quagga');
    assert.match(await p.textContent('#ti'), /Sid Quagga/); assert.match(await p.textContent('#ti'), /before 1850 to 1890/);
    await p.click('#tab-map'); await p.click('#forget'); assert.equal(await seen('Quagga'), false);

    // The page's own policy refuses connections even when the network is on
    await ctx.setOffline(false);
    assert.equal(await p.evaluate(() => fetch('https://example.com').then(() => 'allowed', () => 'refused')), 'refused');
    assert.deepEqual(net, []); assert.deepEqual(errors, []);

    // A script a web host adds to the page does not run, and the page still works
    const added = await browser.newPage(), html = fs.readFileSync(page0.slice(7), 'utf8');
    await added.goto('file://' + file('added.html', html.replace('</body>', '<script>window.pwn=1;document.body.appendChild(document.createElement("iframe"))</script><img src="x:" onerror="window.pwn=2"></body>')));
    assert.match(await added.textContent('#ss'), /ancestors? in New York/); await added.waitForTimeout(300);
    assert.deepEqual(await added.evaluate(() => [window.pwn, document.querySelectorAll('iframe').length]), [undefined, 0]);

    // No sideways scrolling on a phone
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 } }); await phone.goto(page0);
    for (const t of ['time', 'tree', 'map']) { await phone.click('#tab-' + t); assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + ' scrolls sideways'); }
    if (process.argv.includes('--shots')) await phone.screenshot({ path: path.join(__dirname, '../work/phone.png') });
    console.log('ok: example tree, 40,000 people offline, hostile names, policy, added scripts, phone width');
  } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
