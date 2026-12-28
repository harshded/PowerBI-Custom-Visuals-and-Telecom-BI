# Toggle Button Slicer (Power BI Custom Visual)

A dynamic **2-Way / 3-Way Toggle Slicer** built with TypeScript, D3.js v7, `powerbi-models`, and Power BI Visuals API `5.3.0`.

## Key Features
- **2-Way & 3-Way Modes:** Switch between `ON` / `OFF` or `ON` / `ALL DATA` / `OFF` states with a single click.
- **Explicit Filter Value Mapping:** Configure exact data values per toggle state and optional status labels.
- **Theme Customization:** Full control over state colors, toggle shapes (`Pill`, `Rounded`, `Rectangle`), dimensions, slider size, and typography.
- **Cross-Page Filter Context:** Syncs filter context across report pages via Power BI's Sync Slicers pane *(note: UI toggle visual state sync across pages is documented as a planned enhancement)*.

## Local Build & Package
```bash
npm install
npx pbiviz lint
npx pbiviz package
```
The compiled `.pbiviz` package is written to `dist/` (ignored in Git).
