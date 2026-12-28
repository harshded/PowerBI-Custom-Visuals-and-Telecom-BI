# Case Study — Enterprise Telecom Penetration Dashboard Redesign (Anonymized)

> **NDA & Privacy Notice:** Client identifiers, proprietary network metrics, billing metadata, and original `.pbix` screenshots are **strictly excluded**. Schema names below use generic placeholders (`TelecomData.*`) to showcase the **star-schema architecture, DAX KPI engineering, and UX redesign methodology** safely.

---

## 1. Context & Business Problem

During a Business Intelligence & Custom Visual R&D internship (AAITCS Pvt. Ltd., June–August 2025), an enterprise telecom client needed to track **fiber/broadband serviceability and subscriber penetration** across geographic areas and network cabinets.

The existing report faced four usability and analytical gaps:
- **Limited goal visibility:** Executives could not immediately separate goal *surpluses* from goal *shortfalls* per area.
- **No prioritization metric for growth:** Teams lacked a single sortable metric highlighting underpenetrated areas with high serviceable capacity.
- **Static cross-section:** Monthly penetration trends over time were hard to inspect alongside Area → Cabinet breakdowns.
- **Visual clutter:** Dense layouts slowed down slice-and-dice comparisons across billing arrangements, dates, and areas.

---

## 2. Star-Schema Data Model (SQL Server → Power BI)

The report connects three primary tables in a star-schema pattern (no new source tables were required for the enhancement phase):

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

---

## 3. Core & Enhancement DAX Measures Catalog

### Baseline Penetration & Target Measures
| Measure | Purpose / Logic |
|---|---|
| `Total Passings` | Sum of all passings regardless of serviceability |
| `Serviceable Passings` | Total passings currently ready for customer activation |
| `Active Data Services` | Total active broadband/data subscriptions |
| `Active Voice Services` | Total active voice subscriptions |
| `Serviceable Penetration %` | `Serviceable Passings / Total Passings` |
| `Data Penetration %` | `Active Data Services / Serviceable Passings` |
| `Voice Penetration %` | `Active Voice Services / Serviceable Passings` |
| `Data Penetration Goal %` | Target penetration % from `DimPassingsGoal`, mapped cleanly via `TREATAS()` |
| `Serviceable Passings Goal` | Target serviceable passings from `DimPassingsGoal` |
| `Get to Goal` | Gap between `Serviceable Passings Goal` and `Active Data Services` |

### Enhancement Proposal Measures (Business Opportunity & UX)
```dax
// Separates favorable variance from shortfall for dedicated KPI cards
Goal Surplus =
IF([Get to Goal] < 0, ABS([Get to Goal]), 0)

Goal Shortfall =
IF([Get to Goal] > 0, [Get to Goal], 0)

// Quantifies untapped serviceable capacity per area
Opportunity Index =
[Serviceable Passings] - [Active Data Services]

// Dynamic contextual message used in report-page tooltip (Tooltip_GoalStatus)
Dynamic Goal Message =
SWITCH(
    TRUE(),
    [Get to Goal] < 0, "Goal exceeded by " & FORMAT(ABS([Get to Goal]), "#,0") & " passings",
    [Get to Goal] > 0, FORMAT([Get to Goal], "#,0") & " passings needed to meet target",
    "On target"
)
```

---

## 4. Modular Layout & UX Redesign Blueprint

```text
+-------------------------------------------------------------------------+
| HEADER FILTERS:   [ Date ]   [ Area ]   [ Reporting Billing Arrangement ]|
+-------------------------------------------------------------------------+
| KPI CARDS: [Construction] [Total] [Serviceable] [Active Data] [Voice]   |
|            [Goal Status + Dynamic Tooltip_GoalStatus]                   |
+-----------------------+-------------------------+-----------------------+
| Serviceable & Active  | Data Penetration %      | Goal Status Summary   |
| by Area / Time Toggle | by Area / Time Toggle   | & Conditional Heatmap |
+-----------------------+-------------------------+-----------------------+
| Area Passing Penetration (Area -> Cabinet Hierarchy)                    |
+-------------------------------------------------------------------------+
| Sortable Area Opportunity Table (Opportunity Index, Over/Under, Trend)  |
+-------------------------------------------------------------------------+
```

- **Area ↔ Time View Toggles:** Bookmark-driven view switching across `Serviceable Passing Growth Goal` and `Data Penetration Goal` charts.
- **Goal Status Heatmap:** Conditional-formatting matrix (green = target exceeded, red = shortfall).
- **Report-Page Tooltip (`Tooltip_GoalStatus`):** Displays `Dynamic Goal Message` on hover without crowding the main canvas.

---

## 5. Key Modeling Assumptions & QA Checklist

- **Timeline Driver:** `PassingDate` (month/year) drives cross-filtering across all visuals; inconsistent multi-area serviceable dates return `"Multiple Date"` rather than misleading single dates.
- **Grain & Key Integrity:** Assumes one goal target per Area-Month in `DimPassingsGoal` and unique `Area-Cabinet` identifiers in `DimCabinetReference` (note: the many-to-many cabinet key join was explicitly documented and validated against duplicates).
- **Validation Steps Completed:** Reconciled goal totals against `DimPassingsGoal`, cross-checked `Opportunity Index` per area, tested filter responsiveness across Date/Area/Cabinet/Billing Arrangement, and verified sorting on Area Opportunity visuals.
- **Delivery Outcome:** Initial dashboard build delivered **5 days ahead of the stated 10-day deadline**, followed by a structured enhancement proposal and wireframe approved for implementation (5–6 business-day estimate).
