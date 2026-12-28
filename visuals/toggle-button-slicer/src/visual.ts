/*
 * Power BI Visual CLI
 *
 * Copyright (c) Microsoft Corporation
 * All rights reserved.
 * MIT License
 */
"use strict";

import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import IVisualEventService = powerbi.extensibility.IVisualEventService;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import ISelectionId = powerbi.extensibility.ISelectionId;
import IPoint = powerbi.extensibility.IPoint;
import EnumerateVisualObjectInstancesOptions = powerbi.EnumerateVisualObjectInstancesOptions;

// Import models for proper cross-page filtering
import * as models from "powerbi-models";

import { VisualFormattingSettingsModel } from "./settings";

type ToggleState = "off" | "middle" | "on";

// Define interfaces to support copy and paste operations
interface IVisualCopyState {
  currentState: ToggleState;
  filterValues: {
    on: string[];
    off: string[];
  };
  settings?: any;
}

export class Visual implements IVisual {
  private target: HTMLElement;
  private formattingSettings: VisualFormattingSettingsModel;
  private formattingSettingsService: FormattingSettingsService;
  private selectionManager: ISelectionManager;
  private toggleContainer: HTMLElement;
  private toggleSwitch: HTMLElement;
  private statusIndicator: HTMLElement;
  private toggleLabel: HTMLElement;
  private host: powerbi.extensibility.visual.IVisualHost;
  private dataView: powerbi.DataView;
  private isPersistentStateLoaded: boolean = false;
  private persistedState: { currentState: ToggleState } = { currentState: "off" };
  

  // Default state is now 'off' for a more predictable start
  private currentState: ToggleState = "off";
  private events: IVisualEventService;
  private isFirstRun: boolean = true;
  private isApplyingOwnFilter: boolean = false; // Flag to prevent infinite loops in sync scenarios
  private lastKnownFilterValues: string[] = []; // Track last known filter state for cross-page sync
  private visibilityObserver: IntersectionObserver | null = null; // Observer for visibility changes
  private isVisible: boolean = true; // Track if visual is currently visible

  constructor(options: VisualConstructorOptions) {
    this.formattingSettingsService = new FormattingSettingsService();
    this.target = options.element;
    this.host = options.host;
    this.selectionManager = options.host.createSelectionManager();
    this.events = options.host.eventService;
    
    // Set up visibility observer to detect when visual becomes visible (page switching)
    this.setupVisibilityObserver();
    
    // Enhanced callback for sync slicer support - this is critical for sync slicer functionality
    this.selectionManager.registerOnSelectCallback((selectionIds: powerbi.extensibility.ISelectionId[]) => {
      // Don't process if this is our own selection to avoid infinite loops
      if (this.isApplyingOwnFilter) {
        return false;
      }
      
      // Process external selection changes for sync slicer support
      this.handleExternalSelectionChange(selectionIds);
      return false; // Return false to prevent default behavior
    });
    
    // Set up the target element to be selectable for copy-paste
    this.target.classList.add("powerbi-visual");
    this.target.style.outline = "none"; // Prevent outline when selected
    this.target.tabIndex = 0; // Make it focusable
    
    // Add keyboard handler at the container level for better accessibility and copy-paste support
    this.target.addEventListener("keydown", (e: KeyboardEvent) => {
      if (document.activeElement === this.target) {
        this.onKeyDown(e);
      }
    });
    
    // CRITICAL: Add copy-paste support for cross-visual state synchronization
    this.target.addEventListener("copy", (e: ClipboardEvent) => {
      e.preventDefault();
      const stateData = JSON.stringify({
        type: "toggleButtonState",
        state: this.currentState,
        timestamp: Date.now()
      });
      e.clipboardData?.setData("text/plain", stateData);
    });
    
    this.target.addEventListener("paste", (e: ClipboardEvent) => {
      e.preventDefault();
      try {
        const clipboardData = e.clipboardData?.getData("text/plain");
        if (clipboardData) {
          const data = JSON.parse(clipboardData);
          if (data.type === "toggleButtonState" && data.state) {
            this.currentState = data.state as ToggleState;
            this.persistToggleState();
            this.forceUIUpdateIfNeeded();
          }
        }
      } catch (error) {
        // Invalid clipboard data - ignore
      }
    });
    
    this.initializeVisual();
  }
  
  // Set up intersection observer to detect visibility changes (page switching)
  private setupVisibilityObserver(): void {
    if (typeof IntersectionObserver !== 'undefined') {
      this.visibilityObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const wasVisible = this.isVisible;
          this.isVisible = entry.isIntersecting;
          
          // If visual becomes visible after being hidden, force UI refresh
          if (!wasVisible && this.isVisible) {
            console.log('Visual became visible - forcing UI refresh for sync');
            setTimeout(() => {
              this.forceUIUpdateIfNeeded();
            }, 100);
          }
        });
      }, {
        threshold: 0.1 // Trigger when at least 10% of visual is visible
      });
      
      if (this.target) {
        this.visibilityObserver.observe(this.target);
      }
    }
  }
  
  // New method to handle external selection changes from sync slicers
  private handleExternalSelectionChange(_selectionIds: powerbi.extensibility.ISelectionId[]): void {
    // Check if we have a data view to work with
    if (!this.dataView || !this.formattingSettings) {
      return;
    }
    
    // Extract filter values from the current filter state
    const currentFilter = this.dataView.metadata?.objects?.general?.filter as any;
    let activeFilterValues: string[] = [];
    
    if (currentFilter) {
      if (currentFilter.values && Array.isArray(currentFilter.values)) {
        activeFilterValues = currentFilter.values.map((v: any) => v.toString().trim()).filter(Boolean);
      } else if (currentFilter.conditions && Array.isArray(currentFilter.conditions)) {
        activeFilterValues = currentFilter.conditions
          .map((c: any) => c.value?.toString().trim())
          .filter(Boolean);
      }
    }
    
    // Compare with our configured filter values to determine state
    const onValues = this.getOnStateFilterValues();
    const offValues = this.getOffStateFilterValues();
    
    let newState: ToggleState;
    const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value;
    
    if (activeFilterValues.length === 0) {
      // No filter active - set to default state
      newState = mode === '3way' ? 'middle' : 'off';
    } else if (this.arraysEqual(activeFilterValues, onValues)) {
      newState = "on";
    } else if (this.arraysEqual(activeFilterValues, offValues)) {
      newState = "off";
    } else {
      // Filter doesn't match our states - set to default
      newState = mode === '3way' ? 'middle' : 'off';
    }
    
    // Only update if state actually changed
    if (newState !== this.currentState) {
      this.currentState = newState;
      this.updateToggleAppearance();
      this.persistToggleState();
      
      // CRITICAL: Force UI update for cross-page sync
      this.forceUIUpdateIfNeeded();
    }
  }
  
  private initializeVisual(): void {
    while (this.target.firstChild) {
      this.target.removeChild(this.target.firstChild);
    }

    const mainContainer = document.createElement("div");
    mainContainer.className = "visual-container";

    this.createToggleSlicer(mainContainer);
    this.target.appendChild(mainContainer);
  }

  private createToggleSlicer(container: HTMLElement): void {
    this.toggleContainer = document.createElement("div");
    this.toggleContainer.className = "toggle-container";

    this.toggleLabel = document.createElement("span");
    this.toggleLabel.className = "toggle-label";

    this.toggleSwitch = document.createElement("div");
    this.toggleSwitch.className = "toggle-switch";

    const toggleSlider = document.createElement("div");
    toggleSlider.className = "toggle-slider";
    this.toggleSwitch.appendChild(toggleSlider);

    this.statusIndicator = document.createElement("span");
    this.statusIndicator.className = "status-indicator";

    // --- KEYBOARD NAVIGATION ---
    // 1. Make the switch focusable
    this.toggleSwitch.setAttribute("tabindex", "0");
    // 2. Set ARIA role for screen readers
    this.toggleSwitch.setAttribute("role", "switch");
    this.toggleSwitch.setAttribute("aria-checked", "false"); // Initial state

    // 3. Add event listeners for both click and keyboard events
    this.toggleSwitch.addEventListener("click", () => this.handleToggleClick());
    
    // REQUIRED: Add context menu support for marketplace certification
    this.toggleSwitch.addEventListener("contextmenu", (event: MouseEvent) => {
      event.preventDefault();
      const mousePoint: IPoint = {
        x: event.clientX,
        y: event.clientY
      };
      
      // Create a selection ID for context menu
      const selectionId = this.host.createSelectionIdBuilder().createSelectionId();
      
      // Show context menu - required for certification
      this.selectionManager.showContextMenu(selectionId, mousePoint);
    });
    
    // Enhanced keyboard navigation with arrow key support
    this.toggleSwitch.addEventListener("keydown", (event: KeyboardEvent) => {
      this.onKeyDown(event); // Use our comprehensive keyboard handler
    });

    this.toggleContainer.appendChild(this.toggleLabel);
    this.toggleContainer.appendChild(this.toggleSwitch);
    this.toggleContainer.appendChild(this.statusIndicator);
    container.appendChild(this.toggleContainer);
  }

  // Enhanced logic for handling clicks with immediate filter application
  private handleToggleClick(): void {
    const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value
      .value as "2way" | "3way";

    // Store previous state for comparison
    const previousState = this.currentState;

    if (mode === "3way") {
      // Cycle through 3 states: off -> middle -> on -> off
      switch (this.currentState) {
        case "off":
          this.currentState = "middle";
          break;
        case "middle":
          this.currentState = "on";
          break;
        case "on":
          this.currentState = "off";
          break;
      }
    } else {
      // 2-way mode
      // Toggle between 'on' and 'off'
      this.currentState = this.currentState === "on" ? "off" : "on";
    }

    // Only proceed if state actually changed to avoid unnecessary filter updates
    if (previousState !== this.currentState) {
      // First update UI
      this.updateToggleAppearance();
      
      // Set flag to indicate this is our own action
      this.isApplyingOwnFilter = true;
      
      // Then apply filter logic with immediate notification
      this.applySlicerLogic();
      
      // Persist the state after changing it
      this.persistToggleState();
      
      // Force rendering update to ensure changes are applied immediately for sync slicers
      requestAnimationFrame(() => {
        // Reset the flag after processing
        this.isApplyingOwnFilter = false;
        
        // Force host data refresh to ensure other visuals and sync slicers update
        if (this.host && typeof this.host.refreshHostData === 'function') {
          this.host.refreshHostData();
        }
      });
    }
  }

  // FIXED: Logic for applying the correct CSS class
  private updateToggleAppearance(): void {
    if (!this.toggleSwitch) return;

    const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value
      .value as "2way" | "3way";

    // Force remove all state classes with immediate DOM update
    this.toggleSwitch.classList.remove("state-off", "state-middle", "state-on");
    
    // Force a style recalculation
    this.toggleSwitch.offsetHeight;

    if (mode === "3way") {
      this.toggleSwitch.classList.add(`state-${this.currentState}`);
      // Set aria-checked to true only when in the 'on' state for 3-way toggle
      const isChecked = this.currentState === "on";
      this.toggleSwitch.setAttribute("aria-checked", isChecked.toString());
    } else {
      // In 2-way mode, we only use on and off states.
      if (this.currentState === "off") {
        this.toggleSwitch.classList.add("state-off");
        this.toggleSwitch.setAttribute("aria-checked", "false");
      } else {
        // 'on' state
        this.toggleSwitch.classList.add("state-on");
        this.toggleSwitch.setAttribute("aria-checked", "true");
      }
    }

    // Force another style recalculation after adding classes
    this.toggleSwitch.offsetHeight;
    
    this.updateColors();
    this.setStatusText();
    
    // REQUIRED: Add tooltip support for marketplace certification
    this.updateTooltip();
    
    // Additional DOM manipulation to ensure UI update is visible
    if (this.toggleSwitch) {
      // Briefly modify a style property to force visual refresh
      const currentTransform = this.toggleSwitch.style.transform;
      this.toggleSwitch.style.transform = 'translateZ(0)';
      setTimeout(() => {
        this.toggleSwitch.style.transform = currentTransform;
      }, 1);
    }
  }
  
  // REQUIRED: Tooltip support for marketplace certification
  private updateTooltip(): void {
    if (!this.toggleSwitch || !this.formattingSettings) return;
    
    const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value as "2way" | "3way";
    let tooltipText = "";
    
    switch (this.currentState) {
      case "off":
        tooltipText = `Toggle ${mode === "3way" ? "3-Way" : "2-Way"} Slicer: Currently OFF`;
        break;
      case "middle":
        tooltipText = "Toggle 3-Way Slicer: Currently showing ALL DATA";
        break;
      case "on":
        tooltipText = `Toggle ${mode === "3way" ? "3-Way" : "2-Way"} Slicer: Currently ON`;
        break;
    }
    
    // Add filter values to tooltip if available
    if (this.formattingSettings.toggleSlicerCard.filterValue?.value) {
      tooltipText += ` (Filtering: ${this.formattingSettings.toggleSlicerCard.filterValue.value})`;
    }
    
    this.toggleSwitch.title = tooltipText;
  }

  // Enhanced logic for applying filters in both modes with immediate update
  private applySlicerLogic(): void {
    // Don't attempt to apply filter logic if we don't have the data view yet
    if (!this.dataView || !this.dataView.categorical) {
      return;
    }
    
    const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value as "2way" | "3way";
    
    // First, clear any existing selections to ensure we're starting fresh
    this.selectionManager.clear();

    // Apply the appropriate filter based on mode and state
    if (mode === "3way") {
      // 3-WAY MODE LOGIC
      switch (this.currentState) {
        case "on":
          const onFilterValues = this.getOnStateFilterValues();
          if (onFilterValues.length > 0) {
            this.applySlicerFilterForSync(onFilterValues);
          } else {
            this.clearSlicerFilterForSync();
          }
          break;
        case "off":
          const offFilterValues = this.getOffStateFilterValues();
          if (offFilterValues.length > 0) {
            this.applySlicerFilterForSync(offFilterValues);
          } else {
            this.clearSlicerFilterForSync();
          }
          break;
        case "middle":
          this.clearSlicerFilterForSync();
          break;
      }
    } else {
      // 2-WAY MODE LOGIC
      if (this.currentState === "on") {
        const onFilterValues = this.getOnStateFilterValues();
        if (onFilterValues.length > 0) {
          this.applySlicerFilterForSync(onFilterValues);
        } else {
          this.clearSlicerFilterForSync();
        }
      } else {
        // currentState is 'off'
        const offFilterValues2Way = this.getOffStateFilterValues();
        if (offFilterValues2Way.length > 0) {
          this.applySlicerFilterForSync(offFilterValues2Way);
        } else {
          this.clearSlicerFilterForSync();
        }
      }
    }
    
    // After applying the filter, persist the toggle state
    this.persistToggleState();
  }

  // Enhanced method to apply filters that works with both local and cross-page filtering
  private applySlicerFilterForSync(filterValues: string[]): void {
    if (!this.dataView?.categorical?.categories?.length) {
      return;
    }

    // Set flag to prevent processing our own filter changes
    this.isApplyingOwnFilter = true;

    try {
      // Create selection IDs for local filtering (same page)
      const selectionIds = this.createSelectionIdsForValues(filterValues);
      
      // Apply selection to selection manager for local behavior
      this.selectionManager.select(selectionIds, false);
      
      // For cross-page filtering, create an advanced filter that looks across all columns
      const categories = this.dataView.categorical.categories;
      
      // Create conditions for each column that might contain our values
      const conditions: any[] = [];
      
      categories.forEach(category => {
        const categoryValues = category.values || [];
        
        // Find which of our filter values exist in this specific category/column
        filterValues.forEach(filterValue => {
          const lowerFilterValue = filterValue.toLowerCase().trim();
          const hasMatch = categoryValues.some(val => 
            val?.toString().toLowerCase().trim() === lowerFilterValue
          );
          
          if (hasMatch) {
            const target: models.IFilterTarget = {
              table: category.source.queryName?.split('.')[0] || category.source.displayName,
              column: category.source.displayName
            };
            
            conditions.push({
              target: target,
              operator: "In",
              values: [filterValue]
            });
          }
        });
      });
      
      if (conditions.length > 0) {
        // Create a comprehensive filter that combines all conditions
        // For now, let's use the primary column approach but with all values
        const primarySource = categories[0].source;
        const target: models.IFilterTarget = {
          table: primarySource.queryName?.split('.')[0] || primarySource.displayName,
          column: primarySource.displayName
        };
        
        // Apply a basic filter that will work with the selection IDs we created
        const basicFilter = new models.BasicFilter(
          target,
          "In",
          filterValues
        );
        
        this.host.applyJsonFilter(basicFilter, "general", "filter", powerbi.FilterAction.merge);
      }
      
    } finally {
      // Reset the flag after a short delay to ensure the filter has been processed
      setTimeout(() => {
        this.isApplyingOwnFilter = false;
      }, 100);
    }
  }

  // Enhanced method to clear filters that works with both local and cross-page filtering
  private clearSlicerFilterForSync(): void {
    // Set flag to prevent processing our own filter changes
    this.isApplyingOwnFilter = true;
    
    try {
      // Clear selection manager for local behavior
      this.selectionManager.clear();
      
      // Remove the filter completely for cross-page sync
      this.host.applyJsonFilter(null, "general", "filter", powerbi.FilterAction.remove);
      
    } finally {
      // Reset the flag after a short delay
      setTimeout(() => {
        this.isApplyingOwnFilter = false;
      }, 100);
    }
  }
  
  // Enhanced helper method to create selection IDs for multiple filter values across multiple fields
  private createSelectionIdsForValues(filterValues: string[]): powerbi.extensibility.ISelectionId[] {
    if (!this.dataView?.categorical?.categories?.length) {
      return [];
    }
    
    const categories = this.dataView.categorical.categories;
    const totalRows = categories[0]?.values?.length || 0;
    const validSelectionIds: powerbi.extensibility.ISelectionId[] = [];
    
    // Convert all filter values to lowercase for case-insensitive comparison
    const lowerFilterValues = filterValues.map(v => v.toLowerCase().trim());
    
    for (let rowIndex = 0; rowIndex < totalRows; rowIndex++) {
      // Get all values from this row across all categories/columns
      const rowValues: string[] = categories
        .map((cat) => cat.values[rowIndex]?.toString().toLowerCase().trim())
        .filter(Boolean);
        
      // Check if ALL filter values exist in this row (across different columns)
      // This ensures that for "corporate, east" we find rows that have BOTH values
      const hasAllValues = lowerFilterValues.every(filterVal => 
        rowValues.includes(filterVal)
      );
      
      if (hasAllValues) {
        // Create selection ID for the primary category (first category)
        // This approach works better with Power BI's filtering system
        const selectionId = this.host
          .createSelectionIdBuilder()
          .withCategory(categories[0], rowIndex)
          .createSelectionId();
        validSelectionIds.push(selectionId);
      }
    }
    
    return validSelectionIds;
  }

  private getOnStateFilterValues(): string[] {
    const filterValues =
      this.formattingSettings?.toggleSlicerCard?.filterValue?.value || "";
    return filterValues
      .split(",")
      .map((v) => v.trim())
      .filter((v) => v !== "");
  }

  private getOffStateFilterValues(): string[] {
    const filterValues =
      this.formattingSettings?.toggleSlicerCard?.offStateFilterValue?.value ||
      "";
    return filterValues
      .split(",")
      .map((v) => v.trim())
      .filter((v) => v !== "");
  }

  // Force UI update when state changes from external sources
  private forceUIUpdateIfNeeded(): void {
    // Force immediate UI update for cross-page sync with multiple layers
    this.updateToggleAppearance();
    this.setStatusText();
    
    // Force DOM reflow to ensure changes are applied
    if (this.toggleSwitch) {
      this.toggleSwitch.offsetHeight; // Force reflow
    }
    
    // Schedule multiple updates with increasing delays to handle Power BI's async operations
    setTimeout(() => {
      this.updateToggleAppearance();
      this.setStatusText();
      
      // Force another reflow
      if (this.toggleSwitch) {
        this.toggleSwitch.offsetHeight;
      }
    }, 50);
    
    // Additional delayed update for stubborn sync issues
    setTimeout(() => {
      this.updateToggleAppearance();
      this.setStatusText();
      
      // Trigger a visual property change to force Power BI to notice
      if (this.toggleContainer) {
        const currentOpacity = this.toggleContainer.style.opacity || '1';
        this.toggleContainer.style.opacity = '0.99';
        setTimeout(() => {
          this.toggleContainer.style.opacity = currentOpacity;
        }, 10);
      }
    }, 200);
    
    // Final update after Power BI has settled
    setTimeout(() => {
      this.updateToggleAppearance();
      this.setStatusText();
    }, 500);
  }

   private syncStateFromFilter(): void {
    // Get the filter from the data view metadata
    const filter = this.dataView.metadata?.objects?.general?.filter as any;

    if (!filter) {
        // No filter active, check if we have persisted state before using defaults
        if (this.isPersistentStateLoaded) {
            return; // Use the persisted state instead
        }
        
        // Default to middle or off based on the mode
        const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value;
        const newState = mode === '3way' ? 'middle' : 'off';
        
        if (this.currentState !== newState) {
          this.currentState = newState;
        }
        return;
    }

    // Extract filter values from various possible filter formats
    let filterValues: string[] = [];
    
    if (filter.values && Array.isArray(filter.values)) {
      // Basic filter format (most common for sync slicers)
      filterValues = filter.values.map((v: any) => v.toString().trim()).filter(Boolean);
    } else if (filter.conditions && Array.isArray(filter.conditions)) {
      // Advanced filter format
      filterValues = filter.conditions
        .map((c: any) => c.value?.toString().trim())
        .filter(Boolean);
    } else if (typeof filter === 'object' && filter.operator === "In" && filter.values) {
      // Direct sync slicer format
      filterValues = filter.values.map((v: any) => v.toString().trim()).filter(Boolean);
    }

    // If no values extracted, treat as no filter
    if (filterValues.length === 0) {
        const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value;
        const newState = mode === '3way' ? 'middle' : 'off';
        
        if (this.currentState !== newState) {
          this.currentState = newState;
        }
        return;
    }

    const onValues = this.getOnStateFilterValues();
    const offValues = this.getOffStateFilterValues();
    
    let newState: ToggleState = this.currentState;
    
    // Compare filter values with our configured states
    if (onValues.length > 0 && this.arraysEqual(filterValues, onValues)) {
        newState = "on";
    } else if (offValues.length > 0 && this.arraysEqual(filterValues, offValues)) {
        newState = "off";
    } else {
        // Filter doesn't match our states - default based on mode
        const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value;
        newState = mode === '3way' ? 'middle' : 'off';
    }
    
    // Only update if state actually changed
    if (this.currentState !== newState) {
      this.currentState = newState;
      // Persist the synced state and force UI update for cross-page sync
      this.persistToggleState();
      
      // CRITICAL: Force immediate UI update for cross-page sync
      this.forceUIUpdateIfNeeded();
    }
}

// Helper method to compare arrays regardless of order
private arraysEqual(arr1: string[], arr2: string[]): boolean {
    if (!arr1 || !arr2) return false;
    if (arr1.length !== arr2.length) return false;
    
    const sorted1 = [...arr1].sort();
    const sorted2 = [...arr2].sort();
    
    return JSON.stringify(sorted1) === JSON.stringify(sorted2);
}
 

  // Persist state in Power BI's state manager
  public persistToggleState(): void {
    const properties = {
      toggle: {
        currentState: this.currentState
      }
    };

    // Store this in the persistedState property (which is hidden from UI)
    const stateString = JSON.stringify(properties);
    
    // Use the hidden persistedState property for cross-page sync
    const objectInstance: powerbi.VisualObjectInstance = {
      objectName: "persistedState",
      selector: null,
      properties: {
        state: stateString
      }
    };

    // Add it to persist properties for cross-page sync
    const instances: powerbi.VisualObjectInstancesToPersist = {
      merge: [objectInstance]
    };

    // Persist the state across pages
    this.host.persistProperties(instances);
    
    // Also use the hidden settings property for additional persistence
    if (this.formattingSettings?.toggleSlicerCard?.persistedState) {
      this.formattingSettings.toggleSlicerCard.persistedState.value = stateString;
    }
  }

  // Attempt to load persisted state from Power BI
  public loadPersistedState(): void {
    let stateLoaded = false;
    const previousPersistedState = this.persistedState.currentState;
    
    // First try to load from the hidden persistedState property
    if (this.formattingSettings?.toggleSlicerCard?.persistedState?.value) {
      try {
        const state = JSON.parse(this.formattingSettings.toggleSlicerCard.persistedState.value);
        if (state.toggle && state.toggle.currentState) {
          const stateValue = state.toggle.currentState as ToggleState;
          if (stateValue === "off" || stateValue === "middle" || stateValue === "on") {
            this.persistedState.currentState = stateValue;
            this.isPersistentStateLoaded = true;
            stateLoaded = true;
          }
        }
      } catch (error) {
        // Continue to try metadata objects
      }
    }
    
    // If not loaded from hidden property, try metadata objects
    if (!stateLoaded && this.dataView && this.dataView.metadata && this.dataView.metadata.objects) {
      const objects = this.dataView.metadata.objects;
      
      if (objects.persistedState && objects.persistedState["state"]) {
        try {
          const state = JSON.parse(objects.persistedState["state"] as string);
          if (state.toggle && state.toggle.currentState) {
            const stateValue = state.toggle.currentState as ToggleState;
            if (stateValue === "off" || stateValue === "middle" || stateValue === "on") {
              this.persistedState.currentState = stateValue;
              this.isPersistentStateLoaded = true;
            }
          }
        } catch (error) {
          // Error parsing saved state - ignore and use default
          console.error("Error parsing persisted state:", error);
        }
      }
    }
    
    // CRITICAL: Force UI update if persisted state changed (cross-page sync)
    if (stateLoaded && previousPersistedState !== this.persistedState.currentState) {
      console.log(`Cross-page state change detected: ${previousPersistedState} -> ${this.persistedState.currentState}`);
      // Force immediate visual update for cross-page state changes
      setTimeout(() => {
        this.currentState = this.persistedState.currentState;
        this.forceUIUpdateIfNeeded();
      }, 5);
    }
  }

  public update(options: VisualUpdateOptions) {
    this.events.renderingStarted(options);
    if (!options.dataViews || !options.dataViews[0]) {
        this.events.renderingFinished(options); 
        return;
    }

    this.dataView = options.dataViews[0];
    this.formattingSettings =
      this.formattingSettingsService.populateFormattingSettingsModel(
        VisualFormattingSettingsModel,
        this.dataView
      );
    
    // CRITICAL: Check if this is a cross-page sync update
    const isDataUpdate = (options.type & powerbi.VisualUpdateType.Data) === powerbi.VisualUpdateType.Data;
    const isFilterUpdate = options.dataViews[0].metadata?.isDataFilterApplied === true;
    const isResizeUpdate = (options.type & powerbi.VisualUpdateType.Resize) === powerbi.VisualUpdateType.Resize;
    const isViewModeUpdate = (options.type & powerbi.VisualUpdateType.ViewMode) === powerbi.VisualUpdateType.ViewMode;
    const isCrossPageSync = isDataUpdate && isFilterUpdate && !this.isApplyingOwnFilter;
    
    // Detect page visibility changes (which can indicate page switching)
    const isPageVisibilityChange = isViewModeUpdate || isResizeUpdate;
    
    // Try to load persisted state first
    this.loadPersistedState();
    
    // Check for existing filter (this is critical for sync slicer support)
    const existingFilter = this.dataView.metadata?.objects?.general?.filter as any;
    
    // Extract current filter values for comparison
    let currentFilterValues: string[] = [];
    if (existingFilter) {
      if (existingFilter.values && Array.isArray(existingFilter.values)) {
        currentFilterValues = existingFilter.values.map((v: any) => v.toString().trim()).filter(Boolean);
      } else if (existingFilter.conditions && Array.isArray(existingFilter.conditions)) {
        currentFilterValues = existingFilter.conditions
          .map((c: any) => c.value?.toString().trim())
          .filter(Boolean);
      }
    }
    
    // Detect if filter changed from another page (cross-page sync detection)
    const filterChanged = !this.arraysEqual(currentFilterValues, this.lastKnownFilterValues);
    this.lastKnownFilterValues = [...currentFilterValues];
    
    // Enhanced sync logic - always check for external filter changes unless we're applying our own
    if (!this.isApplyingOwnFilter || filterChanged) {
      const previousState = this.currentState;
      
      if (existingFilter) {
        // There's an active filter - sync our state to match it
        this.syncStateFromFilter();
      } else {
        // No active filter - set to default state unless we have persisted state
        if (!this.isPersistentStateLoaded) {
          const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value.value;
          const newState = mode === '3way' ? 'middle' : 'off';
          
          // Only update if state actually changed
          if (this.currentState !== newState) {
            this.currentState = newState;
          }
        }
      }
      
      // If state changed due to external sync, update appearance immediately
      if (previousState !== this.currentState || filterChanged || isCrossPageSync || isPageVisibilityChange) {
        this.updateToggleAppearance();
        
        // CRITICAL: Force UI update for cross-page sync when state changes from external sources
        if (filterChanged || previousState !== this.currentState || isCrossPageSync) {
          this.forceUIUpdateIfNeeded();
          
          // Additional force update for cross-page sync scenarios
          if (isCrossPageSync) {
            console.log('Cross-page sync detected - forcing immediate UI update');
            // Double force-update for stubborn cross-page sync issues
            setTimeout(() => {
              this.updateToggleAppearance();
              this.setStatusText();
            }, 10);
          }
        }
        
        // Force UI refresh when page becomes visible again
        if (isPageVisibilityChange) {
          console.log('Page visibility change detected - refreshing UI');
          setTimeout(() => {
            this.forceUIUpdateIfNeeded();
          }, 100);
        }
      }
    }
    
    // Handle first run scenario
    if (this.isPersistentStateLoaded) {
      // If we have loaded a persisted state, use it but don't apply filters
      this.currentState = this.persistedState.currentState;
      this.isPersistentStateLoaded = false; // Reset the flag
    }
    
    if (this.isFirstRun) {
      this.isFirstRun = false;
    }

    this.applyAllFormatting();
    
    // Only apply slicer logic if this is our own action
    // This prevents conflicts with sync slicer updates
    if (this.isApplyingOwnFilter) {
      this.applySlicerLogic();
    }
    
    this.events.renderingFinished(options);
  }

  private applyAllFormatting(): void {
    this.updateToggleVisibility();
    this.updateToggleLabel();
    this.updateStatusTextVisibility();
    this.updateToggleSizeAndShape();
    this.updateColors();
    this.updateToggleAppearance();
   // this.updateSlicerHeader();
    //this.updateBorderSettings();
   // this.updateBackgroundSettings();
  }

  private updateToggleVisibility(): void {
    const showToggle =
      this.formattingSettings.toggleSlicerCard.showToggle.value;
    this.toggleContainer.style.display = showToggle ? "flex" : "none";
  }

  private updateToggleLabel(): void {
    const { showLabel, toggleLabel } = this.formattingSettings.toggleSlicerCard;
    this.toggleLabel.style.display = showLabel.value ? "inline" : "none";
    this.toggleLabel.textContent = toggleLabel.value + "";
  }

  private updateStatusTextVisibility(): void {
    const showStatusText =
      this.formattingSettings.toggleSlicerCard.showStatusText.value;
    this.statusIndicator.style.display = showStatusText
      ? "inline-block"
      : "none";
  }

  // FIXED: Logic for displaying status text in both modes

  private setStatusText(): void {
    if (!this.statusIndicator) return;

    const mode = this.formattingSettings.toggleSlicerCard.toggleMode.value
      .value as "2way" | "3way";
    const { statusTextCard, toggleSlicerCard } = this.formattingSettings;
    let text = "";
    let bgColor = "";

    if (mode === "3way") {
      switch (this.currentState) {
        case "on":
          text =
            statusTextCard.onStateDisplayText.value ||
            `Filter: ${toggleSlicerCard.filterValue.value}`;
          if (
            !statusTextCard.onStateDisplayText.value &&
            !toggleSlicerCard.filterValue.value
          ) {
            text = "Enter Filter Value";
          }
          bgColor = toggleSlicerCard.activeStateBackgroundColor.value.value;
          break;
        case "off":
          text =
            statusTextCard.offStateDisplayText.value ||
            `Filter: ${toggleSlicerCard.offStateFilterValue.value}`;
          if (
            !statusTextCard.offStateDisplayText.value &&
            !toggleSlicerCard.offStateFilterValue.value
          ) {
            text = "Enter Filter Value";
          }
          bgColor = toggleSlicerCard.offStateBackgroundColor.value.value;
          break;
        case "middle":
          text = statusTextCard.middleStateDisplayText.value || "All Data";
          bgColor = toggleSlicerCard.middleStateBackgroundColor.value.value;
          break;
      }
    } else {
      // 2-WAY MODE
      if (this.currentState === "on") {
        text =
          statusTextCard.onStateDisplayText.value ||
          `Filter: ${toggleSlicerCard.filterValue.value}`;
        if (
          !statusTextCard.onStateDisplayText.value &&
          !toggleSlicerCard.filterValue.value
        ) {
          text = "Enter Filter Value";
        }
        bgColor = toggleSlicerCard.activeStateBackgroundColor.value.value;
      } else {
        // currentState is 'off'
        const offFilterValues = this.getOffStateFilterValues();
        if (offFilterValues.length > 0) {
          text =
            statusTextCard.offStateDisplayText.value ||
            `Filter: ${toggleSlicerCard.offStateFilterValue.value}`;
        } else {
          text = "All Data";
        }
        bgColor = toggleSlicerCard.offStateBackgroundColor.value.value;
      }
    }

    this.statusIndicator.textContent = text;
    this.applyStatusTextStyling(bgColor);
  }
 private updateColors(): void {
    const themeColors = this.host.colorPalette;

    // The 'isHighContrast' property is directly on the colorPalette object
    const isHighContrast = themeColors.isHighContrast;

    // The theme colors are also directly on the colorPalette object
    const textColor = themeColors.foreground.value;
    this.toggleLabel.style.color = textColor;

    const { activeColor, inactiveColor, middleColor } = this.formattingSettings.toggleAppearanceCard;

    const onStateColor = isHighContrast ? themeColors.foreground.value : activeColor.value.value;
    const offStateColor = isHighContrast ? themeColors.foreground.value : inactiveColor.value.value;
    const middleStateColor = isHighContrast ? themeColors.background.value : middleColor.value.value;
    const sliderColor = isHighContrast ? themeColors.background.value : "white";
    const sliderBorder = isHighContrast ? `1px solid ${themeColors.foreground.value}` : "none";

    this.toggleSwitch.style.setProperty('--on-state-color', onStateColor);
    this.toggleSwitch.style.setProperty('--off-state-color', offStateColor);
    this.toggleSwitch.style.setProperty('--middle-state-color', middleStateColor);

    const slider = this.toggleSwitch.querySelector('.toggle-slider') as HTMLElement;
    if (slider) {
        slider.style.backgroundColor = sliderColor;
        slider.style.border = sliderBorder;
    }
}

private applyStatusTextStyling(backgroundColor: string): void {
    const themeColors = this.host.colorPalette;
    const isHighContrast = themeColors.isHighContrast;
    const { statusTextCard } = this.formattingSettings;

    // Determine colors based on contrast mode
    const finalBgColor = isHighContrast ? themeColors.background.value : backgroundColor;
    const finalFontColor = isHighContrast ? themeColors.foreground.value : statusTextCard.statusTextFontColor.value.value;
    const finalBorderColor = isHighContrast ? themeColors.foreground.value : "#dee2e6";

    // Apply styles
    this.statusIndicator.style.backgroundColor = finalBgColor;
    this.statusIndicator.style.color = finalFontColor;
    this.statusIndicator.style.border = `1px solid ${finalBorderColor}`;
    this.statusIndicator.style.fontSize = `${statusTextCard.statusTextFontSize.value}px`;
    this.statusIndicator.style.fontWeight = statusTextCard.statusTextFontBold.value ? "bold" : "normal";
    this.statusIndicator.style.borderRadius = `${statusTextCard.statusTextBorderRadius.value}px`;
    this.statusIndicator.style.padding = "4px 8px";
}

 /* private updateToggleColors(): void {
    const { activeColor, inactiveColor, middleColor } =
      this.formattingSettings.toggleAppearanceCard;
    this.toggleSwitch.style.setProperty(
      "--on-state-color",
      activeColor.value.value
    );
    this.toggleSwitch.style.setProperty(
      "--off-state-color",
      inactiveColor.value.value
    );
    this.toggleSwitch.style.setProperty(
      "--middle-state-color",
      middleColor.value.value
    );
  }*/

  private updateToggleSizeAndShape(): void {
    const { toggleWidth, toggleHeight, toggleShape } =
      this.formattingSettings.toggleAppearanceCard;
    this.toggleSwitch.style.width = `${toggleWidth.value}px`;
    this.toggleSwitch.style.height = `${toggleHeight.value}px`;

    this.toggleSwitch.classList.remove(
      "shape-rectangle",
      "shape-rounded-rectangle",
      "shape-pill"
    );
    this.toggleSwitch.classList.add(`shape-${toggleShape.value.value}`);

    this.updateSliderSizeAndPosition();
  }

  private updateSliderSizeAndPosition(): void {
    const slider = this.toggleSwitch.querySelector(
      ".toggle-slider"
    ) as HTMLElement;
    if (!slider) return;

    const { toggleWidth, toggleHeight, sliderSize } =
      this.formattingSettings.toggleAppearanceCard;
    // Removed borderCard reference
    const availableHeight = toggleHeight.value - 4;
    const sliderHeightPx = Math.max(
      availableHeight * (sliderSize.value / 100),
      10
    );
    const sliderWidthPx = sliderHeightPx;

    slider.style.width = `${sliderWidthPx}px`;
    slider.style.height = `${sliderHeightPx}px`;

    const padding = 2;
    const totalSwitchWidth = toggleWidth.value;

    const offTranslateX = padding;
    const onTranslateX = totalSwitchWidth - sliderWidthPx - padding;
    const middleTranslateX = totalSwitchWidth / 2 - sliderWidthPx / 2;

    this.toggleSwitch.style.setProperty(
      "--off-translateX",
      `${offTranslateX}px`
    );
    this.toggleSwitch.style.setProperty(
      "--middle-translateX",
      `${middleTranslateX}px`
    );
    this.toggleSwitch.style.setProperty("--on-translateX", `${onTranslateX}px`);
  }

  /*private updateSlicerHeader(): void {
    let headerElement = this.target.querySelector(
      ".slicer-header"
    ) as HTMLElement;
    const { slicerHeaderCard } = this.formattingSettings;

    if (slicerHeaderCard.show.value) {
      if (!headerElement) {
        headerElement = document.createElement("div");
        headerElement.className = "slicer-header";
        this.target.insertBefore(headerElement, this.target.firstChild);
      }
      headerElement.style.display = "block";
      headerElement.textContent = slicerHeaderCard.title.value;
    } else if (headerElement) {
      headerElement.style.display = "none";
    }
  }*/

 /* private updateBorderSettings(): void {
    const mainContainer = this.target.querySelector(
      ".visual-container"
    ) as HTMLElement;
    const { borderCard } = this.formattingSettings;
    if (borderCard.show.value) {
      mainContainer.style.border = `${borderCard.width.value}px ${borderCard.style.value.value} ${borderCard.color.value.value}`;
      mainContainer.style.borderRadius = `${borderCard.radius.value}px`;
    } else {
      mainContainer.style.border = "none";
    }
  }*/

 /* private updateBackgroundSettings(): void {
    const mainContainer = this.target.querySelector(
      ".visual-container"
    ) as HTMLElement;
    const { backgroundCard } = this.formattingSettings;
    if (backgroundCard.show.value) {
      const { color, transparency } = backgroundCard;
      const alpha = (100 - transparency.value) / 100;
      const rgb = this.hexToRgb(color.value.value);
      mainContainer.style.backgroundColor = rgb
        ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`
        : color.value.value;
    } else {
      mainContainer.style.backgroundColor = "transparent";
    }
  }*/

  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null;
  }

  public getFormattingModel(): powerbi.visuals.FormattingModel {
    return this.formattingSettingsService.buildFormattingModel(
      this.formattingSettings
    );
  }

  // Support for persisting state across sessions/copies with enhanced object enumeration
  public enumerateObjectInstances(options: EnumerateVisualObjectInstancesOptions): powerbi.VisualObjectInstanceEnumeration {
    if (options.objectName === "persistedState") {
      const properties = {
        toggle: {
          currentState: this.currentState
        }
      };

      return [{
        objectName: options.objectName,
        properties: {
          state: JSON.stringify(properties)
        },
        selector: null
      }];
    }

    // Return null to allow Power BI to use default object instances
    return null;
  }
  
  // Enhanced support for copy-paste operations - returns serializable state
  public getVisualState(): IVisualCopyState {
    return {
      currentState: this.currentState,
      filterValues: {
        on: this.getOnStateFilterValues(),
        off: this.getOffStateFilterValues()
      },
      settings: this.formattingSettings
    };
  }
  
  // Support for restoring visual state during paste operations
  public setVisualState(state: IVisualCopyState): void {
    if (!state) return;
    
    // Restore the toggle state
    if (state.currentState) {
      this.currentState = state.currentState;
    }
    
    // Restore formatting settings if available
    if (state.settings) {
      // Apply any customizable settings that were copied
      if (state.settings.toggleSlicerCard) {
        const toggleCard = state.settings.toggleSlicerCard;
        
        // Restore filter values if they exist in the settings
        if (toggleCard.filterValue && toggleCard.filterValue.value) {
          this.formattingSettings.toggleSlicerCard.filterValue.value = 
            toggleCard.filterValue.value;
        }
        
        if (toggleCard.offStateFilterValue && toggleCard.offStateFilterValue.value) {
          this.formattingSettings.toggleSlicerCard.offStateFilterValue.value = 
            toggleCard.offStateFilterValue.value;
        }
      }
    }
    
    // Update UI and apply filters based on the restored state
    this.updateToggleAppearance();
    this.applySlicerLogic();
  }
  
  // Supports retrieving and restoring state from clipboard
  public getSaveData(): IVisualCopyState {
    return this.getVisualState();
  }
  
  public loadSaveData(data: IVisualCopyState): void {
    this.setVisualState(data);
  }
  
  // Enhanced method to handle keyboard interactions with copy-paste support
  public onKeyDown(e: KeyboardEvent): void {
    // Support for copy/paste keyboard shortcuts
    if (e.ctrlKey && e.key === "c") {
      // Explicitly handle copy operations
      // Note: The actual copy operation is handled by Power BI through the getVisualState/getSaveData methods
      e.preventDefault();
      // Visual feedback that copy operation was triggered
      this.showCopyFeedback();
      return;
    } else if (e.ctrlKey && e.key === "v") {
      // Explicitly handle paste operations
      // Note: The actual paste operation is handled by Power BI through the setVisualState/loadSaveData methods
      e.preventDefault();
      // Visual feedback that paste operation was triggered
      this.showPasteFeedback();
      return;
    }
    
    // Handle standard keyboard interactions for accessibility
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.handleToggleClick();
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      // Move to the next state
      if (this.currentState === "off") {
        this.currentState = this.formattingSettings.toggleSlicerCard.toggleMode.value.value === "3way" ? "middle" : "on";
      } else if (this.currentState === "middle") {
        this.currentState = "on";
      }
      this.updateToggleAppearance();
      this.applySlicerLogic();
      this.persistToggleState();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      // Move to the previous state
      if (this.currentState === "on") {
        this.currentState = this.formattingSettings.toggleSlicerCard.toggleMode.value.value === "3way" ? "middle" : "off";
      } else if (this.currentState === "middle") {
        this.currentState = "off";
      }
      this.updateToggleAppearance();
      this.applySlicerLogic();
      this.persistToggleState();
    }
  }
  
  // Helper methods for providing visual feedback during copy/paste operations
  private showCopyFeedback(): void {
    // Add a brief visual indication that copy was triggered
    this.target.style.outline = "2px solid #0078d4"; // Microsoft blue
    setTimeout(() => {
      this.target.style.outline = "none";
    }, 300);
  }
  
  // Cleanup method to dispose of observers and listeners
  public destroy(): void {
    if (this.visibilityObserver) {
      this.visibilityObserver.disconnect();
      this.visibilityObserver = null;
    }
  }
  
  private showPasteFeedback(): void {
    // Add a brief visual indication that paste was triggered
    this.target.style.outline = "2px solid #107c10"; // Microsoft green
    setTimeout(() => {
      this.target.style.outline = "none";
    }, 300);
  }
}