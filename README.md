# Landrone Warehouse Planner

Interactive 3D layout planner and walk/drive simulation for the Landrone warehouse and drone repair shop (ground floor, 21′ 6″ × 60′).

## Use it

Download `Landrone-Warehouse-Planner.html` and double-click it. It opens in Chrome or Safari, with no install and no internet needed. Click **Help** in the top bar for the controls.

## Change it

The app is built from `src/` into that single HTML file.

```bash
npm install
```

```bash
node build.mjs
```

- `src/model.js` — measurements, catalogue, layout presets, fit and clearance checks (no rendering)
- `src/main.js` — 3D view, editor, walk/drive simulation, panels
- `src/index.html` — page shell and styles
- `build.mjs` — bundles everything into `Landrone-Warehouse-Planner.html`

`Landrone-Warehouse-Planner.html` is generated, but it is committed on purpose so the app can be used straight from the repository. Rebuild it after editing `src/`.

## Planning aid only

Amber items in the app are estimates. Nothing here certifies a layout as safe: rack ratings and anchoring, forklift stacking aisle and capacity at height, real crate sizes, sprinklers, electrical clearances and egress must be verified by qualified people before buying or installing anything. See the Notes tab in the app.
