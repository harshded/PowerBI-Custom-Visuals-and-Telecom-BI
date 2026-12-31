# Enterprise Telecom BI Redesign & Power BI Custom Visuals Suite

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live%20Interactive%20Showcase-2563EB?logo=github&logoColor=white)](https://harshded.github.io/PowerBI-Custom-Visuals-and-Telecom-BI)
[![Power BI](https://img.shields.io/badge/Power%20BI-DAX%20%7C%20Star%20Schema%20%7C%20Mobile-F2C811?logo=powerbi&logoColor=black)](#5-workstream-01--enterprise-telecom-penetration-dashboard)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5%20%7C%20D3.js%20v7%20%7C%20pbiviz-3178C6?logo=typescript&logoColor=white)](#6-workstream-02--power-bi-custom-visuals-suite)
[![License: MIT](https://img.shields.io/badge/License-MIT-2E7D32.svg)](LICENSE)

> **Live Interactive Showcase (D3.js v7 on GitHub Pages):** [Power BI Custom Visuals & Telecom BI Showcase](https://harshded.github.io/PowerBI-Custom-Visuals-and-Telecom-BI)

An end-to-end **Business Intelligence & Custom Visual Engineering** portfolio project built during my summer internship at **AAITCS Pvt. Ltd., Pune (June – August 2025)**. It unites two connected workstreams: (1) redesigning an enterprise **Telecom Penetration Power BI Dashboard** from SQL Server star-schema modeling through mobile-ready UX, and (2) developing **three standalone Power BI Custom Visuals** (`pbiviz`, TypeScript, D3.js v7) to eliminate bookmark maintenance overhead and unlock richer executive filtering.

| Project Snapshot | Details |
|---|---|
| **Business Domain** | Telecom Commercial Rollout BI & Enterprise Custom Visual R&D |
| **Role & Recognition** | Business Intelligence & Custom Visual R&D Intern · Delivered initial dashboard **5 days ahead of a 10-day schedule** · Earned direct US client appreciation and a full-time pre-placement offer (deferred to complete full-time MBA) |
| **Core Tools** | Power BI Desktop, DAX (`TREATAS`, `SWITCH`), Power Query, SQL Server (SSMS), TypeScript 5.5, D3.js v7, Power BI Visuals SDK (`pbiviz`) |
| **Primary Deliverable** | 7-page anonymized Telecom BI redesign (`10` bookmarks, mobile layout), standalone DAX suite, 3 TypeScript/D3 custom visuals, and a live GitHub Pages showcase |
| **NDA & Privacy Hygiene** | Client branding and `.pbix` files strictly excluded; telecom views show anonymized canvas on sample rollout data, and custom visuals run on generic Superstore data |

---

## 1. Business Context & Problem Statement

Telecom operators invest heavily in network build-outs (`Serviceable Passings`), but revenue only materializes when passings convert into active subscribers (`Active Data Services`). Commercial teams needed a clear, mobile-friendly dashboard to pinpoint untapped passings, monitor goal attainment, and drill down to cabinet-level rollout bottlenecks—without juggling static spreadsheets.

At the same time, building complex interactive toggles in native Power BI required maintaining **10+ fragile bookmarks** and hit Deneb record limits. Developing reusable **Power BI Custom Visuals** in TypeScript and D3.js v7 solved those UX constraints directly inside the Power BI reporting canvas.

---

## 2. What I Did, How I Did It & Business Impact

- **Delivered the Telecom Penetration Dashboard 5 days ahead of schedule:** Connected SQL Server rollout tables via SSMS and Power Query, designed a clean star schema (`FactAreaPassingsPenetration`, `DimCabinetReference`, `DimPassingsGoal`), and iterated through an approved UX wireframe to ship 7 interactive pages with a dedicated mobile layout.
- **Authored decision-focused DAX for commercial prioritization:** Built `Opportunity Index`, `Service Penetration Gap`, `Goal Surplus/Shortfall`, and cross-grain `TREATAS()` target measures ([dax/telecom_penetration_measures.dax](dax/telecom_penetration_measures.dax)) so regional managers can immediately separate network-construction delays from sales take-rate gaps.
- **Engineered 3 standalone Power BI Custom Visuals (`pbiviz` + TypeScript + D3.js v7):**
  - **Toggle Button Slicer (~51 KB `visual.ts`):** 2-way & 3-way (`ON` / `ALL DATA` / `OFF`) single-click filtering with `powerbi-models`, custom shapes/labels, page-navigation reset handling, and cross-page Sync Slicers context.
  - **Bullet Chart (~20 KB `visual.ts`):** Horizontal and vertical target-vs-actual bars with variance bands and configurable value-axis formatting.
  - **Multi-Mode Date Slicer (~146 KB `visual.ts`, R&D prototype):** 8 filter modes (`After`, `Before`, `Between`, `Relative Date/Time`, `List`, `Dropdown`, `Tiles`) supporting calculated columns and measures.
- **Built a self-contained D3.js GitHub Pages showcase:** Created [docs/index.html](docs/index.html) so business stakeholders and analysts can interactively test all 3 custom visuals and the `Area | Time` Telecom BI toggle UX right in the browser without requiring a Power BI Pro tenant.

---

## 3. End-to-End Engineering Workflow

```mermaid
flowchart LR
    A["1. SQL Server & ETL<br/>SSMS + Power Query<br/>Star-Schema Modeling"] --> B["2. Decision DAX<br/>TREATAS() Target Mapping<br/>Opportunity Index & Gaps"]
    B --> C["3. Telecom BI UX<br/>Wireframe → 7 Pages<br/>10 Bookmarks + Mobile View"]
    C --> D["4. Custom Visual R&D<br/>TypeScript + D3.js v7<br/>3 pbiviz Packages"]
    D --> E["5. QA & Delivery<br/>Superstore Demos +<br/>GitHub Pages Showcase"]
```

1. **Data Modeling:** Audited one-to-many and many-to-many keys in SQL Server and Power Query to build a clean star schema.
2. **DAX & Tooltips:** Created dynamic `SWITCH()` hover tooltips (`Tooltip_GoalStatus`) and opportunity-scoring KPIs.
3. **Wireframe-Driven UX:** Moved from Day-16 wireframe approval to independent `Area | Time` panel toggles and compact mobile dropdown layouts.
4. **Custom Visual SDK Development:** Built, linted, and packaged 3 custom visuals using `pbiviz`, TypeScript 5.5, and D3.js v7.
5. **Documentation & Web Showcase:** Documented architecture and QA findings in [docs/telecom_penetration_bi_case_study.md](docs/telecom_penetration_bi_case_study.md) and [docs/custom_visuals_architecture_and_qa.md](docs/custom_visuals_architecture_and_qa.md), and published the interactive showcase to GitHub Pages.

---

## 4. Key Concepts Explained Simply

- **Star-Schema Data Modeling:** Organizes data into a central numbers table (*Fact*) linked to clean lookup tables (*Dimensions* like Area, Cabinet, and Goals) so Power BI filters stay fast and accurate.
- **DAX `TREATAS()`:** Applies filters cleanly between tables that sit at different levels of detail (such as matching monthly area goals to daily rollout records) without messy many-to-many joins.
- **Service Penetration Gap & Opportunity Index:** Measures how many ready-to-serve homes (`Serviceable Passings`) have not yet subscribed—pointing sales teams straight to revenue that requires zero new construction.
- **Power BI Custom Visuals (`pbiviz` + D3.js):** Custom-coded TypeScript/SVG visual components packaged as `.pbiviz` files that extend Power BI beyond built-in chart and slicer limits.
- **Sync Slicers:** A Power BI capability that carries a user's filter selection cleanly across multiple report pages so executives do not have to re-select filters on every tab.

---

## 5. Workstream 01 — Enterprise Telecom Penetration Dashboard

*Sample rollout dataset · anonymized report canvas*

| Time View — Area / Time Toggle & Penetration Potential | Area Comparison — Target Overlap & Goal Status KPIs |
| :---: | :---: |
| ![Penetration Dashboard Time View](assets/00d_penetration_dashboard_time_view.png) | ![Penetration Dashboard Area View](assets/00e_penetration_dashboard_area_view.png) |

| Time View — Area Slide Toggle & Opportunity Index | Area Comparison — Time Slide Toggle & Goal Status KPIs |
| :---: | :---: |
| ![Penetration Dashboard Time View 2](assets/00d_penetration_dashboard_time_view1.png) | ![Penetration Dashboard Area View 2](assets/00e_penetration_dashboard_area_view1.png) |

### UX Wireframe Blueprint & Initial Prototype

| Approved UX Wireframe Blueprint (Day 16–17) | Initial Telecom BI Demo Layout |
| :---: | :---: |
| ![Approved Penetration Dashboard Wireframe](assets/00_penetration_dashboard_wireframe.png) | ![Original Telecom BI Penetration Dashboard](assets/00_penetration_dashboard.png) |

**Detailed case study:** [docs/telecom_penetration_bi_case_study.md](docs/telecom_penetration_bi_case_study.md) · **DAX suite:** [dax/telecom_penetration_measures.dax](dax/telecom_penetration_measures.dax)

---

## 6. Workstream 02 — Power BI Custom Visuals Suite

| Visual | Source | Key Capabilities | Status |
|---|---|---|---|
| **Toggle Button Slicer** | [visuals/toggle-button-slicer/](visuals/toggle-button-slicer/) | 2-way & 3-way modes (`ON` / `ALL DATA` / `OFF`), `powerbi-models` filtering, custom appearance, page-navigation reset fix (`~51 KB visual.ts`) | Verified Superstore demos |
| **Bullet Chart** | [visuals/bullet-chart/](visuals/bullet-chart/) | Horizontal/vertical orientation, comparison targets, variance bands, Value Axis formatting (`~20 KB visual.ts`) | Clean SDK source |
| **Multi-Mode Date Slicer** | [visuals/multi-mode-date-slicer/](visuals/multi-mode-date-slicer/) | 8 modes (`After`, `Before`, `Between`, `Relative`, `List`, `Dropdown`, `Tiles`), calculated columns & measures (`~146 KB visual.ts`) | R&D prototype |

### Interactive Visual Demonstrations *(Generic Superstore Sample Data)*

| Single-Click Multi-State Filtering | Coordinated Multi-Toggle Response |
| :---: | :---: |
| ![Single Click Toggle Filtering](assets/01_toggle_single_click_filtering.png) | ![Coordinated Visual Response](assets/02_toggle_multi_filter_response.png) |

| 2-Way / 3-Way Modes & Value Mapping | Appearance & Custom Display-Text Controls |
| :---: | :---: |
| ![2-Way and 3-Way Modes](assets/03_toggle_2way_3way_modes.png) | ![Appearance Customization](assets/04_toggle_appearance_customization.png) |

| Bullet Chart — Targets & Variance Bands | Multi-Mode Date Slicer — Filter Modes |
| :---: | :---: |
| ![Bullet Chart Demo](assets/06_bullet_chart_demo.png) | ![Multi-Mode Date Slicer Demo](assets/07_multi_mode_date_slicer_demo.png) |

| Cross-Page Sync Slicers Context | Multi-Visual Cross-Filtering (Date + Toggle) |
| :---: | :---: |
| ![Cross-Page Filter Sync](assets/05_toggle_cross_page_sync.png) | ![Slicer and Toggle Cross-Filtering](assets/08_slicer_and_toggle_crossfilter_demo.png) |

**Architecture & QA notes:** [docs/custom_visuals_architecture_and_qa.md](docs/custom_visuals_architecture_and_qa.md)

---

## 7. Repository Structure & Build Instructions

```text
PowerBI-Custom-Visuals-and-Telecom-BI/
├── assets/                                      # Wireframe, Telecom BI views & Superstore visual demos
├── dax/
│   └── telecom_penetration_measures.dax         # Anonymized DAX measure suite
├── docs/
│   ├── index.html                               # Self-contained D3.js v7 GitHub Pages showcase
│   ├── telecom_penetration_bi_case_study.md     # 7-page architecture, 10 bookmarks, mobile & ER diagram
│   ├── custom_visuals_architecture_and_qa.md    # SDK patterns, QA summary & sandbox constraints
│   └── gemini_notebook_upload_pack.md
├── visuals/
│   ├── toggle-button-slicer/                    # 2-Way / 3-Way Toggle Slicer (TypeScript + D3)
│   ├── bullet-chart/                            # Bullet Chart with target variance (TypeScript + D3)
│   └── multi-mode-date-slicer/                  # 8-mode Date Slicer prototype (TypeScript + D3)
├── LICENSE                                      # MIT License
├── .gitattributes
├── .gitignore
└── README.md
```

### Preview the Interactive Showcase Locally
```bash
python -m http.server 8000 --directory docs
```

### Package Any Custom Visual into `.pbiviz`
```bash
cd visuals/toggle-button-slicer   # or bullet-chart / multi-mode-date-slicer
npm install
npm run lint
npx pbiviz package
```
Import the generated `.pbiviz` file from `dist/` in Power BI Desktop via **Visualizations → `...` → Import a visual from a file**.

---

## 8. Scope, Constraints & NDA Hygiene

- **Confidentiality:** Client branding and original `.pbix` files are excluded. Telecom screenshots show only the anonymized report canvas on sample/simulated data; custom-visual screenshots use generic Superstore sample data.
- **Documented Sandbox Constraints:** Cross-page filter context persists via Sync Slicers, while automatic UI-state sync across pages remains a known Power BI sandbox limitation. Sandboxed iframes also restricted external dropdown overlays in the Multi-Mode Date Slicer R&D prototype.
- **Author:** Harshad Malgonde · Business Intelligence & Custom Visual R&D Intern, AAITCS Pvt. Ltd., Pune (9 June – 8 August 2025).
