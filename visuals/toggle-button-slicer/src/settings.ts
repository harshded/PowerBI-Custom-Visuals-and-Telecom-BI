/*
 * Power BI Visualizations
 *
 * Copyright (c) Microsoft Corporation
 * All rights reserved.
 * MIT License
 */

"use strict";

import powerbi from "powerbi-visuals-api";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

// 1. Toggle Slicer - Core functionality
class ToggleSlicerCardSettings extends FormattingSettingsCard {
    // NEW: Setting to choose between 2-Way and 3-Way toggle
    toggleMode = new formattingSettings.ItemDropdown({
        name: "toggleMode",
        displayName: "Toggle Mode",
        items: [
            { displayName: "2-Way (On/Off)", value: "2way" },
            { displayName: "3-Way (On/Middle/Off)", value: "3way" }
        ],
        value: { displayName: "2-Way (On/Off)", value: "2way" }
    });

    showToggle = new formattingSettings.ToggleSwitch({
        name: "showToggle",
        displayName: "Show Filter Toggle",
        value: true
    });

    showLabel = new formattingSettings.ToggleSwitch({
        name: "showLabel",
        displayName: "Show Label",
        value: true
    });

    toggleLabel = new formattingSettings.TextInput({
        name: "toggleLabel",
        displayName: "Toggle Label",
        value: "Filter Toggle :",
        placeholder: "Enter label text"
    });

    showStatusText = new formattingSettings.ToggleSwitch({
        name: "showStatusText",
        displayName: "Show Status Text",
        value: true
    });

    // Renamed for clarity: This is for the "ON" or "Right" state
    filterValue = new formattingSettings.TextInput({
        name: "filterValue",
        displayName: "ON State Filter Values",
        value: "",
        placeholder: "Enter values separated by commas (e.g., Consumer, East, Manager)"
    });

    // This is for the "OFF" or "Left" state
    offStateFilterValue = new formattingSettings.TextInput({
        name: "offStateFilterValue",
        displayName: "OFF State Filter Values",
        value: "",
        placeholder: "Optional: Filter values for OFF state. Leave empty for 'All Data' in 2-Way mode."
    });

    offStateBackgroundColor = new formattingSettings.ColorPicker({
        name: "offStateBackgroundColor",
        displayName: "OFF State Background Color",
        value: { value: "#f8f9fa" }
    });

    activeStateBackgroundColor = new formattingSettings.ColorPicker({
        name: "activeStateBackgroundColor",
        displayName: "ON State Background Color",
        value: { value: "#d4edda" }
    });

    // NEW: Background color for the middle "All Data" state in 3-Way mode
    middleStateBackgroundColor = new formattingSettings.ColorPicker({
        name: "middleStateBackgroundColor",
        displayName: "Middle State Background Color (3-Way)",
        value: { value: "#e9ecef" }
    });

    // Hidden property for state persistence (not included in slices to keep it hidden)
    persistedState = new formattingSettings.TextInput({
        name: "persistedState",
        displayName: "Persisted State",
        value: "",
        placeholder: ""
    });


    name: string = "toggleSlicer";
    displayName: string = "Toggle Slicer";
    slices: Array<FormattingSettingsSlice> = [
        this.toggleMode, // New setting added here
        this.showToggle,
        this.showLabel,
        this.toggleLabel,
        this.showStatusText,
        this.filterValue,
        this.offStateFilterValue,
        this.offStateBackgroundColor,
        this.activeStateBackgroundColor,
        this.middleStateBackgroundColor // New setting added here
    ];
}

// 1b. Status Text Appearance - Styling for status text
class StatusTextCardSettings extends FormattingSettingsCard {
    onStateDisplayText = new formattingSettings.TextInput({
        name: "onStateDisplayText",
        displayName: "ON State Custom Display Text",
        value: "",
        placeholder: "Optional: Custom text for ON state"
    });

    offStateDisplayText = new formattingSettings.TextInput({
        name: "offStateDisplayText",
        displayName: "OFF State Custom Display Text",
        value: "",
        placeholder: "Optional: Custom text for OFF state"
    });

    // NEW: Custom text for the middle "All Data" state in 3-Way mode
    middleStateDisplayText = new formattingSettings.TextInput({
        name: "middleStateDisplayText",
        displayName: "Middle State Custom Display Text (3-Way)",
        value: "All Data",
        placeholder: "Optional: Custom text for Middle state"
    });

    statusTextFontSize = new formattingSettings.NumUpDown({
        name: "statusTextFontSize",
        displayName: "Status Text Font Size",
        value: 12
    });

    statusTextFontColor = new formattingSettings.ColorPicker({
        name: "statusTextFontColor",
        displayName: "Status Text Font Color",
        value: { value: "#495057" }
    });

    statusTextFontBold = new formattingSettings.ToggleSwitch({
        name: "statusTextFontBold",
        displayName: "Status Text Bold",
        value: false
    });

    statusTextBorderRadius = new formattingSettings.NumUpDown({
        name: "statusTextBorderRadius",
        displayName: "Status Text Border Radius",
        value: 4
    });

    name: string = "statusText";
    displayName: string = "Status Text Appearance";
    slices: Array<FormattingSettingsSlice> = [
        this.onStateDisplayText,
        this.offStateDisplayText,
        this.middleStateDisplayText, // New setting added here
        this.statusTextFontSize,
        this.statusTextFontColor,
        this.statusTextFontBold,
        this.statusTextBorderRadius
    ];
}

// 2. Slicer Header - Header/title customization (No changes needed here)
/*class SlicerHeaderCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show Header",
        value: true
    });

    title = new formattingSettings.TextInput({
        name: "title",
        displayName: "Header Title",
        value: "Filter",
        placeholder: "Enter header title"
    });

    fontFamily = new formattingSettings.ItemDropdown({
        name: "fontFamily",
        displayName: "Font Family",
        items: [
            { displayName: "Arial", value: "Arial" },
            { displayName: "Segoe UI", value: "Segoe UI" },
            { displayName: "Times New Roman", value: "Times New Roman" },
            { displayName: "Verdana", value: "Verdana" }
        ],
        value: { displayName: "Segoe UI", value: "Segoe UI" }
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Font Size",
        value: 14
    });

    fontBold = new formattingSettings.ToggleSwitch({
        name: "fontBold",
        displayName: "Bold",
        value: false
    });

    fontItalic = new formattingSettings.ToggleSwitch({
        name: "fontItalic",
        displayName: "Italic",
        value: false
    });

    fontUnderline = new formattingSettings.ToggleSwitch({
        name: "fontUnderline",
        displayName: "Underline",
        value: false
    });

    fontColor = new formattingSettings.ColorPicker({
        name: "fontColor",
        displayName: "Font Color",
        value: { value: "#000000" }
    });

    name: string = "slicerHeader";
    displayName: string = "Slicer Header";
    slices: Array<FormattingSettingsSlice> = [
        this.show,
        this.title,
        this.fontFamily,
        this.fontSize,
        this.fontBold,
        this.fontItalic,
        this.fontUnderline,
        this.fontColor
    ];
}*/

// 3. Toggle Appearance - Visual styling
class ToggleAppearanceCardSettings extends FormattingSettingsCard {
    // Renamed for clarity: This is for the "ON" or "Right" state
    activeColor = new formattingSettings.ColorPicker({
        name: "activeColor",
        displayName: "ON State Color",
        value: { value: "#4CAF50" }
    });

    // Renamed for clarity: This is for the "OFF" or "Left" state
    inactiveColor = new formattingSettings.ColorPicker({
        name: "inactiveColor",
        displayName: "OFF State Color",
        value: { value: "#f44336" } // Changed default to red for better distinction
    });

    // NEW: Color for the middle "All Data" state in 3-Way mode
    middleColor = new formattingSettings.ColorPicker({
        name: "middleColor",
        displayName: "Middle State Color (3-Way)",
        value: { value: "#ccc" }
    });


    toggleShape = new formattingSettings.ItemDropdown({
        name: "toggleShape",
        displayName: "Toggle Shape",
        items: [
            { displayName: "Rectangle", value: "rectangle" },
            { displayName: "Rounded Rectangle", value: "rounded-rectangle" },
            { displayName: "Pill", value: "pill" }
        ],
        value: { displayName: "Pill", value: "pill" }
    });

    toggleWidth = new formattingSettings.NumUpDown({
        name: "toggleWidth",
        displayName: "Toggle Width",
        value: 80 // Increased default width for 3-way
    });

    toggleHeight = new formattingSettings.NumUpDown({
        name: "toggleHeight",
        displayName: "Toggle Height",
        value: 30
    });

    sliderSize = new formattingSettings.NumUpDown({
        name: "sliderSize",
        displayName: "Slider Size (%)",
        value: 80
    });

    name: string = "toggleAppearance";
    displayName: string = "Toggle Appearance";
    slices: Array<FormattingSettingsSlice> = [
        this.activeColor,
        this.inactiveColor,
        this.middleColor, // New setting added here
        this.toggleShape,
        this.toggleWidth,
        this.toggleHeight,
        this.sliderSize
    ];
}

// 4. Border - Border styling (No changes needed here)
/*class BorderCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show Border",
        value: false
    });

    color = new formattingSettings.ColorPicker({
        name: "color",
        displayName: "Border Color",
        value: { value: "#333333" }
    });

    width = new formattingSettings.NumUpDown({
        name: "width",
        displayName: "Border Width",
        value: 2
    });

    style = new formattingSettings.ItemDropdown({
        name: "style",
        displayName: "Border Style",
        items: [
            { displayName: "Solid", value: "solid" },
            { displayName: "Dashed", value: "dashed" },
            { displayName: "Dotted", value: "dotted" }
        ],
        value: { displayName: "Solid", value: "solid" }
    });

    radius = new formattingSettings.NumUpDown({
        name: "radius",
        displayName: "Border Radius",
        value: 0
    });

    name: string = "border";
    displayName: string = "Border";
    slices: Array<FormattingSettingsSlice> = [
        this.show,
        this.color,
        this.width,
        this.style,
        this.radius
    ];
}

// 5. Background - Background controls (No changes needed here)
class BackgroundCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show Background",
        value: false
    });

    color = new formattingSettings.ColorPicker({
        name: "color",
        displayName: "Background Color",
        value: { value: "#FFFFFF" }
    });

    transparency = new formattingSettings.NumUpDown({
        name: "transparency",
        displayName: "Transparency (%)",
        value: 0
    });

    name: string = "background";
    displayName: string = "Background";
    slices: Array<FormattingSettingsSlice> = [
        this.show,
        this.color,
        this.transparency
    ];
}*/

// 6. General - General settings (No changes needed here)
class GeneralCardSettings extends FormattingSettingsCard {
    responsive = new formattingSettings.ToggleSwitch({
        name: "responsive",
        displayName: "Responsive",
        value: true
    });

    keepLayerOrder = new formattingSettings.ToggleSwitch({
        name: "keepLayerOrder",
        displayName: "Keep Layer Order",
        value: false
    });

    name: string = "general";
    displayName: string = "General";
    slices: Array<FormattingSettingsSlice> = [
        this.responsive,
        this.keepLayerOrder
    ];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    toggleSlicerCard = new ToggleSlicerCardSettings();
    statusTextCard = new StatusTextCardSettings();
   // slicerHeaderCard = new SlicerHeaderCardSettings();
    toggleAppearanceCard = new ToggleAppearanceCardSettings();
  //  borderCard = new BorderCardSettings();
    //backgroundCard = new BackgroundCardSettings();
    generalCard = new GeneralCardSettings();

    cards = [
        this.toggleSlicerCard,
        this.statusTextCard,
      //  this.slicerHeaderCard,
        this.toggleAppearanceCard,
       // this.borderCard,
       // this.backgroundCard,
        this.generalCard
    ];
}
