# Custom Visuals Architecture & QA Summary

All three visuals in `visuals/` are built with **TypeScript 5.5**, **D3.js v7**, **`powerbi-visuals-api`**, and **`powerbi-visuals-utils-formattingmodel`** using the official Power BI Custom Visuals SDK (`pbiviz`).

## Visual Comparison Matrix

| Visual | Folder | API Version | `src/visual.ts` Size | Core Technical Focus | Status |
|---|---|---:|---:|---|---|
| **Toggle Button Slicer** | `visuals/toggle-button-slicer/` | `5.3.0` | ~51 KB | 2-Way / 3-Way filter toggle (`ON`, `ALL DATA`, `OFF`), `powerbi-models` filter API, themeable shapes/labels, Sync Slicers filter context | Demoed on Superstore data (`assets/01`–`05`) |
| **Bullet Chart** | `visuals/bullet-chart/` | `5.3.0` | ~20 KB | Horizontal/vertical bullet bars, comparison values, targets, variance target, states, custom number/axis formatting | Feature-complete SDK package source |
| **Multi-Mode Date Slicer** | `visuals/multi-mode-date-slicer/` | `5.7.0` / `5.11.0` | ~146 KB | 8 filter modes (`After`, `Before`, `Between`, `Relative Date`, `Relative Time`, `List`, `Dropdown`, `Tiles`) supporting calculated columns & measures | R&D prototype (iframe & sync notes below) |

## Shared Engineering Patterns
- **Strongly Typed Formatting Model:** Uses `FormattingSettingsService` (`src/settings.ts`) for Power BI's modern Format Pane cards (colors, shapes, dimensions, font styles, number formatting).
- **Capabilities Contract (`capabilities.json`):** Declares `dataRoles`, `dataViewMappings`, `objects`, and filter suppression/behavior cleanly for Power BI Desktop & Service.
- **Filter Context Application:** Uses Power BI's `ISelectionManager` / `host.applyJsonFilter()` with `powerbi-models` to push clean filter expressions downstream to all sibling visuals.

## Verified QA & Engineering Trade-Offs
- **Code Quality & Packaging (from SDK test report):** Clean TypeScript compilation, ESLint configured via `eslint-plugin-powerbi-visuals`, manual filter logic verified across shapes and cross-filtering scenarios.
- **Documented Limitations (Honest Scope):**
  1. *Toggle UI State Sync:* Cross-page **filter context** syncs via Power BI Sync Slicers (`assets/05_toggle_cross_page_sync.png`), whereas visual **toggle UI state sync** across pages is noted as a planned feature.
  2. *Sandboxed iframe Constraints:* In `multi-mode-date-slicer`, dropdown overlays, cross-visual filter overwriting, and persistent state inside Power BI's sandboxed iframe required iterative debugging and remain partially prototype-grade.

## Local Verification Commands (0 AI Credits)
Run inside any individual visual folder (`visuals/<visual-name>/`):
```bash
npm install
npm run lint
npx pbiviz package
```
Output `.pbiviz` packages are written to `dist/` (gitignored). Import them into Power BI Desktop via **Visualizations pane → `...` → Import a visual from a file**.
