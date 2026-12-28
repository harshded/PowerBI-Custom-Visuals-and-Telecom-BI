/*
 *  Power BI Visual CLI
 *
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 *
 *  Permission is hereby granted, free of charge, to any person obtaining a copy
 *  of this software and associated documentation files (the ""Software""), to deal
 *  in the Software without restriction, including without limitation the rights
 *  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *  copies of the Software, and to permit persons to whom the Software is
 *  furnished to do so, subject to the following conditions:
 *
 *  The above copyright notice and this permission notice shall be included in
 *  all copies or substantial portions of the Software.
 *
 *  THE SOFTWARE IS PROVIDED *AS IS*, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 *  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 *  THE SOFTWARE.
 */
"use strict";

import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import ISelectionId = powerbi.visuals.ISelectionId;

import { VisualFormattingSettingsModel } from "./settings";

interface SlicerDataPoint {
  value: string;
  displayName: string;
  selectionId: ISelectionId;
  selected: boolean;
}

export class Visual implements IVisual {
  private target: HTMLElement;
  private slicerContainer: HTMLElement;
  private headerContainer: HTMLElement;
  private valuesContainer: HTMLElement;
  private formattingSettings: VisualFormattingSettingsModel;
  private formattingSettingsService: FormattingSettingsService;
  private selectionManager: ISelectionManager;
  private dataPoints: SlicerDataPoint[] = [];
  private host: powerbi.extensibility.visual.IVisualHost;
  private categoryColumn: powerbi.DataViewCategoryColumn;
  private isResizeOnlyUpdate: boolean = false;
  private lastSelectedDate: string | null = null;
  private previousSlicerStyle: string | null = null;
  private previousCategoryValuesHash: string | null = null;

  constructor(options: VisualConstructorOptions) {
    console.log("Visual constructor", options);
    this.formattingSettingsService = new FormattingSettingsService();
    this.selectionManager = options.host.createSelectionManager();
    this.host = options.host;
    this.target = options.element;

    // Ensure the target element is visible
    this.target.style.width = "100%";
    this.target.style.height = "100%";
    this.target.style.minHeight = "200px";
    this.target.style.overflow = "visible";

    // Create the main slicer container
    this.slicerContainer = document.createElement("div");
    this.slicerContainer.className = "slicer-container";

    // Add initial message for when no field is selected
    const initialMessage = document.createElement("div");
    initialMessage.textContent = "Add data fields to fields";
    initialMessage.style.padding = "20px";
    initialMessage.style.fontSize = "16px";
    initialMessage.style.color = "#666";
    initialMessage.style.textAlign = "center";
    initialMessage.style.backgroundColor = "transparent";
    initialMessage.style.border = "none";
    initialMessage.style.borderRadius = "4px";
    this.slicerContainer.appendChild(initialMessage);

    this.target.appendChild(this.slicerContainer);

    // Create header container
    this.headerContainer = document.createElement("div");
    this.headerContainer.className = "slicer-header";
    this.slicerContainer.appendChild(this.headerContainer);

    // Create values container
    this.valuesContainer = document.createElement("div");
    this.valuesContainer.className = "slicer-values";
    this.slicerContainer.appendChild(this.valuesContainer);
  }

  public update(options: VisualUpdateOptions) {
    console.log("Update called with options:", options);
    console.log("Update type:", options.type);

    try {
      // Store previous formatting settings to detect changes
      const previousSettings = this.formattingSettings;

      // Initialize formatting settings with proper error handling
      if (options.dataViews && options.dataViews[0]) {
        this.formattingSettings =
          this.formattingSettingsService.populateFormattingSettingsModel(
            VisualFormattingSettingsModel,
            options.dataViews[0]
          );
      } else {
        console.log("No dataViews available, using default settings");
        this.formattingSettings = new VisualFormattingSettingsModel();
      }

      console.log("Formatting settings loaded:", this.formattingSettings);
      console.log("DataView:", options.dataViews);

      // Check if this is a formatting-only update or resize
      const isFormattingUpdate =
        options.type &&
        (options.type & powerbi.VisualUpdateType.Style ||
          options.type & powerbi.VisualUpdateType.ViewMode ||
          options.type & powerbi.VisualUpdateType.ResizeEnd);

      const isResizeOnly =
        options.type &&
        (options.type & powerbi.VisualUpdateType.Resize ||
          options.type & powerbi.VisualUpdateType.ResizeEnd) &&
        !(options.type & powerbi.VisualUpdateType.Data);

      console.log("Update type flags:", {
        type: options.type,
        isFormattingUpdate,
        isResizeOnly,
        hasStyle: !!(options.type & powerbi.VisualUpdateType.Style),
        hasData: !!(options.type & powerbi.VisualUpdateType.Data),
        hasResize: !!(options.type & powerbi.VisualUpdateType.Resize),
      });

      // Store resize-only state for use in render methods
      this.isResizeOnlyUpdate = isResizeOnly;

      // Preserve existing selection state during resize-only updates
      const preservedSelections: { [key: string]: boolean } = {};
      if (isResizeOnly && this.dataPoints && this.dataPoints.length > 0) {
        console.log("Preserving selection state during resize");
        this.dataPoints.forEach((dp) => {
          if (dp.selected) {
            preservedSelections[dp.value] = true;
          }
        });

        // Note: Input values will be preserved automatically since we don't re-render during resize
        console.log(
          "Input values will be preserved automatically (no re-rendering)"
        );
      }

      // Process data if available (skip data recreation only during resize if data already exists)
      if (
        options.dataViews &&
        options.dataViews[0] &&
        options.dataViews[0].categorical
      ) {
        // Get the current slicer style

        const slicerStyleValue = this.formattingSettings?.slicerSettings?.style?.value?.value;
        const slicerStyle = slicerStyleValue != null ? String(slicerStyleValue) : "";
        // If the style has changed, clear dataPoints and set flag
        let styleJustChanged = false;
        // Compute a hash of the current category values (for dataView change detection)
        let currentCategoryValuesHash = null;
        const categorical = options.dataViews[0].categorical;
        if (categorical.categories && categorical.categories[0]) {
          const category = categorical.categories[0];
          currentCategoryValuesHash = JSON.stringify(category.values);
        }

        if (slicerStyle !== this.previousSlicerStyle) {
          this.dataPoints = [];
          styleJustChanged = true;
        }
        // Only update previousSlicerStyle after checking
        this.previousSlicerStyle = slicerStyle;

        // Only update previousCategoryValuesHash after checking
        this.previousCategoryValuesHash = currentCategoryValuesHash;
        if (!isResizeOnly || this.dataPoints.length === 0) {
    // Preserve which values were selected before any changes
    const prevSelectedValues = new Set<string>();
    if (this.dataPoints && this.dataPoints.length > 0) {
        this.dataPoints.forEach(dp => {
            if (dp.selected) {
                prevSelectedValues.add(dp.value);
            }
        });
    }

    // Process data if it exists
    if (categorical.categories && categorical.categories[0]) {
        const category = categorical.categories[0];
        this.categoryColumn = category;

        // Create a fresh array of data points for the UI
        const newDataPoints: SlicerDataPoint[] = [];
        for (let i = 0; i < category.values.length; i++) {
            const value = category.values[i];
            const displayName = value != null ? value.toString() : "";
            const selectionId = this.host
                .createSelectionIdBuilder()
                .withCategory(category, i)
                .createSelectionId();

            // Check against our saved list to restore selections after a style change
            const isSelected = prevSelectedValues.has(displayName);

            newDataPoints.push({
                value: displayName,
                displayName: displayName,
                selectionId: selectionId,
                selected: isSelected,
            });
        }

        // Replace the old dataPoints with the new, clean list
        this.dataPoints = newDataPoints;

        // Sort data points by date if they are dates
        this.dataPoints.sort((a, b) => {
            const dateA = new Date(a.displayName);
            const dateB = new Date(b.displayName);

            if (!isNaN(dateA.getTime()) && !isNaN(dateB.getTime())) {
                return dateA.getTime() - dateB.getTime();
            }

            // Fallback to string comparison
            return a.displayName.localeCompare(b.displayName);
        });
    }
}

       /* if (!isResizeOnly || this.dataPoints.length === 0) {
          // Only recreate data points if not a resize-only update or if no data exists
          // Only clear dataPoints if style changed, NOT if just dataView changed due to external filter
          if (!isResizeOnly && styleJustChanged) {
            this.dataPoints = [];
          }

          // --- Slicer selection logic: only update UI, never call select() here ---
          // Just preserve which values were selected, for UI only
          const prevSelectedValues = new Set<string>();
          if (this.dataPoints.length > 0) {
            this.dataPoints.forEach(dp => {
              if (dp.selected) prevSelectedValues.add(dp.value);
            });
          }

            // Use the already defined categorical above
          if (categorical.categories && categorical.categories[0]) {
            const category = categorical.categories[0];
            this.categoryColumn = category;
            // Only for UI: get current selectionIds for display
            const selectionIds = this.selectionManager.getSelectionIds();
            const isRangeStyle = slicerStyle === 'before' || slicerStyle === 'after' || slicerStyle === 'between';
            // Declare selectionIds and isRangeStyle at the very top so they are available throughout this block
            // Declare selectionIds and isRangeStyle at the top so they are available throughout this block


            // Create new dataPoints array for UI only
            const newDataPoints: SlicerDataPoint[] = [];
            for (let i = 0; i < category.values.length; i++) {
              const value = category.values[i];
              const displayName = value != null ? value.toString() : "";
              const selectionId = this.host
                .createSelectionIdBuilder()
                .withCategory(category, i)
                .createSelectionId();

              // Only for UI: mark as selected if in selectionIds or prevSelectedValues
              let isSelected = false;
              if (selectionIds.length > 0) {
                isSelected = selectionIds.some(sid => JSON.stringify(sid) === JSON.stringify(selectionId));
              } else if (prevSelectedValues.size > 0 && prevSelectedValues.has(displayName)) {
                isSelected = true;
              }

              newDataPoints.push({
                value: displayName,
                displayName: displayName,
                selectionId: selectionId,
                selected: isSelected,
              });
            }
            this.dataPoints = newDataPoints;

            // Never call selectionManager.select() here! Only update UI.
            // If all dataPoints are unselected, just show empty UI, do not clear or select([]) programmatically.

            console.log("Created data points:", this.dataPoints.length);

            // Sort data points by date if they are dates
            this.dataPoints.sort((a, b) => {
              const dateA = new Date(a.displayName);
              const dateB = new Date(b.displayName);

              if (!isNaN(dateA.getTime()) && !isNaN(dateB.getTime())) {
                return dateA.getTime() - dateB.getTime();
              }

              // Fallback to string comparison
              return a.displayName.localeCompare(b.displayName);
            });

            console.log(
              "Sorted data points:",
              this.dataPoints.map((dp) => dp.displayName)
            );

            // Get the current selections from Power BI's selectionManager

            // Create data points from the field data
            for (let i = 0; i < category.values.length; i++) {
              const value = category.values[i];
              const displayName = value != null ? value.toString() : "";

              const selectionId = this.host
                .createSelectionIdBuilder()
                .withCategory(category, i)
                .createSelectionId();

              // Fallback: Use JSON.stringify for deep comparison if no suitable method exists
              let isSelected = false;
              if (selectionIds.length > 0) {
                isSelected = selectionIds.some(sid => JSON.stringify(sid) === JSON.stringify(selectionId));
              } else if (prevSelectedValues.size > 0 && prevSelectedValues.has(displayName)) {
                // If no selectionIds (external filter), restore selection by value
                isSelected = true;
              }

              this.dataPoints.push({
                value: displayName,
                displayName: displayName,
                selectionId: selectionId,
                selected: isSelected, // Set the state correctly
              });
            }

            // Only clear dataPoints and filter to empty if not in a range style, and NOT if style just changed
            if (
              !styleJustChanged &&
              selectionIds &&
              selectionIds.length > 0 &&
              this.dataPoints.every(dp => !dp.selected)
            ) {
              if (!isRangeStyle) {
                this.dataPoints = [];
                // Explicitly select an empty array to filter all visuals to 'no data', matching native slicer behavior
                if (this.selectionManager && typeof this.selectionManager.select === 'function') {
                  this.selectionManager.select([]);
                }
              }
              // For range styles, do not clear dataPoints; always render the range UI
            }

            console.log("Created data points:", this.dataPoints.length);

            // Sort data points by date if they are dates
            this.dataPoints.sort((a, b) => {
              const dateA = new Date(a.displayName);
              const dateB = new Date(b.displayName);

              if (!isNaN(dateA.getTime()) && !isNaN(dateB.getTime())) {
                return dateA.getTime() - dateB.getTime();
              }

              // Fallback to string comparison
              return a.displayName.localeCompare(b.displayName);
            });

            console.log(
              "Sorted data points:",
              this.dataPoints.map((dp) => dp.displayName)
            );
          }
        }*/
      } else {
        console.log("No data available - will render empty state");
      }

      // Restore preserved selections for resize-only updates
      if (isResizeOnly && Object.keys(preservedSelections).length > 0) {
        console.log("Restoring preserved selections:", preservedSelections);
        this.dataPoints.forEach((dp) => {
          if (preservedSelections[dp.value]) {
            dp.selected = true;
            console.log("Restored selection for:", dp.value);
          }
        });

        // Immediately apply the restored selections to the selection manager
        const selectedIds = this.dataPoints
          .filter((dp) => dp.selected)
          .map((dp) => dp.selectionId);
        if (selectedIds.length > 0) {
          this.selectionManager.select(selectedIds, false);
          console.log(
            "Applied restored selections to selection manager:",
            selectedIds.length
          );
        }
      }

      console.log("Final data points count:", this.dataPoints.length);

      // Always call renderSlicer to ensure formatting changes are applied
      console.log(
        "Calling renderSlicer - isFormattingUpdate:",
        isFormattingUpdate,
        "isResizeOnly:",
        isResizeOnly
      );
      this.renderSlicer();

      // For resize-only updates, since we skip re-rendering, the input values and selections should remain intact
      if (isResizeOnly) {
        console.log(
          "Resize-only update completed - all state preserved automatically"
        );
      }
    } catch (error) {
      console.error("Error in update method:", error);
      // Show error state using safe DOM manipulation
      while (this.target.firstChild) {
        this.target.removeChild(this.target.firstChild);
      }

      const errorContainer = document.createElement("div");
      errorContainer.style.cssText =
        'padding: 20px; text-align: center; color: #d73502; font-family: "Segoe UI", sans-serif;';

      const errorIcon = document.createElement("div");
      errorIcon.style.cssText = "font-size: 18px; margin-bottom: 10px;";
      errorIcon.textContent = "⚠️ Error";

      const errorText = document.createElement("div");
      errorText.style.cssText = "font-size: 14px;";
      errorText.textContent = "An error occurred while updating the visual.";

      errorContainer.appendChild(errorIcon);
      errorContainer.appendChild(errorText);
      this.target.appendChild(errorContainer);
    }
  }

  private renderSlicer() {
    console.log(
      "renderSlicer called - isResizeOnlyUpdate:",
      this.isResizeOnlyUpdate
    );

    // For resize-only updates, only apply container styles and skip all rendering
    if (
      this.isResizeOnlyUpdate &&
      this.headerContainer &&
      this.valuesContainer
    ) {
      console.log(
        "Resize-only update: only applying container styles, no re-rendering"
      );
      this.applyContainerStyles();
      return;
    }

    console.log("Full render: clearing container and recreating");
    console.log(
      "slicerContainer children count before clear:",
      this.slicerContainer.childElementCount
    );

    // Clear the container only for non-resize updates
    while (this.slicerContainer.firstChild) {
      console.log("Removing child:", this.slicerContainer.firstChild);
      this.slicerContainer.removeChild(this.slicerContainer.firstChild);
    }

    console.log(
      "slicerContainer children count after clear:",
      this.slicerContainer.childElementCount
    );

    this.applyContainerStyles();

    // Always create header and values containers
    this.headerContainer = document.createElement("div");
    this.headerContainer.className = "slicer-header";
    this.slicerContainer.appendChild(this.headerContainer);

    this.valuesContainer = document.createElement("div");
    this.valuesContainer.className = "slicer-values";
    this.slicerContainer.appendChild(this.valuesContainer);

    this.renderHeader();
    this.renderValues();
  }

  private applyContainerStyles() {
    this.slicerContainer.style.display = "flex";
    this.slicerContainer.style.width = "100%";
    this.slicerContainer.style.height = "100%";
    this.slicerContainer.style.minHeight = "200px";
    this.slicerContainer.style.flexDirection = "column";
    this.slicerContainer.style.backgroundColor = "transparent";
    this.slicerContainer.style.borderRadius = "2px";
    this.slicerContainer.style.overflow = "visible"; // Allow dropdown to be visible
    this.slicerContainer.style.boxSizing = "border-box";
    this.slicerContainer.style.position = "relative";
    this.slicerContainer.className = "slicer-container vertical";
  }

  private renderHeader() {
    console.log("renderHeader called");

    const headerSettings = this.formattingSettings.slicerHeader;
    const slicerSettings = this.formattingSettings.slicerSettings;

    // Clear existing header content
    while (this.headerContainer.firstChild) {
      this.headerContainer.removeChild(this.headerContainer.firstChild);
    }

    // Always show a header for testing
    const headerTitle = document.createElement("div");
    headerTitle.className = "slicer-header-title";

    // Check if we should show any header content
    const hasCustomTitle =
      headerSettings.titleText.value &&
      headerSettings.titleText.value.trim() !== "";
    const shouldShowStyleName = headerSettings.showStyleName.value;
    const shouldShowHeader =
      headerSettings.show.value && (hasCustomTitle || shouldShowStyleName);

    if (shouldShowHeader) {
      // Build header text
      let headerText = "";

      // Add custom title first if provided
      if (hasCustomTitle) {
        headerText += headerSettings.titleText.value;
      }

      // Add style name after custom title if enabled
      if (shouldShowStyleName) {
        const currentStyle = slicerSettings.style.value.value as string;
        const styleDisplayName = this.getStyleDisplayName(currentStyle);

        if (headerText) {
          headerText += "  " + styleDisplayName; // Double space between title and style
        } else {
          headerText += styleDisplayName;
        }
      }

      headerTitle.textContent = headerText;

      // Apply basic styling
      headerTitle.style.fontFamily = headerSettings.fontFamily.value;
      headerTitle.style.fontSize = headerSettings.textSize.value + "px";
      headerTitle.style.color = headerSettings.fontColor.value.value;
      headerTitle.style.padding = "8px";
      headerTitle.style.fontWeight = headerSettings.bold.value
        ? "bold"
        : "normal";
      headerTitle.style.fontStyle = headerSettings.italic.value
        ? "italic"
        : "normal";
      headerTitle.style.textDecoration = headerSettings.underline.value
        ? "underline"
        : "none";

      // Apply background color only if showBackground is enabled
      if (headerSettings.showBackground.value) {
        headerTitle.style.backgroundColor =
          headerSettings.backgroundColor.value.value;
      } else {
        headerTitle.style.backgroundColor = "transparent";
      }

      this.headerContainer.appendChild(headerTitle);
    }
    // If header should not be shown, don't add anything to headerContainer
  }

  private getStyleDisplayName(style: string): string {
    switch (style) {
      case "before":
        return "Before";
      case "after":
        return "After";
      case "between":
        return "Between";
      case "list":
        return "List";
      case "dropdown":
        return "Dropdown";
      case "tiles":
        return "Tiles";
      case "relativeDate":
        return "Relative Date";
      case "relativeTime":
        return "Relative Time";
      default:
        return style.charAt(0).toUpperCase() + style.slice(1);
    }
  }

  private formatDisplayText(displayName: string): string {
    const slicerSettings = this.formattingSettings.slicerSettings;

    // If time slicer is disabled, try to format without time
    if (!slicerSettings.enableTimeSlicer.value) {
      const date = new Date(displayName);

      // Check if it's a valid date
      if (!isNaN(date.getTime())) {
        // Format based on granularity setting
        const granularity = slicerSettings.granularity.value.value;

        switch (granularity) {
          case "year":
            return date.getFullYear().toString();
          case "month":
            return date.toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
            });
          case "date":
          default:
            return date.toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            });
        }
      }
    } else {
      // Time slicer is enabled, format with time information
      const date = new Date(displayName);

      if (!isNaN(date.getTime())) {
        const granularity = slicerSettings.granularity.value.value;

        switch (granularity) {
          case "year":
            return date.getFullYear().toString();
          case "month":
            return date.toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
            });
          case "date":
          default:
            return date.toLocaleString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
        }
      }
    }

    // If it's not a valid date, return the original display name
    return displayName;
  }

  private formatDisplayTextForList(displayName: string): string {
    const slicerSettings = this.formattingSettings.slicerSettings;

    // For list style, always show full date format with day name
    const date = new Date(displayName);

    // Check if it's a valid date
    if (!isNaN(date.getTime())) {
      // Format based on granularity setting but with full format for list
      const granularity = slicerSettings.granularity.value.value;

      switch (granularity) {
        case "year":
          return date.getFullYear().toString();
        case "month":
          return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
          });
        case "date":
        default:
          // Full format with day name for list style
          if (slicerSettings.enableTimeSlicer.value) {
            return date.toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });
          } else {
            return date.toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "2-digit",
            });
          }
      }
    }

    // If it's not a valid date, return the original display name
    return displayName;
  }

  private renderValues() {
    console.log(
      "renderValues called - dataPoints:",
      this.dataPoints?.length || 0
    );
    console.log("valuesContainer exists:", !!this.valuesContainer);

    const slicerSettings = this.formattingSettings.slicerSettings;
    const style = slicerSettings.style.value.value;

    console.log("Current style:", style);

    // Clear existing values
    if (this.valuesContainer) {
      while (this.valuesContainer.firstChild) {
        this.valuesContainer.removeChild(this.valuesContainer.firstChild);
      }
    }

    this.valuesContainer.style.display = "flex";
    this.valuesContainer.style.flexDirection = "column";
    this.valuesContainer.style.overflowY = "auto";
    this.valuesContainer.style.flex = "1";
    this.valuesContainer.style.position = "relative";
    this.valuesContainer.style.zIndex = "1";

    // Always render the UI for all styles, never show empty state
    if (style === "before" || style === "after") {
      this.renderRangeStyle(style as string);
      return;
    } else if (style === "between") {
      this.renderBetweenStyle();
      return;
    } else if (style === "list") {
      this.renderListStyle();
      return;
    } else if (style === "dropdown") {
      this.renderDropdownStyle();
      return;
    } else if (style === "tiles") {
      this.renderTilesStyle();
      return;
    } else if (style === "relativeDate") {
      this.renderRelativeDateStyle();
      return;
    } else if (style === "relativeTime") {
      this.renderRelativeTimeStyle();
      return;
    } else {
      // Default to list style
      this.renderListStyle();
      return;
    }
  }

  private renderRangeStyle(style: string) {
    const container = document.createElement("div");
    container.className = "slicer-range-container";
    container.style.padding = "8px";
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.height = "100%";

    // Create date range UI similar to screenshot
    const dateRangeContainer = document.createElement("div");
    dateRangeContainer.className = "date-range-container";
    dateRangeContainer.style.display = "flex";
    dateRangeContainer.style.flexDirection = "column";
    dateRangeContainer.style.gap = "8px";
    dateRangeContainer.style.padding = "8px";
    dateRangeContainer.style.borderRadius = "2px";

    // Apply background color only if showBackground is enabled
    const valuesSettings = this.formattingSettings.values;
    if (valuesSettings.showBackground.value) {
      dateRangeContainer.style.backgroundColor =
        valuesSettings.background.value.value;
    } else {
      dateRangeContainer.style.backgroundColor = "transparent";
    }

    // Create date input based on style
    const dateInputContainer = document.createElement("div");
    dateInputContainer.style.display = "flex";
    dateInputContainer.style.alignItems = "center";
    dateInputContainer.style.gap = "8px";

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.style.border = "1px solid #ccc";
    dateInput.style.borderRadius = "2px";
    dateInput.style.padding = "4px";
    dateInput.style.fontSize = valuesSettings.textSize.value + "px";
    dateInput.style.fontFamily = valuesSettings.fontFamily.value;
    dateInput.style.color = valuesSettings.fontColor.value.value;
    dateInput.style.fontWeight = valuesSettings.bold.value ? "bold" : "normal";
    dateInput.style.fontStyle = valuesSettings.italic.value
      ? "italic"
      : "normal";
    dateInput.style.textDecoration = valuesSettings.underline.value
      ? "underline"
      : "none";
    dateInput.style.width = "120px";

    // Restrict date input to available data range
    if (dateInput && this.dataPoints && this.dataPoints.length > 0) {
      // Helper to extract ISO date (YYYY-MM-DD) from data string
      function extractIsoDate(str: string): string | null {
        // If already in YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
        // If in DD-MM-YYYY or D-M-YYYY
        const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (dmy) {
          const d = dmy[1].padStart(2, '0');
          const m = dmy[2].padStart(2, '0');
          const y = dmy[3];
          return `${y}-${m}-${d}`;
        }
        // If in MM/DD/YYYY or M/D/YYYY
        const mdy = str.match(/^(\d{1,2})[\/](\d{1,2})[\/](\d{4})$/);
        if (mdy) {
          const m = mdy[1].padStart(2, '0');
          const d = mdy[2].padStart(2, '0');
          const y = mdy[3];
          return `${y}-${m}-${d}`;
        }
        // Fallback: try to extract YYYY-MM-DD from string (avoid Date object to prevent timezone issues)
        const isoMatch = str.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
          return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
        }
        // As a last resort, use Date but adjust for timezone offset
        const d = new Date(str);
        if (!isNaN(d.getTime())) {
          // Get local date parts to avoid UTC offset
          const year = d.getFullYear();
          const month = (d.getMonth() + 1).toString().padStart(2, '0');
          const day = d.getDate().toString().padStart(2, '0');
          return `${year}-${month}-${day}`;
        }
        return null;
      }

      // Get all valid ISO dates from dataPoints
      const isoDates = Array.from(new Set(
        this.dataPoints
          .map(dp => extractIsoDate(dp.displayName))
          .filter((d): d is string => !!d)
      ));
      isoDates.sort();
      const minDateIso = isoDates[0];
      const maxDateIso = isoDates[isoDates.length - 1];
      // Set min/max for the native input
      if (minDateIso) dateInput.min = minDateIso;
      if (maxDateIso) dateInput.max = maxDateIso;
      dateInput.addEventListener('keydown', e => e.preventDefault());

      // Only allow selection of available dates (disable unavailable dates via logic)
      const availableDateSet = new Set(isoDates);

      dateInput.addEventListener('change', (e) => {
        const selected = dateInput.value;
        if (!availableDateSet.has(selected)) {
          // If unavailable, revert to closest available date (maxDate if after, minDate if before)
          let fallback = maxDateIso;
          if (selected < minDateIso) fallback = minDateIso;
          dateInput.value = fallback || '';
        }
      });

      // Set the input value to the correct ISO date for the native input
      let defaultIsoDate = '';
      if (this.dataPoints.length > 0 && !this.isResizeOnlyUpdate) {
        let defaultDataPoint;
        if (style === "before") {
          defaultDataPoint = this.dataPoints[this.dataPoints.length - 1];
        } else {
          defaultDataPoint = this.dataPoints[0];
        }
        const iso = extractIsoDate(defaultDataPoint.displayName);
        if (iso) {
          dateInput.value = iso;
          defaultIsoDate = iso;
        }
      }
      // Do not show any display label next to the date input
    }

    // Set default date from data if available (but not during resize-only updates)
    if (this.dataPoints.length > 0 && !this.isResizeOnlyUpdate) {
      let defaultDataPoint;
      if (style === "before") {
        // For "before", start with the last date (latest)
        defaultDataPoint = this.dataPoints[this.dataPoints.length - 1];
      } else {
        // For "after", start with the first date (earliest)
        defaultDataPoint = this.dataPoints[0];
      }

      if (this.isValidDate(defaultDataPoint.displayName)) {
        const formattedDate = this.formatDateForInput(
          defaultDataPoint.displayName
        );
        if (formattedDate) {
          dateInput.value = formattedDate;
          console.log("Set default date:", formattedDate);

          // Don't auto-trigger filtering during render - only set the default value
          // Filtering will be applied when user interacts with the input
        }
      }
    } else if (this.isResizeOnlyUpdate) {
      console.log("Skipping default date setting during resize-only update");
    } else {
      console.log("No data points available for default date");
      // Set a default date even if no data is available
      const today = new Date();
      const formattedToday = this.formatDateForInput(today.toISOString());
      dateInput.value = formattedToday;
      console.log("Set today as default date:", formattedToday);
    }

    // Create time input if time slicer is enabled
    let timeInput: HTMLInputElement | null = null;
    if (this.formattingSettings.slicerSettings.enableTimeSlicer.value) {
      timeInput = document.createElement("input");
      timeInput.type = "time";
      timeInput.style.border = "1px solid #ccc";
      timeInput.style.borderRadius = "2px";
      timeInput.style.padding = "4px";
      timeInput.style.fontSize = valuesSettings.textSize.value + "px";
      timeInput.style.fontFamily = valuesSettings.fontFamily.value;
      timeInput.style.color = valuesSettings.fontColor.value.value;
      timeInput.style.fontWeight = valuesSettings.bold.value
        ? "bold"
        : "normal";
      timeInput.style.fontStyle = valuesSettings.italic.value
        ? "italic"
        : "normal";
      timeInput.style.textDecoration = valuesSettings.underline.value
        ? "underline"
        : "none";
      timeInput.style.width = "80px";
      timeInput.style.marginLeft = "8px";

      // Set default time from settings
      const timeValue = this.formattingSettings.slicerSettings.timeValue.value;
      if (timeValue && this.isValidTime(timeValue)) {
        timeInput.value = timeValue;
      }

      // Add event listener to update settings when time changes
      timeInput.addEventListener("change", () => {
        this.formattingSettings.slicerSettings.timeValue.value =
          timeInput.value;

        // Re-trigger filtering with current date and new time
        const selectedDate = dateInput.value;
        const style = this.formattingSettings.slicerSettings.style.value
          .value as string;
        if (selectedDate) {
          this.handleDateSelection(selectedDate, style);
        }
      });
    }

    // Add calendar icon conditionally
    if (this.formattingSettings.slicerSettings.showCalendarIcon.value) {
      const calendarIcon = document.createElement("div");
      calendarIcon.textContent = "📅";
      calendarIcon.style.fontSize = "14px";
      calendarIcon.style.cursor = "pointer";
      calendarIcon.addEventListener("click", () => {
        dateInput.focus();
        if (dateInput.showPicker) {
          dateInput.showPicker();
        }
      });
      dateInputContainer.appendChild(calendarIcon);
    }

    dateInputContainer.appendChild(dateInput);

    // Add event listener to date input for filtering
    dateInput.addEventListener("change", () => {
      const selectedDate = dateInput.value;
      const style = this.formattingSettings.slicerSettings.style.value
        .value as string;
      console.log("Date input changed:", selectedDate, "Style:", style);
      if (selectedDate) {
        this.handleDateSelection(selectedDate, style);

        // Update slider position to match the selected date
        if (sliderSettings.show.value && sliderHandle) {
          this.updateSliderPosition(selectedDate, sliderHandle);
        }
      }
    });

    // Add time input if enabled
    if (timeInput) {
      dateInputContainer.appendChild(timeInput);
    }

    // Create slider variables
    const sliderSettings = this.formattingSettings.slider;
    let sliderContainer: HTMLDivElement;
    let sliderHandle: HTMLDivElement;
    let activeTrack: HTMLDivElement;

    // Create slider (only if show is enabled)
    if (sliderSettings.show.value) {
      sliderContainer = document.createElement("div");
      sliderContainer.style.position = "relative";
      sliderContainer.style.height = "20px";
      sliderContainer.style.backgroundColor =
        sliderSettings.background.value.value;
      sliderContainer.style.borderRadius = "10px";
      sliderContainer.style.margin = "8px 0";
      sliderContainer.style.width = sliderSettings.trackWidth.value + "%";

      const sliderTrack = document.createElement("div");
      sliderTrack.style.position = "absolute";
      sliderTrack.style.top = "50%";
      sliderTrack.style.left = "0";
      sliderTrack.style.right = "0";
      sliderTrack.style.height = sliderSettings.trackHeight.value + "px";
      sliderTrack.style.backgroundColor = sliderSettings.background.value.value;
      sliderTrack.style.transform = "translateY(-50%)";
      sliderTrack.style.borderRadius = "2px";

      // Create active track (portion that shows progress)
      activeTrack = document.createElement("div");
      activeTrack.style.position = "absolute";
      activeTrack.style.top = "0";
      activeTrack.style.left = "0";
      activeTrack.style.height = "100%";
      activeTrack.style.backgroundColor =
        sliderSettings.activeTrackColor.value.value;
      activeTrack.style.borderRadius = "2px";
      activeTrack.style.width = "0%";
      sliderTrack.appendChild(activeTrack);

      sliderHandle = document.createElement("div");
      sliderHandle.style.position = "absolute";
      sliderHandle.style.top = "50%";
      sliderHandle.style.left = style === "before" ? "100%" : "0%";
      sliderHandle.style.width = sliderSettings.handleSize.value + "px";
      sliderHandle.style.height = sliderSettings.handleSize.value + "px";
      sliderHandle.style.backgroundColor = sliderSettings.color.value.value;

      // Apply handle shape
      switch (sliderSettings.handleShape.value.value) {
        case "circle":
          sliderHandle.style.borderRadius = "50%";
          break;
        case "square":
          sliderHandle.style.borderRadius = "0";
          break;
        case "diamond":
          sliderHandle.style.borderRadius = "0";
          sliderHandle.style.transform = "translate(-50%, -50%) rotate(45deg)";
          break;
        default:
          sliderHandle.style.borderRadius = "50%";
      }

      if (sliderSettings.handleShape.value.value !== "diamond") {
        sliderHandle.style.transform = "translate(-50%, -50%)";
      }

      sliderHandle.style.cursor = "pointer";
      sliderHandle.style.border = "2px solid #fff";
      sliderHandle.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";

      // Add slider interaction
      let isDragging = false;
      sliderHandle.addEventListener("mousedown", (e) => {
        isDragging = true;
        e.preventDefault();
      });

      document.addEventListener("mousemove", (e) => {
        if (!isDragging) return;

        const rect = sliderContainer.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
        sliderHandle.style.left = percentage + "%";

        // Update active track width
        if (style === "before") {
          activeTrack.style.width = percentage + "%";
        } else {
          activeTrack.style.left = percentage + "%";
          activeTrack.style.width = 100 - percentage + "%";
        }

        // Update date based on slider position
        this.updateDateFromSlider(percentage, dateInput);
      });

      document.addEventListener("mouseup", () => {
        if (isDragging) {
          isDragging = false;
          // Trigger selection when drag ends
          const selectedDate = dateInput.value;
          if (selectedDate) {
            this.handleDateSelection(selectedDate, style);
          }
        }
      });

      // Add click on slider track to jump to position
      sliderContainer.addEventListener("click", (e) => {
        if (
          e.target === sliderContainer ||
          e.target === sliderTrack ||
          e.target === activeTrack
        ) {
          const rect = sliderContainer.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
          sliderHandle.style.left = percentage + "%";

          // Update active track width
          if (style === "before") {
            activeTrack.style.width = percentage + "%";
          } else {
            activeTrack.style.left = percentage + "%";
            activeTrack.style.width = 100 - percentage + "%";
          }

          this.updateDateFromSlider(percentage, dateInput);

          // Trigger selection immediately on click
          const selectedDate = dateInput.value;
          if (selectedDate) {
            this.handleDateSelection(selectedDate, style);
          }
        }
      });

      sliderContainer.appendChild(sliderTrack);
      sliderContainer.appendChild(sliderHandle);
    }

    dateRangeContainer.appendChild(dateInputContainer);
    if (sliderSettings.show.value) {
      dateRangeContainer.appendChild(sliderContainer);
    }

    container.appendChild(dateRangeContainer);
    this.valuesContainer.appendChild(container);
  }

  private renderBetweenStyle() {
    const container = document.createElement("div");
    container.className = "slicer-between-container";
    container.style.padding = "8px";
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "8px";

    const valuesSettings = this.formattingSettings.values;

    // Create date range container
    const dateRangeContainer = document.createElement("div");
    dateRangeContainer.style.display = "flex";
    dateRangeContainer.style.flexDirection = "column";
    dateRangeContainer.style.gap = "8px";
    dateRangeContainer.style.padding = "8px";
    dateRangeContainer.style.borderRadius = "2px";

    if (valuesSettings.showBackground.value) {
      dateRangeContainer.style.backgroundColor =
        valuesSettings.background.value.value;
    } else {
      dateRangeContainer.style.backgroundColor = "transparent";
    }

    // From date
    const fromContainer = document.createElement("div");
    fromContainer.style.display = "flex";
    fromContainer.style.alignItems = "center";
    fromContainer.style.gap = "8px";

    const fromLabel = document.createElement("span");
    fromLabel.textContent = "From:";
    fromLabel.style.minWidth = "50px";
    fromLabel.style.fontSize = valuesSettings.textSize.value + "px";
    fromLabel.style.fontFamily = valuesSettings.fontFamily.value;
    fromLabel.style.color = valuesSettings.fontColor.value.value;

    const fromDateInput = document.createElement("input");
    fromDateInput.type = "date";
    fromDateInput.style.border = "1px solid #ccc";
    fromDateInput.style.borderRadius = "2px";
    fromDateInput.style.padding = "4px";
    fromDateInput.style.fontSize = valuesSettings.textSize.value + "px";
    fromDateInput.style.fontFamily = valuesSettings.fontFamily.value;
    fromDateInput.style.color = valuesSettings.fontColor.value.value;

    fromContainer.appendChild(fromLabel);
    fromContainer.appendChild(fromDateInput);

    // To date
    const toContainer = document.createElement("div");
    toContainer.style.display = "flex";
    toContainer.style.alignItems = "center";
    toContainer.style.gap = "8px";

    const toLabel = document.createElement("span");
    toLabel.textContent = "To:";
    toLabel.style.minWidth = "50px";
    toLabel.style.fontSize = valuesSettings.textSize.value + "px";
    toLabel.style.fontFamily = valuesSettings.fontFamily.value;
    toLabel.style.color = valuesSettings.fontColor.value.value;

    const toDateInput = document.createElement("input");
    toDateInput.type = "date";
    toDateInput.style.border = "1px solid #ccc";
    toDateInput.style.borderRadius = "2px";
    toDateInput.style.padding = "4px";
    toDateInput.style.fontSize = valuesSettings.textSize.value + "px";
    toDateInput.style.fontFamily = valuesSettings.fontFamily.value;
    toDateInput.style.color = valuesSettings.fontColor.value.value;

    toContainer.appendChild(toLabel);
    toContainer.appendChild(toDateInput);

    // Restrict from/to date inputs to available data range
    if (fromDateInput && toDateInput && this.dataPoints && this.dataPoints.length > 0) {
      this.dataPoints.sort((a, b) => new Date(a.displayName).getTime() - new Date(b.displayName).getTime());
      const minDate = new Date(this.dataPoints[0].displayName);
      const maxDate = new Date(this.dataPoints[this.dataPoints.length - 1].displayName);
      fromDateInput.min = minDate.toISOString().slice(0, 10);
      fromDateInput.max = maxDate.toISOString().slice(0, 10);
      toDateInput.min = minDate.toISOString().slice(0, 10);
      toDateInput.max = maxDate.toISOString().slice(0, 10);
      fromDateInput.addEventListener('keydown', e => e.preventDefault());
      toDateInput.addEventListener('keydown', e => e.preventDefault());
    }

    // Set default dates (but not during resize-only updates)
    if (this.dataPoints.length > 0 && !this.isResizeOnlyUpdate) {
      const firstDate = this.formatDateForInput(this.dataPoints[0].displayName);
      const lastDate = this.formatDateForInput(this.dataPoints[this.dataPoints.length - 1].displayName);
      fromDateInput.value = firstDate;
      toDateInput.value = lastDate;
    } else if (this.isResizeOnlyUpdate) {
      console.log("Skipping default dates setting during resize-only update");
    }

    // Add event listeners
    const handleDateRangeChange = () => {
      const fromDate = fromDateInput.value;
      const toDate = toDateInput.value;
      if (fromDate && toDate) {
        this.handleDateRangeSelection(fromDate, toDate);
      }
    };

    fromDateInput.addEventListener("change", handleDateRangeChange);
    toDateInput.addEventListener("change", handleDateRangeChange);

    // Create dual-handle slider (only if show is enabled)
    const sliderSettings = this.formattingSettings.slider;
    if (sliderSettings.show.value) {
      const sliderContainer = document.createElement("div");
      sliderContainer.style.position = "relative";
      sliderContainer.style.height = "20px";
      sliderContainer.style.backgroundColor =
        sliderSettings.background.value.value;
      sliderContainer.style.borderRadius = "10px";
      sliderContainer.style.margin = "8px 0";
      sliderContainer.style.width = sliderSettings.trackWidth.value + "%";

      const sliderTrack = document.createElement("div");
      sliderTrack.style.position = "absolute";
      sliderTrack.style.top = "50%";
      sliderTrack.style.left = "0";
      sliderTrack.style.right = "0";
      sliderTrack.style.height = sliderSettings.trackHeight.value + "px";
      sliderTrack.style.backgroundColor = sliderSettings.background.value.value;
      sliderTrack.style.transform = "translateY(-50%)";
      sliderTrack.style.borderRadius = "2px";

      // Create active track between the two handles
      const activeTrack = document.createElement("div");
      activeTrack.style.position = "absolute";
      activeTrack.style.top = "0";
      activeTrack.style.height = "100%";
      activeTrack.style.backgroundColor =
        sliderSettings.activeTrackColor.value.value;
      activeTrack.style.borderRadius = "2px";
      sliderTrack.appendChild(activeTrack);

      // Create first handle (from date)
      const fromHandle = document.createElement("div");
      fromHandle.style.position = "absolute";
      fromHandle.style.top = "50%";
      fromHandle.style.left = "0%";
      fromHandle.style.width = sliderSettings.handleSize.value + "px";
      fromHandle.style.height = sliderSettings.handleSize.value + "px";
      fromHandle.style.backgroundColor = sliderSettings.color.value.value;
      fromHandle.style.cursor = "pointer";
      fromHandle.style.border = "2px solid #fff";
      fromHandle.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
      fromHandle.style.zIndex = "2";

      // Create second handle (to date)
      const toHandle = document.createElement("div");
      toHandle.style.position = "absolute";
      toHandle.style.top = "50%";
      toHandle.style.left = "100%";
      toHandle.style.width = sliderSettings.handleSize.value + "px";
      toHandle.style.height = sliderSettings.handleSize.value + "px";
      toHandle.style.backgroundColor = sliderSettings.color.value.value;
      toHandle.style.cursor = "pointer";
      toHandle.style.border = "2px solid #fff";
      toHandle.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
      toHandle.style.zIndex = "2";

      // Apply handle shape to both handles
      const applyHandleShape = (handle: HTMLElement) => {
        switch (sliderSettings.handleShape.value.value) {
          case "circle":
            handle.style.borderRadius = "50%";
            break;
          case "square":
            handle.style.borderRadius = "0";
            break;
          case "diamond":
            handle.style.borderRadius = "0";
            handle.style.transform = "translate(-50%, -50%) rotate(45deg)";
            break;
          default:
            handle.style.borderRadius = "50%";
        }

        if (sliderSettings.handleShape.value.value !== "diamond") {
          handle.style.transform = "translate(-50%, -50%)";
        }
      };

      applyHandleShape(fromHandle);
      applyHandleShape(toHandle);

      // Update active track position and width
      const updateActiveTrack = () => {
        const fromPos = parseFloat(fromHandle.style.left);
        const toPos = parseFloat(toHandle.style.left);
        const leftPos = Math.min(fromPos, toPos);
        const rightPos = Math.max(fromPos, toPos);

        activeTrack.style.left = leftPos + "%";
        activeTrack.style.width = rightPos - leftPos + "%";
      };

      // Update date inputs based on slider positions
      const updateDatesFromSlider = () => {
        const fromPos = parseFloat(fromHandle.style.left);
        const toPos = parseFloat(toHandle.style.left);

        if (this.dataPoints.length > 0) {
          const firstDate = new Date(this.dataPoints[0].displayName);
          const lastDate = new Date(
            this.dataPoints[this.dataPoints.length - 1].displayName
          );

          if (!isNaN(firstDate.getTime()) && !isNaN(lastDate.getTime())) {
            const totalTimeSpan = lastDate.getTime() - firstDate.getTime();

            const fromTime =
              firstDate.getTime() + totalTimeSpan * (fromPos / 100);
            const toTime = firstDate.getTime() + totalTimeSpan * (toPos / 100);

            const fromDate = new Date(fromTime);
            const toDate = new Date(toTime);

            fromDateInput.value = this.formatDateForInput(
              fromDate.toISOString()
            );
            toDateInput.value = this.formatDateForInput(toDate.toISOString());

            handleDateRangeChange();
          }
        }
      };

      // Add drag functionality for from handle
      let isDraggingFrom = false;
      fromHandle.addEventListener("mousedown", (e) => {
        isDraggingFrom = true;
        e.preventDefault();
      });

      // Add drag functionality for to handle
      let isDraggingTo = false;
      toHandle.addEventListener("mousedown", (e) => {
        isDraggingTo = true;
        e.preventDefault();
      });

      // Mouse move handler
      document.addEventListener("mousemove", (e) => {
        if (!isDraggingFrom && !isDraggingTo) return;

        const rect = sliderContainer.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));

        if (isDraggingFrom) {
          const toPos = parseFloat(toHandle.style.left);
          const newFromPos = Math.min(percentage, toPos); // Can't go past the to handle
          fromHandle.style.left = newFromPos + "%";
        } else if (isDraggingTo) {
          const fromPos = parseFloat(fromHandle.style.left);
          const newToPos = Math.max(percentage, fromPos); // Can't go before the from handle
          toHandle.style.left = newToPos + "%";
        }

        updateActiveTrack();
        updateDatesFromSlider();
      });

      // Mouse up handler
      document.addEventListener("mouseup", () => {
        if (isDraggingFrom || isDraggingTo) {
          isDraggingFrom = false;
          isDraggingTo = false;
          handleDateRangeChange();
        }
      });

      // Initialize slider positions based on current dates
      if (fromDateInput.value && toDateInput.value) {
        const fromDate = new Date(fromDateInput.value);
        const toDate = new Date(toDateInput.value);

        if (this.dataPoints.length > 0) {
          const firstDate = new Date(this.dataPoints[0].displayName);
          const lastDate = new Date(
            this.dataPoints[this.dataPoints.length - 1].displayName
          );

          if (
            !isNaN(firstDate.getTime()) &&
            !isNaN(lastDate.getTime()) &&
            !isNaN(fromDate.getTime()) &&
            !isNaN(toDate.getTime())
          ) {
            const totalTimeSpan = lastDate.getTime() - firstDate.getTime();

            if (totalTimeSpan > 0) {
              const fromPercent =
                ((fromDate.getTime() - firstDate.getTime()) / totalTimeSpan) *
                100;
              const toPercent =
                ((toDate.getTime() - firstDate.getTime()) / totalTimeSpan) *
                100;

              fromHandle.style.left =
                Math.max(0, Math.min(100, fromPercent)) + "%";
              toHandle.style.left = Math.max(0, Math.min(100, toPercent)) + "%";

              updateActiveTrack();
            }
          }
        }
      }

      sliderContainer.appendChild(sliderTrack);
      sliderContainer.appendChild(fromHandle);
      sliderContainer.appendChild(toHandle);
      dateRangeContainer.appendChild(sliderContainer);
    }

    dateRangeContainer.appendChild(fromContainer);
    dateRangeContainer.appendChild(toContainer);
    container.appendChild(dateRangeContainer);
    this.valuesContainer.appendChild(container);

    // Don't auto-trigger initial selection - let user interact with inputs
    // Filtering will be applied when user changes date inputs
    console.log(
      "Between style rendered - waiting for user interaction to apply filters"
    );
  }

  private renderListStyle() {
    // Traditional list style with checkboxes
    const selectionSettings = this.formattingSettings.selection;

    // Add "Select All" option if enabled
    if (selectionSettings.showSelectAll.value) {
      this.createSelectAllItem();
    }

    this.dataPoints.forEach((dataPoint) => {
      const formattedText = this.formatDisplayTextForList(
        dataPoint.displayName
      );
      this.createValueItemWithCheckbox(formattedText, dataPoint);
    });

    // Remove the problematic wheel event handler that interferes with scrolling
    // Normal scrolling behavior will now work as expected
  }

  private renderDropdownStyle() {
    console.log("renderDropdownStyle called - Dropdown implementation active");

    const container = document.createElement("div");
    container.style.padding = "8px 20px"; // Add left/right padding for centering
    container.style.position = "relative";
    container.style.width = "100%";
    container.style.height = "fit-content";
    container.style.boxSizing = "border-box"; // Include padding in width calculation

    const valuesSettings = this.formattingSettings.values;
    const selectionSettings = this.formattingSettings.selection;

    console.log("Padding setting value:", valuesSettings.padding.value);

    // Create dropdown button
    const dropdownButton = document.createElement("div");
    dropdownButton.className = "dropdown-button";
    dropdownButton.style.width = "100%";
    dropdownButton.style.padding = valuesSettings.padding.value + "px";
    dropdownButton.style.border = "1px solid #ccc"; // Normal gray border
    dropdownButton.style.borderRadius = "4px";
    dropdownButton.style.backgroundColor = "#ffffff";
    dropdownButton.style.cursor = "pointer";
    dropdownButton.style.userSelect = "none";
    dropdownButton.style.fontSize = valuesSettings.textSize.value + "px";
    dropdownButton.style.fontFamily = valuesSettings.fontFamily.value;
    dropdownButton.style.color = valuesSettings.fontColor.value.value;
    dropdownButton.style.display = "flex";
    dropdownButton.style.justifyContent = "space-between";
    dropdownButton.style.alignItems = "center";
    dropdownButton.style.position = "relative";
    dropdownButton.style.minHeight = "32px"; // Standard height
    dropdownButton.style.boxSizing = "border-box";

    // Count selected items
    const selectedCount = this.dataPoints.filter((dp) => dp.selected).length;
    const totalCount = this.dataPoints.length;

    // Set button text based on selection
    let buttonText = "Select dates...";
    if (selectedCount === 0) {
      buttonText = "Select dates...";
    } else if (selectedCount === totalCount) {
      buttonText = "All selected";
    } else if (selectedCount === 1) {
      let selectedItem: SlicerDataPoint | null = null;
      for (let i = 0; i < this.dataPoints.length; i++) {
        if (this.dataPoints[i].selected) {
          selectedItem = this.dataPoints[i];
          break;
        }
      }
      buttonText = selectedItem
        ? this.formatDisplayTextForList(selectedItem.displayName)
        : "1 selected";
    } else {
      buttonText = `${selectedCount} selected`;
    }

    const buttonTextSpan = document.createElement("span");
    buttonTextSpan.textContent = buttonText;
    buttonTextSpan.style.overflow = "hidden";
    buttonTextSpan.style.textOverflow = "ellipsis";
    buttonTextSpan.style.whiteSpace = "nowrap";

    const arrowSpan = document.createElement("span");
    arrowSpan.textContent = "▼";
    arrowSpan.style.transition = "transform 0.2s ease";
    arrowSpan.style.fontSize = "12px";
    arrowSpan.style.color = "#666";
    arrowSpan.style.marginLeft = "8px";

    dropdownButton.appendChild(buttonTextSpan);
    dropdownButton.appendChild(arrowSpan);

    // Create dropdown list - centered with proper padding and increased height
    const dropdownList = document.createElement("div");
    dropdownList.className = "dropdown-list";
    dropdownList.style.position = "absolute";
    dropdownList.style.top = "100%";
    dropdownList.style.left = "20px"; // Match container padding
    dropdownList.style.right = "20px"; // Match container padding
    dropdownList.style.backgroundColor = "#ffffff";
    dropdownList.style.border = "1px solid #ccc";
    dropdownList.style.borderTop = "none";
    dropdownList.style.borderRadius = "0 0 4px 4px";
    dropdownList.style.overflowX = "hidden"; // Prevent horizontal overflow
    dropdownList.style.display = "none";
    dropdownList.style.zIndex = "999";
    dropdownList.style.boxShadow = "0 2px 4px rgba(0,0,0,0.1)";
    dropdownList.style.boxSizing = "border-box";

    // Add "Select All" option if enabled
    if (selectionSettings.showSelectAll.value) {
      const selectAllDataPoint: SlicerDataPoint = {
        value: "__SELECT_ALL__",
        displayName: this.dataPoints.every((dp) => dp.selected)
          ? "Deselect All"
          : "Select All",
        selected: this.dataPoints.every((dp) => dp.selected),
        selectionId: null,
      };
      const selectAllItem = this.createDropdownItemWithCheckbox(
        selectAllDataPoint,
        true
      );
      dropdownList.appendChild(selectAllItem);
    }

    // Add data points with checkboxes
    this.dataPoints.forEach((dataPoint) => {
      const listItem = this.createDropdownItemWithCheckbox(dataPoint, false);
      dropdownList.appendChild(listItem);
    });

    // Toggle dropdown functionality - stays open until clicked again
    let isOpen = false;
    const toggleDropdown = () => {
      console.log("Toggle dropdown clicked, current state:", isOpen);
      isOpen = !isOpen;

      dropdownList.style.display = isOpen ? "block" : "none";
      arrowSpan.style.transform = isOpen ? "rotate(180deg)" : "rotate(0deg)";
      dropdownButton.style.borderRadius = isOpen ? "4px 4px 0 0" : "4px";

      console.log("Dropdown is now:", isOpen ? "open" : "closed");

      // Update button text when toggling
      const currentSelectedCount = this.dataPoints.filter(
        (dp) => dp.selected
      ).length;
      const currentTotalCount = this.dataPoints.length;

      let newButtonText = "Select dates...";
      if (currentSelectedCount === 0) {
        newButtonText = "Select dates...";
      } else if (currentSelectedCount === currentTotalCount) {
        newButtonText = "All selected";
      } else if (currentSelectedCount === 1) {
        let currentSelectedItem: SlicerDataPoint | null = null;
        for (let i = 0; i < this.dataPoints.length; i++) {
          if (this.dataPoints[i].selected) {
            currentSelectedItem = this.dataPoints[i];
            break;
          }
        }
        newButtonText = currentSelectedItem
          ? this.formatDisplayTextForList(currentSelectedItem.displayName)
          : "1 selected";
      } else {
        newButtonText = `${currentSelectedCount} selected`;
      }
      buttonTextSpan.textContent = newButtonText;
    };

    dropdownButton.addEventListener("click", (e) => {
      console.log("Dropdown button clicked");
      e.stopPropagation();
      toggleDropdown();
    });

    // Prevent dropdown from closing when clicking inside the list
    dropdownList.addEventListener("click", (e) => {
      console.log("Dropdown list clicked - preventing close");
      e.stopPropagation();
    });

    // Close dropdown when clicking outside
    document.addEventListener("click", (e) => {
      if (!container.contains(e.target as Node) && isOpen) {
        console.log("Clicked outside - closing dropdown");
        toggleDropdown();
      }
    });

    container.appendChild(dropdownButton);
    container.appendChild(dropdownList);
    this.valuesContainer.appendChild(container);

    console.log("Dropdown container created and added to valuesContainer");
  }

  private renderTilesStyle() {
    console.log("renderTilesStyle called");

    const valuesSettings = this.formattingSettings.values;
    const selectionSettings = this.formattingSettings.selection;

    console.log("renderTilesStyle - using default gray colors");

    const container = document.createElement("div");
    container.className = "tile-style";

    // Apply grid layout styles (hardcoded)
    container.style.display = "grid";
    container.style.gridTemplateColumns =
      "repeat(auto-fit, minmax(140px, 1fr))";
    container.style.gap = "8px";
    container.style.padding = valuesSettings.padding.value + "px";
    container.style.alignItems = "stretch";

    // Add "Select All" tile if enabled
    if (selectionSettings.showSelectAll.value) {
      const allSelected = this.dataPoints.every((dp) => dp.selected);
      const selectAllTile = document.createElement("div");
      selectAllTile.className = "slicer-tile select-all-tile";
      selectAllTile.textContent = allSelected ? "Deselect All" : "Select All";

      // Apply simple styling with default colors
      this.applySimpleTileStyles(selectAllTile, allSelected);

      selectAllTile.addEventListener("click", () => {
        this.handleSelectAllClick();
      });

      container.appendChild(selectAllTile);
    }

    this.dataPoints.forEach((dataPoint) => {
      const tile = document.createElement("div");
      tile.className = "slicer-tile";
      const formattedText = this.formatDisplayText(dataPoint.displayName);
      tile.textContent = formattedText;

      // Apply simple styling with default colors
      this.applySimpleTileStyles(tile, dataPoint.selected);

      tile.addEventListener("click", () => {
        this.handleValueClick(dataPoint);
        // Update selection states without full re-render to preserve layout
        this.updateSelectionStates();
      });

      container.appendChild(tile);
    });

    this.valuesContainer.appendChild(container);

    console.log("Tiles rendered with default gray colors");
  }

  private applySimpleTileStyles(tile: HTMLElement, isSelected: boolean) {
    // Apply simple gray color scheme
    if (isSelected) {
      tile.style.backgroundColor = "#6c757d";
      tile.style.color = "#ffffff";
      tile.style.borderColor = "#5a6268";
      tile.style.borderWidth = "3px";
    } else {
      tile.style.backgroundColor = "#f5f5f5";
      tile.style.color = "#333333";
      tile.style.borderColor = "#d0d0d0";
      tile.style.borderWidth = "2px";
    }
    tile.style.borderStyle = "solid";

    // Add CSS class for styling inheritance
    if (isSelected) {
      tile.classList.add("selected");
    } else {
      tile.classList.remove("selected");
    }
  }

  private renderEmptyStateMessage() {
    console.log("renderEmptyStateMessage called");

    const valuesSettings = this.formattingSettings.values;

    // Create main container
    const emptyStateContainer = document.createElement("div");
    emptyStateContainer.className = "empty-state-container";
    emptyStateContainer.style.display = "flex";
    emptyStateContainer.style.flexDirection = "column";
    emptyStateContainer.style.alignItems = "center";
    emptyStateContainer.style.justifyContent = "center";
    emptyStateContainer.style.padding = "40px 20px";
    emptyStateContainer.style.textAlign = "center";
    emptyStateContainer.style.minHeight = "150px";
    emptyStateContainer.style.backgroundColor = "transparent";
    emptyStateContainer.style.border = "none";
    emptyStateContainer.style.borderRadius = "4px";

    // Create main message
    const mainMessage = document.createElement("div");
    mainMessage.className = "empty-state-title";
    mainMessage.textContent = "Add data fields to fields";
    mainMessage.style.fontSize = valuesSettings.textSize.value + 2 + "px";
    mainMessage.style.fontFamily = valuesSettings.fontFamily.value;
    mainMessage.style.fontWeight = "500";
    mainMessage.style.color = "#666";
    mainMessage.style.marginBottom = "8px";

    // Create subtitle message
    const subtitleMessage = document.createElement("div");
    subtitleMessage.className = "empty-state-subtitle";
    subtitleMessage.textContent = "Drag a date field to get started";
    subtitleMessage.style.fontSize = valuesSettings.textSize.value - 1 + "px";
    subtitleMessage.style.fontFamily = valuesSettings.fontFamily.value;
    subtitleMessage.style.color = "#999";
    subtitleMessage.style.lineHeight = "1.4";

    // Assemble the components
    emptyStateContainer.appendChild(mainMessage);
    emptyStateContainer.appendChild(subtitleMessage);

    this.valuesContainer.appendChild(emptyStateContainer);
    console.log("Empty state message added to valuesContainer");
  }

  private renderRelativeDateStyle() {
    const container = document.createElement("div");
    container.style.padding = "8px";
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "8px";

    const valuesSettings = this.formattingSettings.values;

    // Create relative date container with horizontal flexbox layout
    const relativeDateContainer = document.createElement("div");
    relativeDateContainer.style.display = "flex";
    relativeDateContainer.style.flexDirection = "row";
    relativeDateContainer.style.flexWrap = "wrap";
    relativeDateContainer.style.gap = "12px";
    relativeDateContainer.style.alignItems = "center";
    relativeDateContainer.style.padding = "12px";
    relativeDateContainer.style.borderRadius = "4px";

    if (valuesSettings.showBackground.value) {
      relativeDateContainer.style.backgroundColor =
        valuesSettings.background.value.value;
    } else {
      relativeDateContainer.style.backgroundColor = "transparent";
    }

    // Value section
    const valueSection = document.createElement("div");
    valueSection.style.display = "flex";
    valueSection.style.alignItems = "center";
    valueSection.style.gap = "6px";
    valueSection.style.minWidth = "80px";

    const numberLabel = document.createElement("span");
    numberLabel.textContent = "Value:";
    numberLabel.style.fontSize = valuesSettings.textSize.value + "px";
    numberLabel.style.fontFamily = valuesSettings.fontFamily.value;
    numberLabel.style.color = valuesSettings.fontColor.value.value;
    numberLabel.style.fontWeight = "500";
    numberLabel.style.whiteSpace = "nowrap";

    const numberInput = document.createElement("input");
    numberInput.type = "number";
    numberInput.value = "1";
    numberInput.min = "1";
    numberInput.style.border = "1px solid #ccc";
    numberInput.style.borderRadius = "4px";
    numberInput.style.padding = "6px";
    numberInput.style.width = "60px";
    numberInput.style.fontSize = valuesSettings.textSize.value + "px";
    numberInput.style.fontFamily = valuesSettings.fontFamily.value;
    numberInput.style.color = valuesSettings.fontColor.value.value;

    valueSection.appendChild(numberLabel);
    valueSection.appendChild(numberInput);

    // Unit section
    const unitSection = document.createElement("div");
    unitSection.style.display = "flex";
    unitSection.style.alignItems = "center";
    unitSection.style.gap = "6px";
    unitSection.style.minWidth = "120px";

    const unitLabel = document.createElement("span");
    unitLabel.textContent = "Unit:";
    unitLabel.style.fontSize = valuesSettings.textSize.value + "px";
    unitLabel.style.fontFamily = valuesSettings.fontFamily.value;
    unitLabel.style.color = valuesSettings.fontColor.value.value;
    unitLabel.style.fontWeight = "500";
    unitLabel.style.whiteSpace = "nowrap";

    const unitSelect = document.createElement("select");
    unitSelect.style.border = "1px solid #ccc";
    unitSelect.style.borderRadius = "4px";
    unitSelect.style.padding = "6px";
    unitSelect.style.fontSize = valuesSettings.textSize.value + "px";
    unitSelect.style.fontFamily = valuesSettings.fontFamily.value;
    unitSelect.style.color = valuesSettings.fontColor.value.value;
    unitSelect.style.minWidth = "85px";

    // Add unit options
    const units = [
      { value: "days", text: "Days" },
      { value: "weeks", text: "Weeks" },
      { value: "months", text: "Months" },
      { value: "years", text: "Years" },
    ];

    units.forEach((unit) => {
      const option = document.createElement("option");
      option.value = unit.value;
      option.textContent = unit.text;
      unitSelect.appendChild(option);
    });

    unitSection.appendChild(unitLabel);
    unitSection.appendChild(unitSelect);

    // Direction section
    const directionSection = document.createElement("div");
    directionSection.style.display = "flex";
    directionSection.style.alignItems = "center";
    directionSection.style.gap = "6px";
    directionSection.style.minWidth = "140px";

    const directionLabel = document.createElement("span");
    directionLabel.textContent = "Direction:";
    directionLabel.style.fontSize = valuesSettings.textSize.value + "px";
    directionLabel.style.fontFamily = valuesSettings.fontFamily.value;
    directionLabel.style.color = valuesSettings.fontColor.value.value;
    directionLabel.style.fontWeight = "500";
    directionLabel.style.whiteSpace = "nowrap";

    const directionSelect = document.createElement("select");
    directionSelect.style.border = "1px solid #ccc";
    directionSelect.style.borderRadius = "4px";
    directionSelect.style.padding = "6px";
    directionSelect.style.fontSize = valuesSettings.textSize.value + "px";
    directionSelect.style.fontFamily = valuesSettings.fontFamily.value;
    directionSelect.style.color = valuesSettings.fontColor.value.value;
    directionSelect.style.minWidth = "90px";

    // Add direction options
    const directions = [
      { value: "ago", text: "Ago" },
      { value: "from_now", text: "From Now" },
      { value: "this", text: "This" },
    ];

    directions.forEach((direction) => {
      const option = document.createElement("option");
      option.value = direction.value;
      option.textContent = direction.text;
      directionSelect.appendChild(option);
    });

    directionSection.appendChild(directionLabel);
    directionSection.appendChild(directionSelect);

    // Add all sections to the container
    relativeDateContainer.appendChild(valueSection);
    relativeDateContainer.appendChild(unitSection);
    relativeDateContainer.appendChild(directionSection);

    // Add event listeners
    const handleRelativeDateChange = () => {
      const value = parseInt(numberInput.value);
      const unit = unitSelect.value;
      const direction = directionSelect.value;

      if (unit && direction) {
        this.handleRelativeDateSelection(value, unit, direction);
      }
    };

    numberInput.addEventListener("change", handleRelativeDateChange);
    unitSelect.addEventListener("change", handleRelativeDateChange);
    directionSelect.addEventListener("change", handleRelativeDateChange);

    container.appendChild(relativeDateContainer);
    this.valuesContainer.appendChild(container);

    // Don't auto-trigger initial filter - let user interact with inputs
    // Filtering will be applied when user changes the relative date inputs
    console.log(
      "Relative date style rendered - waiting for user interaction to apply filters"
    );
  }

  private renderRelativeTimeStyle() {
    const container = document.createElement("div");
    container.style.padding = "8px";
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "8px";

    const valuesSettings = this.formattingSettings.values;

    // Create relative time container with horizontal flexbox layout
    const relativeTimeContainer = document.createElement("div");
    relativeTimeContainer.style.display = "flex";
    relativeTimeContainer.style.flexDirection = "row";
    relativeTimeContainer.style.flexWrap = "wrap";
    relativeTimeContainer.style.gap = "12px";
    relativeTimeContainer.style.alignItems = "center";
    relativeTimeContainer.style.padding = "12px";
    relativeTimeContainer.style.borderRadius = "4px";

    if (valuesSettings.showBackground.value) {
      relativeTimeContainer.style.backgroundColor =
        valuesSettings.background.value.value;
    } else {
      relativeTimeContainer.style.backgroundColor = "transparent";
    }

    // Value section
    const valueSection = document.createElement("div");
    valueSection.style.display = "flex";
    valueSection.style.alignItems = "center";
    valueSection.style.gap = "6px";
    valueSection.style.minWidth = "80px";

    const numberLabel = document.createElement("span");
    numberLabel.textContent = "Value:";
    numberLabel.style.fontSize = valuesSettings.textSize.value + "px";
    numberLabel.style.fontFamily = valuesSettings.fontFamily.value;
    numberLabel.style.color = valuesSettings.fontColor.value.value;
    numberLabel.style.fontWeight = "500";
    numberLabel.style.whiteSpace = "nowrap";

    const numberInput = document.createElement("input");
    numberInput.type = "number";
    numberInput.value = "1";
    numberInput.min = "1";
    numberInput.style.border = "1px solid #ccc";
    numberInput.style.borderRadius = "4px";
    numberInput.style.padding = "6px";
    numberInput.style.width = "60px";
    numberInput.style.fontSize = valuesSettings.textSize.value + "px";
    numberInput.style.fontFamily = valuesSettings.fontFamily.value;
    numberInput.style.color = valuesSettings.fontColor.value.value;

    valueSection.appendChild(numberLabel);
    valueSection.appendChild(numberInput);

    // Unit section
    const unitSection = document.createElement("div");
    unitSection.style.display = "flex";
    unitSection.style.alignItems = "center";
    unitSection.style.gap = "6px";
    unitSection.style.minWidth = "120px";

    const unitLabel = document.createElement("span");
    unitLabel.textContent = "Unit:";
    unitLabel.style.fontSize = valuesSettings.textSize.value + "px";
    unitLabel.style.fontFamily = valuesSettings.fontFamily.value;
    unitLabel.style.color = valuesSettings.fontColor.value.value;
    unitLabel.style.fontWeight = "500";
    unitLabel.style.whiteSpace = "nowrap";

    const unitSelect = document.createElement("select");
    unitSelect.style.border = "1px solid #ccc";
    unitSelect.style.borderRadius = "4px";
    unitSelect.style.padding = "6px";
    unitSelect.style.fontSize = valuesSettings.textSize.value + "px";
    unitSelect.style.fontFamily = valuesSettings.fontFamily.value;
    unitSelect.style.color = valuesSettings.fontColor.value.value;
    unitSelect.style.minWidth = "85px";

    // Add time unit options
    const timeUnits = [
      { value: "minutes", text: "Minutes" },
      { value: "hours", text: "Hours" },
      { value: "days", text: "Days" },
    ];

    timeUnits.forEach((unit) => {
      const option = document.createElement("option");
      option.value = unit.value;
      option.textContent = unit.text;
      unitSelect.appendChild(option);
    });

    unitSection.appendChild(unitLabel);
    unitSection.appendChild(unitSelect);

    // Direction section
    const directionSection = document.createElement("div");
    directionSection.style.display = "flex";
    directionSection.style.alignItems = "center";
    directionSection.style.gap = "6px";
    directionSection.style.minWidth = "140px";

    const directionLabel = document.createElement("span");
    directionLabel.textContent = "Direction:";
    directionLabel.style.fontSize = valuesSettings.textSize.value + "px";
    directionLabel.style.fontFamily = valuesSettings.fontFamily.value;
    directionLabel.style.color = valuesSettings.fontColor.value.value;
    directionLabel.style.fontWeight = "500";
    directionLabel.style.whiteSpace = "nowrap";

    const directionSelect = document.createElement("select");
    directionSelect.style.border = "1px solid #ccc";
    directionSelect.style.borderRadius = "4px";
    directionSelect.style.padding = "6px";
    directionSelect.style.fontSize = valuesSettings.textSize.value + "px";
    directionSelect.style.fontFamily = valuesSettings.fontFamily.value;
    directionSelect.style.color = valuesSettings.fontColor.value.value;
    directionSelect.style.minWidth = "90px";

    // Add direction options
    const directions = [
      { value: "ago", text: "Ago" },
      { value: "from_now", text: "From Now" },
      { value: "this", text: "This" },
    ];

    directions.forEach((direction) => {
      const option = document.createElement("option");
      option.value = direction.value;
      option.textContent = direction.text;
      directionSelect.appendChild(option);
    });

    directionSection.appendChild(directionLabel);
    directionSection.appendChild(directionSelect);

    // Add all sections to the container
    relativeTimeContainer.appendChild(valueSection);
    relativeTimeContainer.appendChild(unitSection);
    relativeTimeContainer.appendChild(directionSection);

    // Add event listeners
    const handleRelativeTimeChange = () => {
      const value = parseInt(numberInput.value);
      const unit = unitSelect.value;
      const direction = directionSelect.value;

      if (unit && direction) {
        this.handleRelativeTimeSelection(value, unit, direction);
      }
    };

    numberInput.addEventListener("change", handleRelativeTimeChange);
    unitSelect.addEventListener("change", handleRelativeTimeChange);
    directionSelect.addEventListener("change", handleRelativeTimeChange);

    container.appendChild(relativeTimeContainer);
    this.valuesContainer.appendChild(container);

    // Don't auto-trigger initial filter - let user interact with inputs
    // Filtering will be applied when user changes the relative time inputs
    console.log(
      "Relative time style rendered - waiting for user interaction to apply filters"
    );
  }

  private createValueItem(text: string, dataPoint: SlicerDataPoint) {
    const valuesSettings = this.formattingSettings.values;

    const valueItem = document.createElement("div");
    valueItem.className = "slicer-value-item";
    valueItem.textContent = text;

    // Apply value styles
    valueItem.style.color = valuesSettings.fontColor.value.value;

    // Apply background color only if showBackground is enabled
    if (valuesSettings.showBackground.value) {
      valueItem.style.backgroundColor = valuesSettings.background.value.value;
    } else {
      valueItem.style.backgroundColor = "transparent";
    }

    valueItem.style.fontSize = valuesSettings.textSize.value + "px";
    valueItem.style.fontFamily = valuesSettings.fontFamily.value;
    valueItem.style.fontWeight = valuesSettings.bold.value ? "bold" : "normal";
    valueItem.style.fontStyle = valuesSettings.italic.value
      ? "italic"
      : "normal";
    valueItem.style.textDecoration = valuesSettings.underline.value
      ? "underline"
      : "none";
    valueItem.style.padding = valuesSettings.padding.value + "px";
    valueItem.style.cursor = "pointer";
    valueItem.style.userSelect = "none";

    // Add hover effect
    valueItem.addEventListener("mouseenter", () => {
      valueItem.style.backgroundColor = "#f0f0f0";
    });

    valueItem.addEventListener("mouseleave", () => {
      if (valuesSettings.showBackground.value) {
        valueItem.style.backgroundColor = valuesSettings.background.value.value;
      } else {
        valueItem.style.backgroundColor = "transparent";
      }
    });

    // Add click handler
    valueItem.addEventListener("click", () => {
      this.handleValueClick(dataPoint);
    });

    this.valuesContainer.appendChild(valueItem);
  }

  private createValueItemWithCheckbox(
    text: string,
    dataPoint: SlicerDataPoint
  ) {
    const valuesSettings = this.formattingSettings.values;

    const valueItem = document.createElement("div");
    valueItem.className = "slicer-value-item-with-checkbox";
    valueItem.style.display = "flex";
    valueItem.style.alignItems = "center";
    valueItem.style.gap = "8px";
    valueItem.style.padding = valuesSettings.padding.value + "px";
    valueItem.style.cursor = "pointer";
    valueItem.style.userSelect = "none";

    // Apply background color only if showBackground is enabled
    if (valuesSettings.showBackground.value) {
      valueItem.style.backgroundColor = valuesSettings.background.value.value;
    } else {
      valueItem.style.backgroundColor = "transparent";
    }

    // Create checkbox
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = dataPoint.selected;
    checkbox.style.margin = "0";
    checkbox.style.cursor = "pointer";

    // Create text span
    const textSpan = document.createElement("span");
    textSpan.textContent = text;
    textSpan.style.color = valuesSettings.fontColor.value.value;
    textSpan.style.fontSize = valuesSettings.textSize.value + "px";
    textSpan.style.fontFamily = valuesSettings.fontFamily.value;
    textSpan.style.fontWeight = valuesSettings.bold.value ? "bold" : "normal";
    textSpan.style.fontStyle = valuesSettings.italic.value
      ? "italic"
      : "normal";
    textSpan.style.textDecoration = valuesSettings.underline.value
      ? "underline"
      : "none";
    textSpan.style.flexGrow = "1";

    // Add hover effect
    valueItem.addEventListener("mouseenter", () => {
      valueItem.style.backgroundColor = "#f0f0f0";
    });

    valueItem.addEventListener("mouseleave", () => {
      if (valuesSettings.showBackground.value) {
        valueItem.style.backgroundColor = valuesSettings.background.value.value;
      } else {
        valueItem.style.backgroundColor = "transparent";
      }
    });

    // Add click handler for the entire item
    valueItem.addEventListener("click", (event) => {
      // Prevent double firing when clicking checkbox directly
      if (event.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
      }
      this.handleValueClick(dataPoint);
      // Update selection state without full re-render to preserve scroll position
      this.updateSelectionStates();
    });

    // Add click handler for checkbox
    checkbox.addEventListener("click", (event) => {
      event.stopPropagation(); // Prevent the item click handler from firing
      this.handleValueClick(dataPoint);
      // Update selection state without full re-render to preserve scroll position
      this.updateSelectionStates();
    });

    valueItem.appendChild(checkbox);
    valueItem.appendChild(textSpan);
    this.valuesContainer.appendChild(valueItem);
  }

  private createDropdownItemWithCheckbox(
    dataPoint: SlicerDataPoint,
    isSelectAll: boolean = false
  ): HTMLElement {
    const valuesSettings = this.formattingSettings.values;

    const valueItem = document.createElement("div");
    valueItem.className = isSelectAll
      ? "dropdown-item select-all-item"
      : "dropdown-item";
    valueItem.style.display = "flex";
    valueItem.style.alignItems = "center";
    valueItem.style.gap = "8px";
    valueItem.style.padding = valuesSettings.padding.value + "px";
    valueItem.style.cursor = "pointer";
    valueItem.style.userSelect = "none";
    valueItem.style.borderBottom = "1px solid #f0f0f0";
    valueItem.style.minHeight = "32px"; // Standard height
    valueItem.style.backgroundColor = "#ffffff";
    valueItem.style.boxSizing = "border-box";
    valueItem.style.width = "100%";

    console.log(
      "Creating dropdown item with padding:",
      valuesSettings.padding.value + "px"
    );

    if (isSelectAll) {
      valueItem.style.fontWeight = "600";
      valueItem.style.borderBottom = "1px solid #ddd";
      valueItem.style.backgroundColor = "#f8f9fa";
    }

    // Create checkbox
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = dataPoint.selected;
    checkbox.style.margin = "0";
    checkbox.style.cursor = "pointer";
    checkbox.style.width = "16px";
    checkbox.style.height = "16px";
    checkbox.style.flexShrink = "0";

    // Create text span
    const textSpan = document.createElement("span");
    textSpan.textContent = isSelectAll
      ? dataPoint.displayName
      : this.formatDisplayTextForList(dataPoint.displayName);
    textSpan.style.color = valuesSettings.fontColor.value.value;
    textSpan.style.fontSize = valuesSettings.textSize.value + "px";
    textSpan.style.fontFamily = valuesSettings.fontFamily.value;
    textSpan.style.fontWeight = isSelectAll
      ? "600"
      : valuesSettings.bold.value
      ? "bold"
      : "normal";
    textSpan.style.fontStyle = valuesSettings.italic.value
      ? "italic"
      : "normal";
    textSpan.style.textDecoration = valuesSettings.underline.value
      ? "underline"
      : "none";
    textSpan.style.flex = "1";
    textSpan.style.overflow = "hidden";
    textSpan.style.textOverflow = "ellipsis";
    textSpan.style.whiteSpace = "nowrap";

    // Add hover effect
    valueItem.addEventListener("mouseenter", () => {
      valueItem.style.backgroundColor = isSelectAll ? "#e3f2fd" : "#f5f5f5";
    });

    valueItem.addEventListener("mouseleave", () => {
      valueItem.style.backgroundColor = isSelectAll ? "#f8f9fa" : "#ffffff";
    });

    // Add click handler for the entire item - IMPORTANT: Don't re-render!
    valueItem.addEventListener("click", (event) => {
      console.log("Dropdown item clicked, preventing close");
      event.stopPropagation(); // Prevent dropdown from closing

      if (event.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
      }

      // Update the data point selection
      dataPoint.selected = checkbox.checked;

      if (isSelectAll) {
        // Handle select all
        const shouldSelectAll = checkbox.checked;
        this.dataPoints.forEach((dp) => {
          dp.selected = shouldSelectAll;
        });
        console.log("No data matches. Selecting empty array to blank visuals.");
        this.selectionManager.select([], false);
        if (shouldSelectAll) {
          const selectionsToAdd = this.dataPoints
            .map((dp) => dp.selectionId)
            .filter((id) => id !== null);
          this.selectionManager.select(selectionsToAdd, false);
        }

        // Update all checkboxes in the dropdown
        const allCheckboxes = valueItem.parentElement.querySelectorAll(
          'input[type="checkbox"]'
        );
        allCheckboxes.forEach((cb) => {
          if (cb !== checkbox) {
            (cb as HTMLInputElement).checked = shouldSelectAll;
          }
        });
      } else {
        // Handle individual item selection
        if (dataPoint.selected) {
          this.selectionManager.select(dataPoint.selectionId, true);
        } else {
          // Remove from selection
          console.log("No data matches. Selecting empty array to blank visuals.");
          this.selectionManager.select([], false);
          this.dataPoints
            .filter(
              (dp) => dp.selected && dp.selectionId !== dataPoint.selectionId
            )
            .forEach((dp) => {
              this.selectionManager.select(dp.selectionId, true);
            });
        }
      }

      console.log(
        "Item selection updated, dataPoint.selected:",
        dataPoint.selected
      );
    });

    // Add click handler for checkbox - prevent double-handling
    checkbox.addEventListener("click", (event) => {
      console.log("Checkbox clicked directly");
      event.stopPropagation(); // This will prevent the item click handler from running
    });

    valueItem.appendChild(checkbox);
    valueItem.appendChild(textSpan);
    return valueItem;
  }

  private handleWheelSelection(delta: number) {
    // Find the currently selected item or start from beginning
    let currentIndex = -1;
    for (let i = 0; i < this.dataPoints.length; i++) {
      if (this.dataPoints[i].selected) {
        currentIndex = i;
        break;
      }
    }

    if (currentIndex === -1) {
      // No selection, start from first item
      currentIndex = delta > 0 ? 0 : this.dataPoints.length - 1;
    } else {
      // Move to next/previous item
      currentIndex += delta;
      // Wrap around
      if (currentIndex >= this.dataPoints.length) {
        currentIndex = 0;
      } else if (currentIndex < 0) {
        currentIndex = this.dataPoints.length - 1;
      }
    }

    // Clear all selections first
    this.dataPoints.forEach((dp) => (dp.selected = false));

    // Select the new item
    if (currentIndex >= 0 && currentIndex < this.dataPoints.length) {
      this.dataPoints[currentIndex].selected = true;

      // Apply the selection
      const selectionIds = [this.dataPoints[currentIndex].selectionId];
      this.selectionManager.select(selectionIds, false);
    }
  }

  private createSelectAllItem() {
    const valuesSettings = this.formattingSettings.values;
    const allSelected = this.dataPoints.every((dp) => dp.selected);

    const valueItem = document.createElement("div");
    valueItem.className = "slicer-value-item select-all-item";
    valueItem.style.display = "flex";
    valueItem.style.alignItems = "center";
    valueItem.style.gap = "8px";
    valueItem.style.padding = valuesSettings.padding.value + "px";
    valueItem.style.cursor = "pointer";
    valueItem.style.userSelect = "none";
    valueItem.style.borderBottom = "1px solid #ddd";
    valueItem.style.marginBottom = "4px";

    // Apply background color only if showBackground is enabled
    if (valuesSettings.showBackground.value) {
      valueItem.style.backgroundColor = valuesSettings.background.value.value;
    } else {
      valueItem.style.backgroundColor = "transparent";
    }

    // Create checkbox for select all
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = allSelected;
    checkbox.style.margin = "0";
    checkbox.style.cursor = "pointer";

    // Create text span
    const textSpan = document.createElement("span");
    textSpan.textContent = allSelected ? "Deselect All" : "Select All";
    textSpan.style.color = valuesSettings.fontColor.value.value;
    textSpan.style.fontSize = valuesSettings.textSize.value + "px";
    textSpan.style.fontFamily = valuesSettings.fontFamily.value;
    textSpan.style.fontWeight = "bold";
    textSpan.style.fontStyle = valuesSettings.italic.value
      ? "italic"
      : "normal";
    textSpan.style.textDecoration = valuesSettings.underline.value
      ? "underline"
      : "none";
    textSpan.style.flexGrow = "1";

    // Add hover effect
    valueItem.addEventListener("mouseenter", () => {
      valueItem.style.backgroundColor = "#e0f0ff";
    });

    valueItem.addEventListener("mouseleave", () => {
      if (valuesSettings.showBackground.value) {
        valueItem.style.backgroundColor = valuesSettings.background.value.value;
      } else {
        valueItem.style.backgroundColor = "transparent";
      }
    });

    // Add click handler for select all functionality
    valueItem.addEventListener("click", (event) => {
      // Prevent double firing when clicking checkbox directly
      if (event.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
      }
      this.handleSelectAllClick();
    });

    // Add click handler for checkbox
    checkbox.addEventListener("click", (event) => {
      event.stopPropagation(); // Prevent the item click handler from firing
      this.handleSelectAllClick();
    });

    valueItem.appendChild(checkbox);
    valueItem.appendChild(textSpan);
    this.valuesContainer.appendChild(valueItem);
  }

  private handleSelectAllClick() {
    const allSelected = this.dataPoints.every((dp) => dp.selected);
    const selectionIds: ISelectionId[] = [];

    if (allSelected) {
      // Deselect all
      this.dataPoints.forEach((dataPoint) => {
        dataPoint.selected = false;
      });
      // Clear the selection
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
    } else {
      // Select all
      this.dataPoints.forEach((dataPoint) => {
        dataPoint.selected = true;
        selectionIds.push(dataPoint.selectionId);
      });
      // Apply selection to all items
      this.selectionManager.select(selectionIds, false);
    }

    // Update selection states without full re-render to preserve scroll position
    this.updateSelectionStates();

    // Also update the select all tile text immediately if it exists
    const selectAllTile =
      this.valuesContainer.querySelector(".select-all-tile");
    if (selectAllTile) {
      const newAllSelected = this.dataPoints.every((dp) => dp.selected);
      selectAllTile.textContent = newAllSelected
        ? "Deselect All"
        : "Select All";
      this.applySimpleTileStyles(selectAllTile as HTMLElement, newAllSelected);
    }
  }

  private applyOutlineStyles(element: HTMLElement, outlineType: string) {
    element.style.border = "none";
    const borderStyle = "1px solid #ccc";

    switch (outlineType) {
      case "bottomOnly":
        element.style.borderBottom = borderStyle;
        break;
      case "topOnly":
        element.style.borderTop = borderStyle;
        break;
      case "leftOnly":
        element.style.borderLeft = borderStyle;
        break;
      case "rightOnly":
        element.style.borderRight = borderStyle;
        break;
      case "topBottom":
        element.style.borderTop = borderStyle;
        element.style.borderBottom = borderStyle;
        break;
      case "leftRight":
        element.style.borderLeft = borderStyle;
        element.style.borderRight = borderStyle;
        break;
      case "frame":
        element.style.border = borderStyle;
        break;
    }
  }

  private handleValueClick(dataPoint: SlicerDataPoint) {
    const selectionSettings = this.formattingSettings.selection;
    const selectionMode = selectionSettings.selectionMode.value.value as string;

    if (selectionMode === "single") {
      // Single select mode: clear all other selections
      this.dataPoints.forEach((dp) => (dp.selected = false));
      dataPoint.selected = true;
      this.selectionManager.select(dataPoint.selectionId, false);
    } else {
      // Multi-select mode (default behavior)
      dataPoint.selected = !dataPoint.selected;

      if (dataPoint.selected) {
        this.selectionManager.select(dataPoint.selectionId, true);
      } else {
        const selectedIds = this.dataPoints
          .filter((dp) => dp.selected && dp !== dataPoint)
          .map((dp) => dp.selectionId);

        if (selectedIds.length > 0) {
          this.selectionManager.select(selectedIds);
        } else {
          console.log("No data matches. Selecting empty array to blank visuals.");
          this.selectionManager.select([], false);
          this.selectionManager.clear();
        }
      }
    }

  //this.renderValues();
  }

  private handleRangeSelection(selectedIndex: number, style: string) {
    this.dataPoints.forEach((dp) => (dp.selected = false));

    if (style === "before") {
      for (let i = 0; i <= selectedIndex; i++) {
        this.dataPoints[i].selected = true;
      }
    } else if (style === "after") {
      for (let i = selectedIndex; i < this.dataPoints.length; i++) {
        this.dataPoints[i].selected = true;
      }
    }

    const selectedIds = this.dataPoints
      .filter((dp) => dp.selected)
      .map((dp) => dp.selectionId);

    if (selectedIds.length > 0) {
      this.selectionManager.select(selectedIds);
    } else {
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
    }

    this.renderValues();
  }

  private handleDateRangeSelection(fromDate: string, toDate: string) {
    // Reset all selections first
    this.dataPoints.forEach((dp) => (dp.selected = false));

    const fromDateObj = new Date(fromDate);
    const toDateObj = new Date(toDate);

    if (isNaN(fromDateObj.getTime()) || isNaN(toDateObj.getTime())) {
      return;
    }

    // Select all dates within the range
    this.dataPoints.forEach((dataPoint) => {
      if (this.isValidDate(dataPoint.displayName)) {
        const dataDate = new Date(dataPoint.displayName);
        if (dataDate >= fromDateObj && dataDate <= toDateObj) {
          dataPoint.selected = true;
        }
      }
    });

    // Apply selection
    const selectedIds = this.dataPoints
      .filter((dp) => dp.selected)
      .map((dp) => dp.selectionId);

    if (selectedIds.length > 0) {
      this.selectionManager.select(selectedIds);
    } else {
      // When no data matches the filter, create a "null selection" to ensure no data is shown
      // rather than showing all data (which is what clear() does)
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
    }

    // Update header status
    this.updateHeaderWithFilterStatus(
      `${fromDate} to ${toDate}`,
      "between",
      selectedIds.length
    );
  }

  private handleMultipleSelection(selectedValues: string[]) {
    // Reset all selections first
    this.dataPoints.forEach((dp) => (dp.selected = false));

    // Select matching data points
    this.dataPoints.forEach((dataPoint) => {
      let valueFound = false;
      for (let i = 0; i < selectedValues.length; i++) {
        if (selectedValues[i] === dataPoint.value) {
          valueFound = true;
          break;
        }
      }
      if (valueFound) {
        dataPoint.selected = true;
      }
    });

    // Apply selection
    const selectedIds = this.dataPoints
      .filter((dp) => dp.selected)
      .map((dp) => dp.selectionId);

    if (selectedIds.length > 0) {
      this.selectionManager.select(selectedIds);
    } else {
      // When no data matches the filter, create a "null selection" to ensure no data is shown
      // rather than showing all data (which is what clear() does)
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
    }

    // Update header status
    const selectedCount = selectedValues.length;
    this.updateHeaderWithFilterStatus(
      "",
      `${selectedCount} selected`,
      selectedIds.length
    );
  }

  private handleRelativeDateSelection(
    value: number,
    unit: string,
    direction: string
  ) {
    // Reset all selections first
    this.dataPoints.forEach((dp) => (dp.selected = false));

    // Calculate the target date based on relative parameters
    const now = new Date();
    let targetDate: Date;
    let startDate: Date;
    let endDate: Date;

    if (direction === "this") {
      // Handle "this" period - select the entire current period
      switch (unit) {
        case "days":
          // This day - from start of today to end of today
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            0,
            0,
            0,
            0
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            23,
            59,
            59,
            999
          );
          break;
        case "weeks":
          // This week - from start of week (Sunday) to end of week (Saturday)
          const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
          startDate = new Date(now.getTime() - dayOfWeek * 24 * 60 * 60 * 1000);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000);
          endDate.setHours(23, 59, 59, 999);
          break;
        case "months":
          // This month - from first day to last day of current month
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            1,
            0,
            0,
            0,
            0
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth() + 1,
            0,
            23,
            59,
            59,
            999
          );
          break;
        case "years":
          // This year - from January 1 to December 31
          startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
          endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
          break;
        default:
          startDate = now;
          endDate = now;
      }
    } else if (direction === "ago") {
      // Calculate date in the past
      switch (unit) {
        case "days":
          targetDate = new Date(now.getTime() - value * 24 * 60 * 60 * 1000);
          break;
        case "weeks":
          targetDate = new Date(
            now.getTime() - value * 7 * 24 * 60 * 60 * 1000
          );
          break;
        case "months":
          targetDate = new Date(now);
          targetDate.setMonth(now.getMonth() - value);
          break;
        case "years":
          targetDate = new Date(now);
          targetDate.setFullYear(now.getFullYear() - value);
          break;
        default:
          targetDate = now;
      }
    } else {
      // from_now
      // Calculate date in the future
      switch (unit) {
        case "days":
          targetDate = new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
          break;
        case "weeks":
          targetDate = new Date(
            now.getTime() + value * 7 * 24 * 60 * 60 * 1000
          );
          break;
        case "months":
          targetDate = new Date(now);
          targetDate.setMonth(now.getMonth() + value);
          break;
        case "years":
          targetDate = new Date(now);
          targetDate.setFullYear(now.getFullYear() + value);
          break;
        default:
          targetDate = now;
      }
    }

    // Select all dates that match the criteria
    this.dataPoints.forEach((dataPoint) => {
      if (this.isValidDate(dataPoint.displayName)) {
        const dataDate = new Date(dataPoint.displayName);

        if (direction === "this") {
          // Select dates within this period
          if (dataDate >= startDate && dataDate <= endDate) {
            dataPoint.selected = true;
          }
        } else if (direction === "ago") {
          // Select dates from target date to now
          if (dataDate >= targetDate && dataDate <= now) {
            dataPoint.selected = true;
          }
        } else {
          // from_now
          // Select dates from now to target date
          if (dataDate >= now && dataDate <= targetDate) {
            dataPoint.selected = true;
          }
        }
      }
    });

    // Apply selection
    const selectedIds = this.dataPoints
      .filter((dp) => dp.selected)
      .map((dp) => dp.selectionId);

    if (selectedIds.length > 0) {
      this.selectionManager.select(selectedIds);
    } else {
      // When no data matches the filter, create a "null selection" to ensure no data is shown
      // rather than showing all data (which is what clear() does)
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
    }

    // Update header status
    let statusText: string;
    if (direction === "this") {
      statusText = `This ${unit.slice(0, -1)}`; // Remove 's' from end (days -> day)
    } else {
      statusText = `${value} ${unit} ${direction}`;
    }
    this.updateHeaderWithFilterStatus(
      statusText,
      "relative date",
      selectedIds.length
    );
  }

  private handleRelativeTimeSelection(
    value: number,
    unit: string,
    direction: string
  ) {
    // Reset all selections first
    this.dataPoints.forEach((dp) => (dp.selected = false));

    // Calculate the target time based on relative parameters
    const now = new Date();
    let targetDate: Date;
    let startDate: Date;
    let endDate: Date;

    if (direction === "this") {
      // Handle "this" period - select the entire current period
      switch (unit) {
        case "minutes":
          // This minute - from start to end of current minute
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            now.getHours(),
            now.getMinutes(),
            0,
            0
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            now.getHours(),
            now.getMinutes(),
            59,
            999
          );
          break;
        case "hours":
          // This hour - from start to end of current hour
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            now.getHours(),
            0,
            0,
            0
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            now.getHours(),
            59,
            59,
            999
          );
          break;
        case "days":
          // This day - from start to end of today
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            0,
            0,
            0,
            0
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            23,
            59,
            59,
            999
          );
          break;
        default:
          startDate = now;
          endDate = now;
      }
    } else if (direction === "ago") {
      // Calculate time in the past
      switch (unit) {
        case "minutes":
          targetDate = new Date(now.getTime() - value * 60 * 1000);
          break;
        case "hours":
          targetDate = new Date(now.getTime() - value * 60 * 60 * 1000);
          break;
        case "days":
          targetDate = new Date(now.getTime() - value * 24 * 60 * 60 * 1000);
          break;
        default:
          targetDate = now;
      }
    } else {
      // from_now
      // Calculate time in the future
      switch (unit) {
        case "minutes":
          targetDate = new Date(now.getTime() + value * 60 * 1000);
          break;
        case "hours":
          targetDate = new Date(now.getTime() + value * 60 * 60 * 1000);
          break;
        case "days":
          targetDate = new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
          break;
        default:
          targetDate = now;
      }
    }

    // Select all dates/times that match the criteria
    this.dataPoints.forEach((dataPoint) => {
      if (this.isValidDate(dataPoint.displayName)) {
        const dataDate = new Date(dataPoint.displayName);

        if (direction === "this") {
          // Select times within this period
          if (dataDate >= startDate && dataDate <= endDate) {
            dataPoint.selected = true;
          }
        } else if (direction === "ago") {
          // Select times from target time to now
          if (dataDate >= targetDate && dataDate <= now) {
            dataPoint.selected = true;
          }
        } else {
          // from_now
          // Select times from now to target time
          if (dataDate >= now && dataDate <= targetDate) {
            dataPoint.selected = true;
          }
        }
      }
    });

    // Apply selection
    const selectedIds = this.dataPoints
      .filter((dp) => dp.selected)
      .map((dp) => dp.selectionId);

    if (selectedIds.length > 0) {
      this.selectionManager.select(selectedIds);
    } else {
      // When no data matches the filter, create a "null selection" to ensure no data is shown
      // rather than showing all data (which is what clear() does)
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
    }

    // Update header status
    let statusText: string;
    if (direction === "this") {
      statusText = `This ${unit.slice(0, -1)}`; // Remove 's' from end (minutes -> minute)
    } else {
      statusText = `${value} ${unit} ${direction}`;
    }
    this.updateHeaderWithFilterStatus(
      statusText,
      "relative time",
      selectedIds.length
    );
  }

  private isValidDate(dateString: string): boolean {
    const date = new Date(dateString);
    return !isNaN(date.getTime());
  }

  private formatDateForInput(dateString: string): string {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "";
    }
    return date.toISOString().split("T")[0];
  }

  private normalizeDate(date: Date, granularity: string): Date {
    const normalized = new Date(date);

    switch (granularity) {
      case "year":
        normalized.setMonth(0, 1);
        normalized.setHours(0, 0, 0, 0);
        break;
      case "month":
        normalized.setDate(1);
        normalized.setHours(0, 0, 0, 0);
        break;
      case "date":
      default:
        normalized.setHours(0, 0, 0, 0);
        break;
    }

    return normalized;
  }

  private compareDates(date1: Date, date2: Date, granularity: string): number {
    const norm1 = this.normalizeDate(date1, granularity);
    const norm2 = this.normalizeDate(date2, granularity);
    return norm1.getTime() - norm2.getTime();
  }

  private updateDateFromSlider(
    percentage: number,
    dateInput: HTMLInputElement
  ) {
    if (this.dataPoints.length === 0) return;

    // Get the date range from the sorted data
    const firstDate = new Date(this.dataPoints[0].displayName);
    const lastDate = new Date(
      this.dataPoints[this.dataPoints.length - 1].displayName
    );

    // Check if we have valid dates
    if (isNaN(firstDate.getTime()) || isNaN(lastDate.getTime())) {
      // Fallback to index-based selection for non-date data
      const maxIndex = this.dataPoints.length - 1;
      const index = Math.round((percentage / 100) * maxIndex);

      if (index >= 0 && index < this.dataPoints.length) {
        const dataPoint = this.dataPoints[index];
        dateInput.value = dataPoint.displayName;
      }
      return;
    }

    // Interpolate between first and last date based on percentage
    const totalTimeSpan = lastDate.getTime() - firstDate.getTime();
    const targetTime = firstDate.getTime() + totalTimeSpan * (percentage / 100);
    const targetDate = new Date(targetTime);

    // Format the interpolated date for the input
    const formattedDate = this.formatDateForInput(targetDate.toISOString());
    if (formattedDate) {
      dateInput.value = formattedDate;
    }
  }

  private updateSliderPosition(
    selectedDate: string,
    sliderHandle: HTMLElement
  ) {
    if (this.dataPoints.length === 0) return;

    const selectedDateObj = new Date(selectedDate);
    if (isNaN(selectedDateObj.getTime())) return;

    // Get the date range from the sorted data
    const firstDate = new Date(this.dataPoints[0].displayName);
    const lastDate = new Date(
      this.dataPoints[this.dataPoints.length - 1].displayName
    );

    if (isNaN(firstDate.getTime()) || isNaN(lastDate.getTime())) return;

    // Calculate the percentage position of the selected date
    const totalTimeSpan = lastDate.getTime() - firstDate.getTime();
    const selectedTimeSpan = selectedDateObj.getTime() - firstDate.getTime();
    const percentage =
      totalTimeSpan > 0 ? (selectedTimeSpan / totalTimeSpan) * 100 : 0;

    // Clamp percentage between 0 and 100
    const clampedPercentage = Math.max(0, Math.min(100, percentage));

    // Update slider handle position
    sliderHandle.style.left = clampedPercentage + "%";
  }

  private handleDateSelection(selectedDate: string, style: string) {
    console.log("handleDateSelection called:", { selectedDate, style });

    if (
      !this.categoryColumn ||
      !this.dataPoints ||
      this.dataPoints.length === 0
    ) {
      console.log("No category column or data points available");
      return;
    }

    const selectedDateObj = new Date(selectedDate);
    if (isNaN(selectedDateObj.getTime())) {
      console.log("Invalid date:", selectedDate);
      return;
    }

    // Get the granularity setting
    const granularity = this.formattingSettings.slicerSettings.granularity.value
      .value as string;
    const enableTimeSlicer =
      this.formattingSettings.slicerSettings.enableTimeSlicer.value;
    const timeValue = this.formattingSettings.slicerSettings.timeValue.value;

    console.log("Filtering by granularity:", granularity);
    console.log("Time slicer enabled:", enableTimeSlicer);
    console.log("Time value:", timeValue);

    // Create the comparison date/time
    let selectedDateTime: Date;
    if (enableTimeSlicer && timeValue && this.isValidTime(timeValue)) {
      selectedDateTime = this.combineDateTime(selectedDate, timeValue);
    } else {
      selectedDateTime = selectedDateObj;
    }

    console.log("Selected date object:", selectedDateTime);

    // Reset all selections first
    this.dataPoints.forEach((dataPoint) => {
      dataPoint.selected = false;
    });

    // Create array to hold selection IDs for filtering
    const selectionIds: ISelectionId[] = [];

    // Handle selection based on style and granularity
    if (style === "before") {
      // Select all dates before or equal to selected date/time
      this.dataPoints.forEach((dataPoint, index) => {
        if (this.isValidDate(dataPoint.displayName)) {
          const dataDate = new Date(dataPoint.displayName);
          const comparison = this.compareDateTimes(
            dataDate,
            selectedDateTime,
            granularity
          );
          if (comparison <= 0) {
            dataPoint.selected = true;
            selectionIds.push(dataPoint.selectionId);
          }
        }
      });
    } else if (style === "after") {
      // Select all dates after or equal to selected date/time
      this.dataPoints.forEach((dataPoint, index) => {
        if (this.isValidDate(dataPoint.displayName)) {
          const dataDate = new Date(dataPoint.displayName);
          const comparison = this.compareDateTimes(
            dataDate,
            selectedDateTime,
            granularity
          );
          if (comparison >= 0) {
            dataPoint.selected = true;
            selectionIds.push(dataPoint.selectionId);
          }
        }
      });
    }

    console.log("Selection IDs to apply:", selectionIds.length);
    console.log(
      "Selected data points:",
      this.dataPoints.filter((dp) => dp.selected).length
    );

    // Apply the filter using selection manager
    if (selectionIds.length > 0) {
      console.log("Applying filter with", selectionIds.length, "items");
      this.selectionManager
        .select(selectionIds, false)
        .then(() => {
          console.log("Filter applied successfully");
          // Update the header to show filter status
          this.updateHeaderWithFilterStatus(
            selectedDate,
            style,
            selectionIds.length
          );
        })
        .catch((error) => {
          console.error("Error applying filter:", error);
        });
    } else {
      console.log("No data matches. Selecting empty array to blank visuals.");
      this.selectionManager.select([], false);
      this.selectionManager.clear();
      this.updateHeaderWithFilterStatus(selectedDate, style, 0);
    }

    // Log for debugging
    console.log("Date selection complete:", {
      selectedDate: selectedDate,
      style: style,
      granularity: granularity,
      selectedCount: selectionIds.length,
      totalCount: this.dataPoints.length,
      selectionIds: selectionIds,
      dataPoints: this.dataPoints
    });
  }

  private isValidTime(timeString: string): boolean {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(timeString);
  }

  private updateDataBasedOnDateTime() {
    // This method will be called when time changes
    // It will re-filter the data based on both date and time
    const slicerSettings = this.formattingSettings.slicerSettings;
    const enableTimeSlicer = slicerSettings.enableTimeSlicer.value;

    if (enableTimeSlicer) {
      // Re-render values with time consideration
      this.renderValues();
    }
  }

  private combineDateTime(dateStr: string, timeStr: string): Date {
    // Combine date and time strings into a single Date object
    const date = new Date(dateStr);
    if (timeStr && this.isValidTime(timeStr)) {
      const [hours, minutes] = timeStr.split(":").map(Number);
      date.setHours(hours, minutes, 0, 0);
    }
    return date;
  }

  private compareDateTimes(
    date1: Date,
    date2: Date,
    granularity: string
  ): number {
    // Compare dates with time consideration
    const enableTimeSlicer =
      this.formattingSettings.slicerSettings.enableTimeSlicer.value;

    if (enableTimeSlicer) {
      // Compare with time precision
      return date1.getTime() - date2.getTime();
    } else {
      // Use existing date comparison logic
      return this.compareDates(date1, date2, granularity);
    }
  }

  private updateHeaderWithFilterStatus(
    selectedDate: string,
    filterType: string,
    count: number
  ) {
    // Update header to show filter status without item count
    const headerSettings = this.formattingSettings.slicerHeader;
    const slicerSettings = this.formattingSettings.slicerSettings;

    if (headerSettings.show.value) {
      const headerTitle = this.headerContainer.querySelector(
        ".slicer-header-title"
      ) as HTMLElement;
      if (headerTitle) {
        let headerText = "";

        // Add custom title first if provided
        if (
          headerSettings.titleText.value &&
          headerSettings.titleText.value.trim() !== ""
        ) {
          headerText += headerSettings.titleText.value;
        }

        // Add style name after custom title if enabled
        if (headerSettings.showStyleName.value) {
          const currentStyle = slicerSettings.style.value.value as string;
          const styleDisplayName = this.getStyleDisplayName(currentStyle);

          if (headerText) {
            headerText += "  " + styleDisplayName; // Double space between title and style
          } else {
            headerText += styleDisplayName;
          }

          // Add filter info only if style name is shown and there's a filter active
          if (selectedDate && count > 0) {
            headerText += ` (${selectedDate})`;
          }
        } else {
          // If style name is not shown, don't show filter info either
          // Just show the header text as is
        }

        headerTitle.textContent = headerText;
      }
    }
  }

  public getFormattingModel(): powerbi.visuals.FormattingModel {
    const formattingModel = this.formattingSettingsService.buildFormattingModel(
      this.formattingSettings
    );

    // Only show selection panel for tile, dropdown, or list styles
    const currentStyle = this.formattingSettings.slicerSettings.style.value
      .value as string;
    const supportedStyles = ["list", "dropdown", "tiles"];
    let showSelectionPanel = false;
    for (let i = 0; i < supportedStyles.length; i++) {
      if (supportedStyles[i] === currentStyle) {
        showSelectionPanel = true;
        break;
      }
    }

    if (!showSelectionPanel) {
      // Remove the selection card if the style doesn't support it
      let selectionCardIndex = -1;
      for (let i = 0; i < formattingModel.cards.length; i++) {
        if ((formattingModel.cards[i] as any).name === "selection") {
          selectionCardIndex = i;
          break;
        }
      }
      if (selectionCardIndex !== -1) {
        formattingModel.cards.splice(selectionCardIndex, 1);
      }
    }

    // Show/hide tile color settings based on whether tiles style is selected
    let slicerSettingsCard: any = null;
    for (let i = 0; i < formattingModel.cards.length; i++) {
      if ((formattingModel.cards[i] as any).name === "slicerSettings") {
        slicerSettingsCard = formattingModel.cards[i];
        break;
      }
    }

    if (slicerSettingsCard && (slicerSettingsCard as any).slices) {
      const slices = (slicerSettingsCard as any).slices;
      const isTilesStyle = currentStyle === "tiles";

      // Find tile color slices and set their visibility
      slices.forEach((slice: any) => {
        if (
          slice.name === "tileSelectedColor" ||
          slice.name === "tileUnselectedColor" ||
          slice.name === "tileBorderColor" ||
          slice.name === "tileSelectedBorderColor"
        ) {
          slice.visible = isTilesStyle;
        }
      });
    }

    return formattingModel;
  }

  private applyTileStyles(
    tile: HTMLElement,
    valuesSettings: any,
    tilesLayout: string,
    isSelectAll: boolean,
    isSelected: boolean
  ) {
    console.log("applyTileStyles called - using default gray colors");

    // Simple gray color scheme
    let selectedColor = "#6c757d";
    let unselectedColor = "#f5f5f5";
    let borderColor = "#d0d0d0";
    let selectedBorderColor = "#5a6268";

    console.log("Final color values:", {
      selectedColor,
      unselectedColor,
      borderColor,
      selectedBorderColor,
      isSelected,
      isSelectAll,
    });

    // Set CSS custom properties on the tile element for CSS to use
    tile.style.setProperty("--tile-selected-color", selectedColor);
    tile.style.setProperty("--tile-unselected-color", unselectedColor);
    tile.style.setProperty("--tile-border-color", borderColor);
    tile.style.setProperty("--tile-selected-border-color", selectedBorderColor);
    tile.style.setProperty("--tile-selected-text-color", "#ffffff");
    tile.style.setProperty(
      "--tile-text-color",
      valuesSettings?.fontColor?.value?.value || "#333"
    );
    tile.style.setProperty(
      "--tile-hover-color",
      this.lightenColor(unselectedColor, 0.1)
    );
    tile.style.setProperty("--tile-hover-border-color", "#999");
    tile.style.setProperty(
      "--tile-selected-hover-color",
      this.darkenColor(selectedColor, 0.1)
    );

    // Also apply direct styles as backup to ensure colors work
    if (isSelected) {
      tile.style.backgroundColor = selectedColor;
      tile.style.color = "#ffffff";
      tile.style.borderColor = selectedBorderColor;
      tile.style.borderWidth = "3px";
      tile.style.borderStyle = "solid";
    } else {
      tile.style.backgroundColor = unselectedColor;
      tile.style.color = valuesSettings?.fontColor?.value?.value || "#333";
      tile.style.borderColor = borderColor;
      tile.style.borderWidth = "2px";
      tile.style.borderStyle = "solid";
    }

    console.log(`Tile ${isSelectAll ? "SELECT-ALL" : "REGULAR"} styled with:`, {
      backgroundColor: tile.style.backgroundColor,
      borderColor: tile.style.borderColor,
      borderWidth: tile.style.borderWidth,
      color: tile.style.color,
      isSelected,
    });

    // Apply CSS classes for styling (CSS will use the custom properties)
    if (isSelected) {
      tile.classList.add("selected");
    } else {
      tile.classList.remove("selected");
    }

    // Apply basic font properties that CSS can't handle from settings
    tile.style.fontSize = valuesSettings.textSize.value + "px";
    tile.style.fontFamily = valuesSettings.fontFamily.value;
    tile.style.fontWeight = valuesSettings.bold.value ? "bold" : "normal";

    console.log("Applied tile styles with CSS custom properties and classes");
  }

  private updateSelectionStates() {
    console.log("updateSelectionStates called");

    // Update only the visual state of checkboxes without full re-render to preserve scroll position
    const checkboxes = this.valuesContainer.querySelectorAll(
      'input[type="checkbox"]'
    );
    const valueItems = this.valuesContainer.querySelectorAll(
      ".slicer-value-item-with-checkbox, .dropdown-item"
    );
    const tiles = this.valuesContainer.querySelectorAll(
      ".slicer-tile:not(.select-all-tile)"
    );
    const selectAllItem =
      this.valuesContainer.querySelector(".select-all-item");
    const selectAllTile =
      this.valuesContainer.querySelector(".select-all-tile");

    // Check if we have a "Select All" item (first checkbox)
    let dataPointStartIndex = 0;
    if (selectAllItem) {
      const selectAllCheckbox = selectAllItem.querySelector(
        'input[type="checkbox"]'
      ) as HTMLInputElement;
      const selectAllText = selectAllItem.querySelector(
        "span"
      ) as HTMLSpanElement;
      const allSelected = this.dataPoints.every((dp) => dp.selected);

      if (selectAllCheckbox) {
        selectAllCheckbox.checked = allSelected;
      }
      if (selectAllText) {
        selectAllText.textContent = allSelected ? "Deselect All" : "Select All";
      }
      dataPointStartIndex = 1; // Skip the first checkbox since it's "Select All"
    }

    // Update "Select All" tile if present
    if (selectAllTile) {
      const allSelected = this.dataPoints.every((dp) => dp.selected);
      selectAllTile.textContent = allSelected ? "Deselect All" : "Select All";

      // Apply simple gray colors
      this.applySimpleTileStyles(selectAllTile as HTMLElement, allSelected);
    }

    // Update data point checkboxes to match current selection state
    for (
      let i = dataPointStartIndex;
      i < checkboxes.length && i - dataPointStartIndex < this.dataPoints.length;
      i++
    ) {
      const inputElement = checkboxes[i] as HTMLInputElement;
      const dataPointIndex = i - dataPointStartIndex;
      inputElement.checked = this.dataPoints[dataPointIndex].selected;
    }

    // Update visual styling for selected items
    valueItems.forEach((item, index) => {
      const itemElement = item as HTMLElement;
      // Skip the select all item for data point styling
      const dataPointIndex = selectAllItem ? index - 1 : index;
      if (dataPointIndex >= 0 && dataPointIndex < this.dataPoints.length) {
        if (this.dataPoints[dataPointIndex].selected) {
          itemElement.classList.add("selected");
        } else {
          itemElement.classList.remove("selected");
        }
      }
    });

    // Update tiles styling using simple gray colors
    tiles.forEach((tile, index) => {
      const tileElement = tile as HTMLElement;
      if (index < this.dataPoints.length) {
        const dataPoint = this.dataPoints[index];

        console.log(`Updating tile ${index}, selected: ${dataPoint.selected}`);

        // Apply simple gray colors
        this.applySimpleTileStyles(tileElement, dataPoint.selected);

        console.log(`Updated tile ${index} colors:`, {
          selected: dataPoint.selected,
          backgroundColor: tileElement.style.backgroundColor,
          borderColor: tileElement.style.borderColor,
          className: tileElement.className,
        });
      }
    });
  }

  private lightenColor(color: string, amount: number): string {
    // Convert hex to RGB
    const hex = color.replace("#", "");
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);

    // Lighten by adding to RGB values
    const newR = Math.min(255, Math.round(r + (255 - r) * amount));
    const newG = Math.min(255, Math.round(g + (255 - g) * amount));
    const newB = Math.min(255, Math.round(b + (255 - b) * amount));

    // Convert back to hex
    return (
      "#" +
      this.padStart(newR.toString(16), 2, "0") +
      this.padStart(newG.toString(16), 2, "0") +
      this.padStart(newB.toString(16), 2, "0")
    );
  }

  private padStart(
    str: string,
    targetLength: number,
    padString: string
  ): string {
    while (str.length < targetLength) {
      str = padString + str;
    }
    return str;
  }

  private darkenColor(color: string, amount: number): string {
    // Convert hex to RGB
    const hex = color.replace("#", "");
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);

    // Darken by reducing RGB values
    const newR = Math.max(0, Math.round(r * (1 - amount)));
    const newG = Math.max(0, Math.round(g * (1 - amount)));
    const newB = Math.max(0, Math.round(b * (1 - amount)));

    // Convert back to hex
    return (
      "#" +
      this.padStart(newR.toString(16), 2, "0") +
      this.padStart(newG.toString(16), 2, "0") +
      this.padStart(newB.toString(16), 2, "0")
    );
  }

  private restoreInputValues(preservedInputValues: any) {
    console.log("Restoring input values:", preservedInputValues);

    const currentStyle = this.formattingSettings.slicerSettings.style.value
      .value as string;

    try {
      // Restore date inputs
      if (
        preservedInputValues.dateValues &&
        preservedInputValues.dateValues.length > 0
      ) {
        const dateInputs = this.valuesContainer?.querySelectorAll(
          'input[type="date"]'
        ) as NodeListOf<HTMLInputElement>;
        if (dateInputs && dateInputs.length > 0) {
          preservedInputValues.dateValues.forEach(
            (value: string, index: number) => {
              if (dateInputs[index] && value) {
                dateInputs[index].value = value;
                console.log(`Restored date input ${index}:`, value);

                // Don't trigger change events during resize - just restore values
                // The filtering state is already preserved through dataPoints selections
              }
            }
          );
        }
      }

      // Restore time inputs
      if (
        preservedInputValues.timeValues &&
        preservedInputValues.timeValues.length > 0
      ) {
        const timeInputs = this.valuesContainer?.querySelectorAll(
          'input[type="time"]'
        ) as NodeListOf<HTMLInputElement>;
        if (timeInputs && timeInputs.length > 0) {
          preservedInputValues.timeValues.forEach(
            (value: string, index: number) => {
              if (timeInputs[index] && value) {
                timeInputs[index].value = value;
                console.log(`Restored time input ${index}:`, value);

                // Don't trigger change events during resize
              }
            }
          );
        }
      }

      // Restore select inputs (for relative styles)
      if (
        preservedInputValues.selectValues &&
        preservedInputValues.selectValues.length > 0
      ) {
        const selectInputs = this.valuesContainer?.querySelectorAll(
          "select"
        ) as NodeListOf<HTMLSelectElement>;
        if (selectInputs && selectInputs.length > 0) {
          preservedInputValues.selectValues.forEach(
            (value: string, index: number) => {
              if (selectInputs[index] && value) {
                selectInputs[index].value = value;
                console.log(`Restored select input ${index}:`, value);

                // Don't trigger change events during resize
              }
            }
          );
        }
      }

      // Restore number inputs (for relative styles)
      if (
        preservedInputValues.numberValues &&
        preservedInputValues.numberValues.length > 0
      ) {
        const numberInputs = this.valuesContainer?.querySelectorAll(
          'input[type="number"]'
        ) as NodeListOf<HTMLInputElement>;
        if (numberInputs && numberInputs.length > 0) {
          preservedInputValues.numberValues.forEach(
            (value: string, index: number) => {
              if (numberInputs[index] && value) {
                numberInputs[index].value = value;
                console.log(`Restored number input ${index}:`, value);

                // Don't trigger change events during resize
              }
            }
          );
        }
      }

      console.log(
        "Input values restoration completed for style:",
        currentStyle
      );
    } catch (error) {
      console.error("Error restoring input values:", error);
    }
  }

  private reapplyFilterFromCurrentInputs() {
    console.log("Reapplying filter from current inputs during resize");

    const currentStyle = this.formattingSettings.slicerSettings.style.value
      .value as string;

    try {
      if (currentStyle === "before" || currentStyle === "after") {
        // Handle range styles
        const dateInputs = this.valuesContainer?.querySelectorAll(
          'input[type="date"]'
        ) as NodeListOf<HTMLInputElement>;
        if (dateInputs && dateInputs.length > 0 && dateInputs[0].value) {
          console.log(
            "Reapplying range filter for",
            currentStyle,
            "with date:",
            dateInputs[0].value
          );
          this.handleDateSelection(dateInputs[0].value, currentStyle);
        }
      } else if (currentStyle === "between") {
        // Handle between style
        const dateInputs = this.valuesContainer?.querySelectorAll(
          'input[type="date"]'
        ) as NodeListOf<HTMLInputElement>;
        if (
          dateInputs &&
          dateInputs.length >= 2 &&
          dateInputs[0].value &&
          dateInputs[1].value
        ) {
          console.log(
            "Reapplying between filter with dates:",
            dateInputs[0].value,
            "to",
            dateInputs[1].value
          );
          this.handleDateRangeSelection(
            dateInputs[0].value,
            dateInputs[1].value
          );
        }
      } else if (currentStyle === "relativeDate") {
        // Handle relative date style
        const numberInputs = this.valuesContainer?.querySelectorAll(
          'input[type="number"]'
        ) as NodeListOf<HTMLInputElement>;
        const selectInputs = this.valuesContainer?.querySelectorAll(
          "select"
        ) as NodeListOf<HTMLSelectElement>;

        if (
          numberInputs &&
          numberInputs.length > 0 &&
          selectInputs &&
          selectInputs.length >= 2
        ) {
          const value = parseInt(numberInputs[0].value) || 1;
          const unit = selectInputs[0].value;
          const direction = selectInputs[1].value;

          if (unit && direction) {
            console.log(
              "Reapplying relative date filter:",
              value,
              unit,
              direction
            );
            this.handleRelativeDateSelection(value, unit, direction);
          }
        }
      } else if (currentStyle === "relativeTime") {
        // Handle relative time style
        const numberInputs = this.valuesContainer?.querySelectorAll(
          'input[type="number"]'
        ) as NodeListOf<HTMLInputElement>;
        const selectInputs = this.valuesContainer?.querySelectorAll(
          "select"
        ) as NodeListOf<HTMLSelectElement>;

        if (
          numberInputs &&
          numberInputs.length > 0 &&
          selectInputs &&
          selectInputs.length >= 2
        ) {
          const value = parseInt(numberInputs[0].value) || 1;
          const unit = selectInputs[0].value;
          const direction = selectInputs[1].value;

          if (unit && direction) {
            console.log(
              "Reapplying relative time filter:",
              value,
              unit,
              direction
            );
            this.handleRelativeTimeSelection(value, unit, direction);
          }
        }
      } else if (
        currentStyle === "list" ||
        currentStyle === "dropdown" ||
        currentStyle === "tiles"
      ) {
        // For list-based styles, the selections are already preserved in dataPoints
        // Apply the selections to the selection manager
        console.log(
          "Reapplying selections for list-based style:",
          currentStyle
        );
        const selectedIds = this.dataPoints
          .filter((dp) => dp.selected)
          .map((dp) => dp.selectionId);
        if (selectedIds.length > 0) {
          this.selectionManager.select(selectedIds, false);
        } else {
          console.log("No data matches. Selecting empty array to blank visuals.");
          this.selectionManager.select([], false);
          this.selectionManager.clear();
        }
      }
    } catch (error) {
      console.error("Error reapplying filter from inputs:", error);
    }
  }
}