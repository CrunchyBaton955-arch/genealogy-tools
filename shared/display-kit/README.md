# Display kit
Two standard controls for every tool in the genealogy section: reading settings (typeface, size, bold, colors) and map layer switches.

Use: paste `display.js` into the page ahead of its own script (the build does this at `/*KIT*/`), then
- `displayKit.reading(box, { own, onChange })` fills `box` with the settings and applies saved ones. It returns `scale()`, the text scale to use for map labels.
- `displayKit.layers(box, defs, { own, onChange })` fills `box` with switches. `defs` is `[id, label, on by default, swatch HTML]`. It returns `isOn(id)`.

The page supplies the CSS: it sizes text in rem, and answers `data-dfont`, `data-dtheme` and `data-dbold` on `<html>`. Copy that block from `tools/ny-ancestor-year-map/src/page.html` ("reading settings"), and embed the fonts as `build.js` does.

Stored in the browser: only choices that differ from the defaults. Typeface, size and colors use the key `reader-settings`, so a host site whose pages use the same key and values shares one choice with the tool. Never store anything from a visitor's file.
