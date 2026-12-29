# Case Study — Enterprise Telecom Serviceability & Penetration Dashboard (Anonymized)

> **NDA & Privacy Notice:** Client brand identifiers and original `.pbix` files are excluded. Screenshots below are cropped to the pure dashboard canvas (sample/simulated rollout dataset, zero client branding), and schema names use generic placeholders (`TelecomData.*`).

---

## 1. Context, SQL ETL & Business Problem

During a 9-week Business Intelligence & Custom Visual R&D internship at **AAITCS Pvt. Ltd.** (9 June – 8 August 2025), I was tasked with replicating and then enhancing a real-world enterprise telecom **Serviceability & Penetration Dashboard** (SQL Server / SSMS → Power Query ETL → Star-Schema Power BI model).

### Business Objectives
- Track **fiber/broadband passings, cabinet serviceability, and active data/voice take-rates** across geographic areas, network cabinets, and billing arrangements.
- Separate **goal surpluses** from **goal shortfalls** per area so executives immediately see where rollouts exceed or trail monthly targets.
- Prioritize **underpenetrated high-capacity areas** using a sortable `Opportunity Index` metric.
- Enable **dynamic Area vs. Time view switching** without duplicating static pages or losing slicer context.

### Delivery Timeline (from Verified Weekly Logs)
- **Week 2 (Days 8–12):** Connected Power BI Desktop to **SQL Server (SSMS)**, executed Power Query ETL, resolved cardinality and filter-flow challenges across fact/dimension tables, validated KPI cards and bullet-chart calculations (Day 11), and delivered the initial `.pbix` + formal assumption documentation **5 days ahead of the stated 10-day deadline**.
- **Week 3 (Days 15–19):** Presented dashboard to Solutions Architect, authored the Enhancement Proposal, designed and got approval for the UX wireframe (Days 16–17), implemented **bookmark-driven toggle navigation** and dynamic views, and received *"client-ready with minor layout changes"* feedback (Day 19).
- **Week 4 (Days 22–24):** Delivered multi-sample executive layout alternatives, revised color schema, and a dedicated **mobile-responsive layout**.

---

## 2. Approved UX Wireframe & Live Canvas Views

### Dashboard Views (Cropped Pure Canvas — Sample Rollout Dataset)

| Time View (`Area \| Time` Pill Toggle, `Opportunity Index`, Trend Icons ▲/●) | Area Comparison View (Target Overlap Bars & `Goal Status`) |
| :---: | :---: |
| ![Penetration Dashboard Time View](../assets/00d_penetration_dashboard_time_view.png) | ![Penetration Dashboard Area View](../assets/00e_penetration_dashboard_area_view.png) |

### Approved UX Wireframe Blueprint (Designed Day 16, Approved Day 17)

![Approved Penetration Dashboard Wireframe](../assets/00_penetration_dashboard_wireframe.png)

*Modular layout dividing the canvas into Header Filters (`Date`, `Area`, `Reporting Billing Arrangement`), 6 Top KPI Cards (including `Goal Status`), Middle 3-Panel Analytics Zone (`Serviceable & Active`, `Data Penetration`, `Goal Summary + Conditional Heatmap`), and Bottom Detail Zone (`Area → Cabinet` drill-down + sortable `Area Opportunity Table`).*

---

## 3. Star-Schema Data Model (`SQL Server → Power BI`)

```mermaid
erDiagram
    FactAreaPassingsPenetration {
        string PassingMonthAreaCabinetKey
        string PassingMonthArea
        date PassingDate
        string Area
        string Cabinet
        string ReportingBillingArrangement
        int TotalPassings
        int ServiceablePassings
        int ActiveDataServices
        int ActiveVoiceServices
    }
    DimCabinetReference {
        string ServiceableDateMonthAreaCabinetKey
        string Area
        string Cabinet
        int ConstructionPassingsCount
        date CompletionDateMonth
        string Presale
    }
    DimPassingsGoal {
        string PassingGoalMonthArea
        date GoalDate
        int PassingsGrowthCountGoal
        decimal PenetrationGoalPct
    }

    FactAreaPassingsPenetration }o--o{ DimCabinetReference : "PassingMonthAreaCabinetKey <-> ServiceableDateMonthAreaCabinetKey"
    DimPassingsGoal ||--o{ FactAreaPassingsPenetration : "PassingGoalMonthArea -> PassingMonthArea"
```

### Modeling Assumptions & Integrity Checks
- **Timeline Driver:** `PassingDate` (month/year) drives time filtering across all visuals; inconsistent multi-area serviceable dates display `"Multiple Date"` instead of a misleading single date.
- **Grain Control:** Assumes one monthly goal target per Area in `DimPassingsGoal` and unique `Area-Cabinet` identifiers in `DimCabinetReference` (explicitly audited against duplicate keys given the many-to-many cabinet key relationship).

---

## 4. Iterative 7-Page Dashboard Evolution & 10-Bookmark Architecture

Verified directly from the report layout metadata (`Report/Layout`), the deliverable evolved through **7 structured pages**, **10 named bookmarks**, **dynamic `actionButton` toggles**, **registered toggle-switch images**, **custom visuals**, a **report-page tooltip**, and a **dedicated mobile canvas**:

| Page | Visuals | Key Interactive & Analytical Components |
|---|---:|---|
| **1. Baseline Penetration Dashboard** | 11 | 4 KPI cards, 3 slicers (`Date`, `Report Billing Arrangement`, `Area`), **2 custom Bullet Chart visuals** (*Serviceable Passing Growth Goal by Area*, *Data Penetration Goal by Area* with target markers & variance states), *Area Passing Penetration* matrix (`Area → Cabinet`) |
| **2. Image-Toggle Variant (`Dashboard 0`)** | 19 | Registered **`Toggle_on` / `Toggle_off` image buttons** switching between `Area View 1` ↔ `Time view 1` bookmarks, `Opportunity Index` & `Goal Status` KPI cards, and `lineClusteredColumnComboChart` time-series (`Year → Quarter → Month → Day`) |
| **3. Per-Panel Dynamic Button Matrix (`Dashboard 1`)** | 23 | **6 independent `actionButton` controls wired to 6 bookmarks** allowing users to toggle *each* analytical panel independently between Geographic (`Area` bar) and Temporal (`Time` combo) views without resetting sibling panels |
| **4. Modern Button Slicer Variant (`Dashboard 2`)** | 20 | Power BI's **`advancedSlicerVisual`** (custom rectangle, accent bar, shadow/glow active states) + `Penetration Potential` KPI card + Area/Time bookmark buttons |
| **5. Report-Page Hover Tooltip (`Tooltip_GoalStatus`)** | 1 | Dynamic hover card displaying `Goal Status Message` on KPI/chart mouseover without cluttering the main canvas |
| **6–7. Executive Layout Alternatives** | 15 & 21 | Alternate color-scheme and hierarchy concepts including `Opportunity Index by Time` (`lineStackedColumnComboChart`) created for Solutions Architect / Senior Manager review |

### Independent 6-Button Bookmark State Design (`Dashboard 1`)

```mermaid
flowchart TB
    subgraph P1["Panel 1: Serviceable Passing Growth Goal"]
        B1A["Area View Serviceable<br/>(Clustered Bar)"] <-->|"actionButton Bookmark"| B1T["Time View Serviceable<br/>(Line + Clustered Column)"]
    end
    subgraph P2["Panel 2: Data Penetration Goal"]
        B2A["Area View Penetration<br/>(Clustered Bar)"] <-->|"actionButton Bookmark"| B2T["Time View Penetration<br/>(Line + Clustered Column)"]
    end
    subgraph P3["Panel 3: Penetration Potential Gap"]
        B3A["Area View Gap<br/>(Clustered Bar)"] <-->|"actionButton Bookmark"| B3T["Time View Gap<br/>(Line + Clustered Column)"]
    end
```

Registered toggle image assets used in the image-toggle variant (`Dashboard 0`):

| Active / Time View | Inactive / Area View |
| :---: | :---: |
| ![Toggle ON](../assets/00b_bookmark_toggle_on.png) | ![Toggle OFF](../assets/00c_bookmark_toggle_off.png) |

---

## 5. Dedicated Mobile Responsive Layout (`Report/MobileState`)

Configured for executive smartphone consumption (verified from `Report/MobileState` layout metadata):
- Converted desktop slicers into compact **`Dropdown` mode** (`orientation: 0D`) to preserve above-the-fold chart space.
- Tuned chart readability with explicit mobile category widths (`preferredCategoryWidth: 20D` on clustered bar charts, `50D` + `maxMarginFactor: 21L` on time-series combo charts).

---

## 6. DAX Measures Catalog

Full standalone DAX reference: **[dax/telecom_penetration_measures.dax](../dax/telecom_penetration_measures.dax)**

Highlights:
- **Cross-Grain Target Lookup:** `Data Penetration Goal %` and `Serviceable Passings Goal` mapped via **`TREATAS()`**.
- **Variance Separation:** Dedicated `Goal Surplus` and `Goal Shortfall` measures powering color-coded KPI cards and the Goal Status conditional-formatting heatmap.
- **Growth Prioritization:** `Opportunity Index = [Serviceable Passings] - [Active Data Services]` and `Service Penetration Gap`.
- **Contextual Tooltip:** `SWITCH(TRUE(), ...)` `Dynamic Goal Message` rendered inside `Tooltip_GoalStatus`.

---

## 7. Product Bridge: How This Dashboard Sparked 3 Custom SDK Visuals

Managing **10+ bookmarks** for simple view toggles—and hitting **Deneb record limits** (Day 31) while trying to build cleaner native toggle controls—directly triggered Weeks 5–9 of the internship:
1. **`toggle-button-slicer` (TypeScript + D3.js):** Started as a 2-Way toggle, upgraded to a **3-Way Toggle (`Left / All / Right`)** for an international client presentation (Day 50). Fixed page-navigation reset bugs (Day 52–56) and achieved cross-page filter persistence (Day 57).
2. **`bullet-chart` (TypeScript + D3.js):** Built to replace rigid default bars with configurable target markers, comparison values, and variance bands like those used on Page 1 of the Penetration Dashboard.
3. **`multi-mode-date-slicer` (TypeScript + D3.js, 8 modes):** Initiated as a high-priority client requirement (Day 39) covering `After`, `Before`, `Between`, `Relative Date`, `Relative Time`, `List`, `Dropdown`, and `Tiles`.

**Recognized Impact:** This end-to-end delivery (SQL ETL + dynamic Power BI UX + custom SDK R&D) earned direct praise from visiting US client stakeholders and led to a **full-time pre-placement offer on 29 July 2025**. *(Declined/deferred solely due to full-time MBA commitments until February.)*

---

## 8. Business Use Case & Client Decision Value

| Stakeholder | Core Question Answered | Dashboard Mechanism | Resulting Action |
|---|---|---|---|
| **Regional Sales & Marketing Leads** | *"Where do we have ready-to-sell fiber capacity with low subscriber uptake?"* | `Opportunity Index` (`Serviceable Passings − Active Data Services`) & `Service Penetration Gap` | Focus acquisition campaigns on high-opportunity, underpenetrated areas without additional network capex |
| **Rollout & Ops Managers** | *"Which markets are falling behind monthly passings/penetration targets?"* | `Goal Status`, `Goal Surplus / Shortfall`, `Data Penetration Trend` (`Increasing ▲` / `Neutral ●`), and `Under/Over Goal` flags | Trigger early interventions on underperforming regions before quarterly targets slip |
| **Network Engineers** | *"Is low penetration a construction delay or a commercial sales gap?"* | `Area → Cabinet` drill-down matrix comparing `Construction Passings`, `Serviceable Passings`, and `Data/Voice Penetration %` | Separate physical cabinet readiness bottlenecks from commercial conversion gaps |
| **Executive Leadership** | *"Are we gaining momentum month-over-month, and how do regions compare?"* | Independent `Area \| Time` dynamic bookmark toggles + `Tooltip_GoalStatus` hover card + responsive Mobile Layout | Self-serve executive reviews on desktop or mobile without waiting on ad-hoc analyst pulls |

---

## 9. Resume / CV & LinkedIn Showcase Bullets (Ready to Copy)

- **SQL-to-Power BI Star Schema & DAX:** Built an enterprise telecom Serviceability & Penetration Power BI dashboard from SQL Server (`SSMS`) via Power Query ETL and a 3-table star schema, authoring 15+ DAX measures (`TREATAS()` goal mapping, `Opportunity Index`, `Goal Surplus/Shortfall`, and `SWITCH()` hover tooltips) and delivering **5 days ahead of a 10-day deadline**.
- **Interactive Executive UX:** Engineered a 7-page iterative report architecture featuring **10 coordinated bookmarks**, **6 independent per-panel dynamic toggle buttons** (`Area` vs. `Time` views), conditional trend icons (`▲/●`), `advancedSlicerVisual` styling, and a dedicated **mobile-responsive layout** rated *"client-ready"* by senior leadership.
- **Business Decision Impact:** Enabled commercial and rollout teams to prioritize underpenetrated high-capacity areas (`Opportunity Index`), isolate cabinet-level activation bottlenecks (`Area → Cabinet` drill-down), and track goal variances in real time—earning US client recognition and a **full-time pre-placement offer**.
