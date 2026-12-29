# Enterprise Telecom BI Redesign & Power BI Custom Visuals Suite

> **Role & Internship Context:** Business Intelligence & Custom Visual R&D Intern at **AAITCS Pvt. Ltd., Pune** (9 June – 8 August 2025) — **Individual Development & Dashboard Redesign** by Harshad Malgonde.  
> **Recognition:** Earned direct appreciation from visiting US client stakeholders and resulted in a **full-time pre-placement offer on 29 July 2025** *(deferred/declined solely due to full-time MBA program requirements)*.  
> **NDA & Privacy Notice:** Client brand name and original `.pbix` files are excluded. Telecom dashboard screenshots below are cropped to the pure report canvas (sample/simulated rollout dataset, zero client branding), and all custom-visual demos use generic **Superstore sample data**.

---

## Overview

This repository captures **one cohesive BI engineering journey** across two connected workstreams:
1. **Workstream 1 — Enterprise Telecom Penetration Dashboard Redesign (Anonymized Case Study + DAX):** End-to-end SQL Server (`SSMS`) → Power Query ETL → Star-Schema Power BI report featuring **7 iterative pages**, **10 bookmarks**, **6 independent per-panel dynamic toggle buttons**, **custom image toggles**, **Bullet Charts**, **`advancedSlicerVisual`**, **report-page hover tooltip**, **mobile-responsive layout**, and **`TREATAS()` / `Opportunity Index` DAX** — delivered **5 days ahead of a 10-day deadline**.
2. **Workstream 2 — 3 Power BI Custom Visuals (TypeScript + D3.js v7 SDK Source):** Managing 10+ bookmarks for view toggles and hitting Deneb record limits directly inspired building **3 standalone `pbiviz` custom visuals**: `Toggle Button Slicer` (2-Way/3-Way), `Bullet Chart`, and an 8-mode `Multi-Mode Date Slicer`.

**Core Stack:** Power BI Desktop · DAX (`TREATAS`, `SWITCH`) · SQL Server / SSMS · Power Query · Bookmarks & Action Buttons · Mobile Layouts · TypeScript 5.5 · D3.js v7 · Power BI Visuals API (`5.3`–`5.11`) · `powerbi-models`

---

## Workstream 1 — Enterprise Telecom Penetration Dashboard (Anonymized)

Full ER diagram, 7-page breakdown, 6-button bookmark state diagram, mobile overrides, and verified timeline: **[docs/telecom_penetration_bi_case_study.md](docs/telecom_penetration_bi_case_study.md)** · Standalone DAX suite: **[dax/telecom_penetration_measures.dax](dax/telecom_penetration_measures.dax)**

### Dashboard Showcase (Sample Rollout Dataset — Pure Canvas)

| Time View (`Area \| Time` Pill Toggle, `Penetration Potential`) | Area Comparison View (Target Overlap Bars & `Goal Status` KPIs) |
| :---: | :---: |
| ![Penetration Dashboard Time View](assets/00d_penetration_dashboard_time_view.png) | ![Penetration Dashboard Area View](assets/00e_penetration_dashboard_area_view.png) |

| Time View (`Area` Slide Toggle, `Opportunity Index`) | Area Comparison View (`Time` Slide Toggle & `Goal Status` KPIs) |
| :---: | :---: |
| ![Penetration Dashboard Time View](assets/00d_penetration_dashboard_time_view1.png) | ![Penetration Dashboard Area View](assets/00e_penetration_dashboard_area_view1.png) |

### Approved UX Wireframe Blueprint (Designed Day 16, Approved Day 17)
![Approved Penetration Dashboard Wireframe](assets/00_penetration_dashboard_wireframe.png)

### Original Telecom BI Penetration Dashboard Report Demo Version
![Original Telecom BI Penetration Dashboard Report Demo Version ](assets/00_penetration_dashboard.png)

### Business Use Case — How It Helps Telecom Clients Make Faster Decisions
Fiber/broadband operators invest heavily in laying network infrastructure ("passings"), yet capital sits idle until serviceable homes convert into paying data/voice subscribers. This dashboard turns raw SQL Server rollout tables into **four direct operational actions**:
1. **Pinpointing Untapped Revenue (`Opportunity Index` & `Service Penetration Gap`):** Highlights areas with high `Serviceable Passings` but low `Active Data Services`, giving regional sales and marketing teams a ranked target list for acquisition campaigns without new capital expenditure.
2. **Closing Target Shortfalls Early (`Goal Status`, `Goal Surplus/Shortfall`, Trend Icons ▲/●):** Surfaces `Under Goal`, `On Target`, and `Over Goal` areas alongside directional trend indicators (`Increasing ▲` / `Neutral ●`) so rollout managers intervene before quarterly targets slip.
3. **Isolating Cabinet-Level Bottlenecks (`Area → Cabinet` Drill-Down):** Lets network operations drill from regional totals down to individual cabinets to distinguish construction delays (`Construction Passings` vs. `Serviceable Passings`) from commercial take-rate gaps (`Data/Voice Penetration %`).
4. **Executive Self-Service Without Page Clutter (`Area | Time` Dynamic Toggles + Mobile View):** Lets leadership flip individual panels between geographic benchmarks and monthly momentum (`Year → Quarter → Month`)—including on smartphones via a dedicated mobile layout—eliminating manual Excel slicing.

### Key Power BI Engineering Features Built
| Feature | Verified Implementation |
|---|---|
| **SQL Server → Star Schema ETL** | Live `SSMS` connection → Power Query transforms → `FactAreaPassingsPenetration` + `DimCabinetReference` + `DimPassingsGoal` (audited M:N & 1:N keys) |
| **10 Bookmarks & 6 Dynamic Buttons** | `Dashboard 1` wires **6 independent `actionButton` controls** to 6 bookmark pairs so users flip *Serviceable*, *Penetration*, and *Gap* panels independently between **Area** (`clusteredBarChart`) and **Time** (`lineClusteredColumnComboChart`) views |
| **Custom Image Toggle Switches** | `Dashboard 0` uses registered `Toggle_on` / `Toggle_off` image controls linked to `Area View 1` ↔ `Time view 1` bookmarks |
| **Modern Button Slicer & Bullet Charts** | Baseline uses 2 custom **Bullet Chart** visuals for goal tracking; `Dashboard 2` upgrades filtering to Power BI's **`advancedSlicerVisual`** with custom accent bar, glow, and shape states |
| **Dynamic Hover Tooltip Page** | `Tooltip_GoalStatus` displays `SWITCH()`-driven `Dynamic Goal Message` (`"Goal exceeded by X..."` / `"X passings needed..."`) on hover |
| **Dedicated Mobile Layout** | Configured `Report/MobileState` converting slicers to compact `Dropdown` mode and tuning `preferredCategoryWidth` for bar and combo charts |
| **Decision-Focused DAX Suite** | `TREATAS()` cross-grain target mapping, `Opportunity Index = [Serviceable Passings] - [Active Data Services]`, `Goal Surplus`, `Goal Shortfall`, and `Service Penetration Gap` |

---

## Workstream 2 — Power BI Custom Visuals Suite (TypeScript + D3.js v7)

Built using the official **Power BI Custom Visuals SDK (`pbiviz`)**. Detailed comparison & QA matrix: **[docs/custom_visuals_architecture_and_qa.md](docs/custom_visuals_architecture_and_qa.md)**.

| Visual | Path | Key Capabilities | Status |
|---|---|---|---|
| **Toggle Button Slicer** | [visuals/toggle-button-slicer/](visuals/toggle-button-slicer/) | 2-Way / 3-Way (`ON` / `ALL DATA` / `OFF`), `powerbi-models` filtering, custom labels/shapes, page-navigation reset fix & cross-page filter context (~51 KB `visual.ts`) | Verified Superstore screenshots below |
| **Bullet Chart** | [visuals/bullet-chart/](visuals/bullet-chart/) | Horizontal/vertical bars, comparison values, targets, variance target, states, custom Value Axis formatting (~20 KB `visual.ts`) | Clean SDK source |
| **Multi-Mode Date Slicer** | [visuals/multi-mode-date-slicer/](visuals/multi-mode-date-slicer/) | 8 filter modes (`After`, `Before`, `Between`, `Relative Date/Time`, `List`, `Dropdown`, `Tiles`) supporting calculated columns & measures (~146 KB `visual.ts`) | R&D prototype |

### Toggle Button Slicer — Live Demo Screenshots (Generic Superstore Data)

| Single-Click Multi-State Filtering | Coordinated Multi-Toggle Response |
| :---: | :---: |
| ![Single Click Toggle Filtering](assets/01_toggle_single_click_filtering.png) | ![Coordinated Visual Response](assets/02_toggle_multi_filter_response.png) |

| 2-Way / 3-Way Modes & Value Mapping | Appearance & Custom Display Text Controls |
| :---: | :---: |
| ![2-Way and 3-Way Modes](assets/03_toggle_2way_3way_modes.png) | ![Appearance Customization](assets/04_toggle_appearance_customization.png) |

#### Cross-Page Sync Slicers Filter Context
![Cross-Page Filter Sync](assets/05_toggle_cross_page_sync.png)

### Bullet Chart & Multi-Mode Date Slicer — Demo Screenshots (Generic Superstore Data)

| Bullet Chart (Targets & Variance Bands) | Multi-Mode Date Slicer (8 Filter Modes) |
| :---: | :---: |
| ![Bullet Chart Demo](assets/06_bullet_chart_demo.png) | ![Multi-Mode Date Slicer Demo](assets/07_multi_mode_date_slicer_demo.png) |

#### Multi-Visual Cross-Filtering (Custom Date Slicer + Toggle Button Slicer)
![Slicer and Toggle Cross-Filtering](assets/08_slicer_and_toggle_crossfilter_demo.png)

---

## Repository Structure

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

## Local Build & Packaging (`pbiviz`)

To compile any custom visual locally into a `.pbiviz` package:

```bash
cd visuals/toggle-button-slicer   # or bullet-chart / multi-mode-date-slicer
npm install
npm run lint
npx pbiviz package
```

Import the compiled file from `dist/` inside Power BI Desktop (**Visualizations → `...` → Import a visual from a file**).

---

## Limitations, Scope & NDA Hygiene

- **Client Dashboard NDA:** Client branding and the raw `.pbix` file are excluded; screenshots are cropped strictly to the sample rollout canvas and paired with anonymized schema/DAX documentation.
- **Cross-Page Toggle UI State:** Filter *context* persists across pages via Sync Slicers; automatic UI toggle *visual state* sync across pages remains a documented future enhancement due to Power BI custom visual sandbox limits.
- **Multi-Mode Slicer Prototype:** Sandboxed iframe rendering restricted external dropdown overlays and required iterative debugging against cross-visual filter conflicts.
- **Attribution:** **Harshad Malgonde** — Business Intelligence & Custom Visual R&D Intern, AAITCS Pvt. Ltd. (9 June – 8 August 2025).
