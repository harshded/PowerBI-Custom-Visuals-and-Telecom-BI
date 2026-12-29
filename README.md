# Enterprise Telecom BI Redesign & Power BI Custom Visuals Suite

**An end-to-end Business Intelligence engineering portfolio project** covering enterprise telecom dashboard redesign, decision-focused DAX, and the development of three Power BI custom visuals.

> **Developer:** Harshad Malgonde  
> **Internship:** Business Intelligence & Custom Visual R&D Intern, AAITCS Pvt. Ltd., Pune  
> **Internship period:** 9 June – 8 August 2025  
> **Recognition:** Received direct appreciation from visiting US client stakeholders and a full-time pre-placement offer on 29 July 2025. The offer was deferred/declined solely because of full-time MBA programme requirements.  
> **NDA & privacy:** Client branding and original `.pbix` files are intentionally excluded. Telecom dashboard screenshots show only the report canvas using a sample/simulated rollout dataset, without client branding. Custom-visual demonstrations use generic Superstore sample data.

---

## Executive Impact & Contribution Highlights

- **Developed** three production-grade Power BI custom visuals in **TypeScript + D3.js** (Bullet Chart, Multi-Mode Date Slicer, and Toggle Button Slicer) to overcome native Power BI interactivity limits for enterprise telecom reporting.
- **Designed** an anonymized Executive Telecom Penetration & Fiber-Rollout BI case study featuring dynamic bookmark navigation, multi-market KPI slicing, and drill-through variance tracking that helped client stakeholders prioritize under-penetrated territories.
- **Published** a zero-dependency **D3.js v7 GitHub Pages interactive showcase** (`docs/index.html`) allowing hiring managers to test all three custom visuals live in the browser while strictly honoring client NDA boundaries.

---

## Project at a glance

This repository documents **one connected BI engineering journey** across two complementary workstreams: enterprise dashboard engineering and custom visual R&D.

| Workstream | Focus | Key deliverables |
|---|---|---|
| **01 — Telecom Penetration Dashboard** | SQL Server data preparation, Power Query ETL, star-schema modelling, DAX, interactive reporting and mobile layout | An anonymized Power BI dashboard redesign with 7 iterative pages, 10 bookmarks, 6 independent panel toggles, tooltips and mobile-responsive views |
| **02 — Power BI Custom Visuals** | TypeScript, D3.js v7 and the Power BI Custom Visuals SDK | Three standalone `pbiviz` visuals: Toggle Button Slicer, Bullet Chart and Multi-Mode Date Slicer |

### Engineering stack

- **Business intelligence:** Power BI Desktop, DAX, Power Query, bookmarks, action buttons, mobile layouts
- **Data:** SQL Server, SQL Server Management Studio (SSMS), star-schema data modelling
- **Custom visual development:** TypeScript 5.5, D3.js v7, Power BI Visuals API (`5.3`–`5.11`), `powerbi-models`, `pbiviz`

---

## Live Interactive Showcase (GitHub Pages)

- **Showcase URL :** [https://harshded.github.io/PowerBI-Custom-Visuals-and-Telecom-BI]('https://harshded.github.io/PowerBI-Custom-Visuals-and-Telecom-BI')
- **Source file:** [`docs/index.html`](docs/index.html) (self-contained HTML5 + CSS + D3.js v7 interactive showcase covering the 2-Way/3-Way Toggle Button Slicer, Bullet Chart, 6-mode Multi-Mode Date Slicer, and Telecom BI `Area | Time` UX replica)
- **Enable GitHub Pages:** In the GitHub repository, open **Settings → Pages → Deploy from a branch → `main` / `/docs`**.
- **Local preview:**
  ```bash
  python -m http.server 8000 --directory docs
  ```
- **Feasibility & NDA note:** Because client `.pbix` files and datasets are excluded under NDA and Power BI student tenants disable *Publish to Web*, the D3.js custom visuals and Telecom BI UX patterns are showcased via static GitHub Pages using generic **Superstore sample data** and **100% synthetic placeholder rollout data (`Area A`–`Area F`)**.

---

## Workstream 01 — Enterprise Telecom Penetration Dashboard

**Objective:** Transform SQL Server rollout data into an interactive reporting experience that helps telecom stakeholders examine service penetration, identify opportunity gaps, monitor targets and compare geographic performance with monthly trends.

The dashboard was developed through an iterative build-and-refine process. The initial version was delivered **five days ahead of the stated 10-day deadline**. Subsequent iterations incorporated manager feedback, a wireframe blueprint, revised layouts, bookmark-driven navigation and a dedicated mobile view.

**Technical case study:** [Telecom Penetration BI Case Study](docs/telecom_penetration_bi_case_study.md)  
**Standalone DAX measures:** [Telecom Penetration DAX Suite](dax/telecom_penetration_measures.dax)

### Dashboard showcase

*Sample rollout dataset · anonymized report canvas*

| Time view — Area / Time toggle and Penetration Potential | Area comparison — target overlap bars and Goal Status KPIs |
| :---: | :---: |
| ![Penetration Dashboard Time View](assets/00d_penetration_dashboard_time_view.png) | ![Penetration Dashboard Area View](assets/00e_penetration_dashboard_area_view.png) |

| Time view — Area slide toggle and Opportunity Index | Area comparison — Time slide toggle and Goal Status KPIs |
| :---: | :---: |
| ![Penetration Dashboard Time View](assets/00d_penetration_dashboard_time_view1.png) | ![Penetration Dashboard Area View](assets/00e_penetration_dashboard_area_view1.png) |

### UX design and report evolution

**Approved UX wireframe blueprint** — designed on Day 16 and approved on Day 17.

![Approved Penetration Dashboard Wireframe](assets/00_penetration_dashboard_wireframe.png)

**Original telecom BI penetration dashboard demo version**

![Original Telecom BI Penetration Dashboard Report Demo Version](assets/00_penetration_dashboard.png)

### Business problem and decision-support use cases

Telecom and broadband operators invest in network infrastructure and serviceable passings, but the commercial opportunity is realised only when those passings convert into active subscribers. The dashboard organizes rollout and penetration measures into four decision-support views:

1. **Identify untapped revenue opportunities.** Use `Opportunity Index` and `Service Penetration Gap` to highlight areas with high `Serviceable Passings` and comparatively low `Active Data Services`, helping regional sales and marketing teams prioritize acquisition opportunities without new capital expenditure.
2. **Monitor target attainment.** Use `Goal Status`, `Goal Surplus/Shortfall` and directional trend indicators (`Increasing ▲` / `Neutral ●`) to distinguish `Under Goal`, `On Target` and `Over Goal` areas.
3. **Investigate cabinet-level bottlenecks.** Drill from area-level summaries to individual cabinets, comparing `Construction Passings` with `Serviceable Passings` and reviewing `Data/Voice Penetration %` to distinguish rollout constraints from commercial take-rate gaps.
4. **Enable flexible, mobile-friendly reporting.** Switch individual panels between geographic benchmarks and monthly trends (`Year → Quarter → Month`), with a dedicated smartphone layout designed to reduce reliance on manual Excel slicing.

### Power BI engineering implementation

| Capability | Implementation |
|---|---|
| **SQL Server to star-schema ETL** | Connected through SSMS, transformed data in Power Query, and modelled `FactAreaPassingsPenetration`, `DimCabinetReference` and `DimPassingsGoal`; audited many-to-many and one-to-many keys. |
| **Bookmark-driven panel toggles** | Configured 10 bookmarks and 6 independent `actionButton` controls, allowing the Serviceable, Penetration and Gap panels to switch independently between Area (`clusteredBarChart`) and Time (`lineClusteredColumnComboChart`) views. |
| **Custom image toggles** | Registered `Toggle_on` and `Toggle_off` image controls on `Dashboard 0`, linked to the `Area View 1` and `Time view 1` bookmarks. |
| **Filtering and goal visuals** | Used two custom Bullet Chart visuals for goal tracking; the `Dashboard 2` iteration adopted Power BI's `advancedSlicerVisual` with custom accent-bar, glow and shape states. |
| **Dynamic hover tooltip** | Built the `Tooltip_GoalStatus` report page with a `SWITCH()`-driven `Dynamic Goal Message`, communicating goal surplus or the number of passings still required. |
| **Mobile report layout** | Configured `Report/MobileState`, converted slicers to compact Dropdown mode and tuned `preferredCategoryWidth` for bar and combo charts. |
| **Decision-focused DAX** | Implemented `TREATAS()` for cross-grain target mapping and measures including `Opportunity Index`, `Goal Surplus`, `Goal Shortfall` and `Service Penetration Gap`. |

---

## Workstream 02 — Power BI Custom Visuals Suite

**Objective:** Extend Power BI's reporting and interaction capabilities by developing reusable custom visuals with the official Power BI Custom Visuals SDK (`pbiviz`), TypeScript and D3.js v7.

Managing more than 10 bookmarks for view toggles and encountering Deneb record limits helped motivate the development of three standalone custom visuals.

**Architecture and QA documentation:** [Custom Visuals Architecture & QA](docs/custom_visuals_architecture_and_qa.md)

### Custom visual portfolio

| Visual | Source | Capabilities | Development status |
|---|---|---|---|
| **Toggle Button Slicer** | [Open source folder](visuals/toggle-button-slicer/) | 2-way and 3-way modes (`ON` / `ALL DATA` / `OFF`), `powerbi-models` filtering, configurable labels and shapes, page-navigation reset fix and cross-page filter context. The `visual.ts` source is approximately 51 KB. | Verified Superstore demonstration screenshots below |
| **Bullet Chart** | [Open source folder](visuals/bullet-chart/) | Horizontal and vertical bars, comparison values, targets, variance targets, state handling and configurable Value Axis formatting. The `visual.ts` source is approximately 20 KB. | Clean SDK source |
| **Multi-Mode Date Slicer** | [Open source folder](visuals/multi-mode-date-slicer/) | Eight filter modes: `After`, `Before`, `Between`, `Relative Date/Time`, `List`, `Dropdown` and `Tiles`; supports calculated columns and measures. The `visual.ts` source is approximately 146 KB. | R&D prototype |

### Toggle Button Slicer — interactive demonstrations

*Generic Superstore sample data*

| Single-click multi-state filtering | Coordinated multi-toggle response |
| :---: | :---: |
| ![Single Click Toggle Filtering](assets/01_toggle_single_click_filtering.png) | ![Coordinated Visual Response](assets/02_toggle_multi_filter_response.png) |

| 2-way / 3-way modes and value mapping | Appearance and custom display-text controls |
| :---: | :---: |
| ![2-Way and 3-Way Modes](assets/03_toggle_2way_3way_modes.png) | ![Appearance Customization](assets/04_toggle_appearance_customization.png) |

**Cross-page Sync Slicers filter context**

![Cross-Page Filter Sync](assets/05_toggle_cross_page_sync.png)

### Bullet Chart and Multi-Mode Date Slicer demonstrations

| Bullet Chart — targets and variance bands | Multi-Mode Date Slicer — filter modes |
| :---: | :---: |
| ![Bullet Chart Demo](assets/06_bullet_chart_demo.png) | ![Multi-Mode Date Slicer Demo](assets/07_multi_mode_date_slicer_demo.png) |

**Multi-visual cross-filtering:** Custom Date Slicer + Toggle Button Slicer

![Slicer and Toggle Cross-Filtering](assets/08_slicer_and_toggle_crossfilter_demo.png)

---

## Repository structure

```text
PowerBI-Custom-Visuals-and-Telecom-BI/
├── assets/
│   ├── 00_penetration_dashboard_wireframe.png    # Approved UX wireframe (zero client data)
│   ├── 00b_bookmark_toggle_on.png                # Custom bookmark toggle switch (ON)
│   ├── 00c_bookmark_toggle_off.png               # Custom bookmark toggle switch (OFF)
│   ├── 00d_penetration_dashboard_time_view.png   # Telecom BI canvas: Time View + Area|Time toggle
│   ├── 00e_penetration_dashboard_area_view.png   # Telecom BI canvas: Area Comparison View
│   ├── 01_toggle_*.png .. 05_toggle_*.png        # Toggle Button Slicer Superstore demos
│   ├── 06_bullet_chart_demo.png                  # Bullet Chart Superstore demo
│   ├── 07_multi_mode_date_slicer_demo.png        # Multi-Mode Date Slicer Superstore demo
│   └── 08_slicer_and_toggle_crossfilter_demo.png # Multi-visual cross-filtering demo
├── dax/
│   └── telecom_penetration_measures.dax         # Anonymized DAX measure suite
├── docs/
│   ├── index.html                               # Interactive D3.js v7 GitHub Pages showcase
│   ├── telecom_penetration_bi_case_study.md     # 7-page architecture, 10 bookmarks, mobile & ER diagram
│   ├── custom_visuals_architecture_and_qa.md    # SDK patterns, QA summary & honest constraints
│   └── gemini_notebook_upload_pack.md           # Grounded interview/review upload pack
├── visuals/
│   ├── toggle-button-slicer/                    # 2-Way / 3-Way Toggle Slicer (TypeScript + D3)
│   ├── bullet-chart/                            # Bullet Chart with target variance (TypeScript + D3)
│   └── multi-mode-date-slicer/                  # 8-mode slicer prototype (TypeScript + D3)
├── .gitignore
├── LICENSE                                      # MIT License
└── README.md
```

---

## Build and package custom visuals

Each custom visual can be compiled locally into a `.pbiviz` package using the Power BI Visuals tooling.

```bash
# Choose a visual project
cd visuals/toggle-button-slicer
# Alternatives: visuals/bullet-chart or visuals/multi-mode-date-slicer

npm install
npm run lint
npx pbiviz package
```

After packaging, import the generated file from the visual project's `dist/` directory in Power BI Desktop:

**Visualizations → `...` → Import a visual from a file**

Repeat the process from the relevant directory to package either of the other custom visuals.

---

## Scope, constraints and NDA hygiene

- **Client confidentiality:** Client branding and the original `.pbix` file are excluded. Dashboard screenshots are cropped to the sample rollout report canvas and supported by anonymized schema and DAX documentation.
- **Cross-page toggle state:** Filter context persists across pages through Sync Slicers. Automatic synchronization of the custom toggle's UI state across pages remains a documented future enhancement because of Power BI custom visual sandbox constraints.
- **Multi-Mode Date Slicer prototype:** Sandboxed iframe rendering restricted external dropdown overlays and required iterative debugging of cross-visual filter conflicts.
- **Demo-data separation:** Telecom dashboard screenshots use a sample/simulated rollout dataset; custom-visual screenshots use generic Superstore sample data.
- **Deployment boundary:** This repository demonstrates development, documentation and sample-data behaviour. It does not claim production deployment or external-client use of the dashboard or custom visuals.

---

## Author

**Harshad Malgonde**  
Business Intelligence & Custom Visual R&D Intern — AAITCS Pvt. Ltd.  
Pune, Maharashtra, India · 9 June – 8 August 2025