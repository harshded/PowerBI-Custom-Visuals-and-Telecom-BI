# Multi-Mode Date Slicer (Power BI Custom Visual Prototype)

A standalone **TypeScript + D3.js v7** custom slicer visual (`src/visual.ts`, ~146 KB) targeting Power BI Visuals API `5.7.0`/`5.11.0`, built to support arbitrary field types including **calculated columns and measures**.

## Filter Modes Implemented
- `After`
- `Before`
- `Between`
- `Relative Date`
- `Relative Time`
- `List`
- `Dropdown`
- `Tiles`

## Engineering Notes & Known Prototype Constraints
- Power BI custom visuals execute inside sandboxed iframes, which constrains native dropdown overlays, cross-visual filter overwriting, and persistent UI state sync.
- Documented as an **R&D prototype**: core UI and filtering behavior are implemented across all 8 modes; full production cross-visual compatibility hardening remains a future milestone.

## Local Build & Package
```bash
npm install
npx pbiviz package
```
