# Power BI Custom Visuals Suite & Enterprise Telecom BI Case Study

> **Role & Internship Context:** Business Intelligence & Custom Visual R&D Internship Project (AAITCS Pvt. Ltd., June–August 2025) — **Individual Development & Dashboard Redesign** by Harshad Malgonde.  
> **NDA & Privacy Notice:** All demo screenshots use generic **Superstore sample data**. The enterprise telecom BI case study is **100% anonymized** (no client name, proprietary figures, or client `.pbix` files are included). *(Ensure employer IP approval before switching any internship source repository to public.)*

---

## Overview

Most entry-level BI portfolios stop at drag-and-drop visuals. This repository showcases **both sides of enterprise Power BI engineering**:
1. **Three TypeScript + D3.js v7 Custom Visuals** built on the official **Power BI Custom Visuals SDK (`pbiviz`)** for interactive slicing, target tracking, and multi-mode filtering.
2. **An Anonymized Enterprise Telecom Penetration Dashboard Redesign** demonstrating star-schema modeling, `TREATAS()` goal mapping, dynamic DAX KPIs, report-page tooltips, and modular UX wireframing.

**Core Stack:** TypeScript 5.5 · D3.js v7 · Power BI Visuals API (`5.3`–`5.11`) · `powerbi-models` · Power BI Desktop · DAX · SQL Server · ESLint

---

## Business Problem

- **Custom Visuals R&D:** Standard Power BI slicers and native bar charts lacked compact 2-Way/3-Way toggle controls, configurable variance bullet bars, and flexible measure-friendly date/category modes needed by enterprise report consumers.
- **Enterprise Telecom BI:** An enterprise telecom client needed clearer visibility into goal surpluses vs. shortfalls, underpenetrated high-opportunity areas, and Area → Cabinet trends over time without cluttering executive dashboards.

---

## Suite Summary

| Component | Path | Tech / Key Capabilities | Status |
|---|---|---|---|
| **Toggle Button Slicer** | [visuals/toggle-button-slicer/](visuals/toggle-button-slicer/) | TypeScript, D3.js v7, `powerbi-models` · 2-Way/3-Way (`ON` / `ALL DATA` / `OFF`), custom labels/shapes, Sync Slicers filter context (~51 KB `visual.ts`) | Verified demo screenshots below |
| **Bullet Chart** | [visuals/bullet-chart/](visuals/bullet-chart/) | TypeScript, D3.js v7 · Horizontal/vertical bars, targets, comparison values, variance target, custom Value Axis formatting (~20 KB `visual.ts`) | Clean SDK source |
| **Multi-Mode Date Slicer** | [visuals/multi-mode-date-slicer/](visuals/multi-mode-date-slicer/) | TypeScript, D3.js v7 · 8 filter modes (`After`, `Before`, `Between`, `Relative Date/Time`, `List`, `Dropdown`, `Tiles`) supporting calculated columns & measures (~146 KB `visual.ts`) | R&D prototype |
| **Telecom Penetration BI Case Study** | [docs/telecom_penetration_bi_case_study.md](docs/telecom_penetration_bi_case_study.md) | 3-table star schema, `TREATAS()` goals, `Opportunity Index`, `Goal Surplus/Shortfall`, `Tooltip_GoalStatus`, wireframe & QA checklist | Anonymized architecture & DAX |

---

## Toggle Button Slicer — Live Demo Screenshots (Generic Superstore Data)

### 1. Single-Click Multi-State Filtering
![Single Click Toggle Filtering](assets/01_toggle_single_click_filtering.png)

### 2. Coordinated Multi-Toggle Cross-Filtering Response
![Coordinated Visual Response](assets/02_toggle_multi_filter_response.png)

### 3. 2-Way / 3-Way Modes & Value Mapping
![2-Way and 3-Way Modes](assets/03_toggle_2way_3way_modes.png)

### 4. Full Appearance & Custom Display Text Controls
![Appearance Customization](assets/04_toggle_appearance_customization.png)

### 5. Cross-Page Sync Slicers Filter Context
![Cross-Page Filter Sync](assets/05_toggle_cross_page_sync.png)

---

## Telecom BI Redesign Highlights (Anonymized)

Full star-schema ER diagram, DAX formulas, wireframe, and validation notes: **[docs/telecom_penetration_bi_case_study.md](docs/telecom_penetration_bi_case_study.md)**.

- **Star Schema:** `FactAreaPassingsPenetration` joined to `DimCabinetReference` and `DimPassingsGoal` (documented grain & key-integrity assumptions).
- **Decision-Focused DAX:** `Data Penetration Goal %` via `TREATAS()`, `Opportunity Index = [Serviceable Passings] - [Active Data Services]`, split `Goal Surplus` / `Goal Shortfall` KPI cards, and `SWITCH()`-based `Dynamic Goal Message` tooltip.
- **Delivery Outcome:** Initial dashboard delivered **5 days ahead of the stated 10-day deadline**, followed by an approved enhancement blueprint.

---

## Repository Structure

```text
02-powerbi-custom-visuals-and-telecom-bi/
├── assets/                                  # 5 Superstore demo PNGs (no client data)
├── docs/
│   ├── telecom_penetration_bi_case_study.md # Anonymized star schema, DAX & wireframe
│   ├── custom_visuals_architecture_and_qa.md# SDK design patterns, QA & limitations
│   └── gemini_notebook_upload_pack.md       # Grounded interview/review upload pack
├── visuals/
│   ├── toggle-button-slicer/                # 2-Way / 3-Way Toggle Slicer (TypeScript + D3)
│   ├── bullet-chart/                        # Bullet Chart with target variance (TypeScript + D3)
│   └── multi-mode-date-slicer/              # 8-mode slicer prototype (TypeScript + D3)
├── .gitignore
├── LICENSE                                  # MIT License
└── README.md
```

---

## Local Build & Packaging (`pbiviz`)

To compile any visual locally into a `.pbiviz` file for Power BI Desktop:

```bash
cd visuals/toggle-button-slicer   # or bullet-chart / multi-mode-date-slicer
npm install
npm run lint
npx pbiviz package
```

Then import the generated file from `dist/` inside Power BI Desktop (**Visualizations → `...` → Import a visual from a file**).

---

## Limitations, Scope & Attribution

- **Cross-Page Toggle UI State:** Filter *context* syncs across pages via Sync Slicers; automatic UI toggle *visual state* synchronization is documented as a future enhancement.
- **Multi-Mode Slicer Prototype:** Sandboxed Power BI iframes introduced dropdown overlay and cross-visual state constraints; documented transparently as an R&D prototype rather than AppSource-certified production code.
- **Compiled `.pbiviz` & `.pbix` Excluded:** Excluded from Git to keep the repo lightweight and free of embedded package emails or client datasets.
- **Attribution:** Built by **Harshad Malgonde** during the *Business Intelligence & Custom Visual R&D Internship* at AAITCS Pvt. Ltd. (June–August 2025).
