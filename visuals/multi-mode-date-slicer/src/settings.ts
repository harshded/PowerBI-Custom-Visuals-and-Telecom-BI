/*
 *  Power BI Visualizations
 *
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 *
 *  Permission is hereby gran    public showBackground = new formattingSettings.ToggleSwitch({
        name: "showBackground",
        displayName: "Show background",
        value: false
    });

    public backgroundColor = new formattingSettings.ColorPicker({
        name: "backgroundColor",
        displayName: "Background color",
        value: { value: "#ffffff" }
    });

    public showStyleName = new formattingSettings.ToggleSwitch({
        name: "showStyleName",
        displayName: "Show style name",
        value: true
    });

    public name: string = "slicerHeader";
    public displayName: string = "Header";
    public slices: Array<FormattingSettingsSlice> = [this.show, this.titleText, this.fontFamily, this.textSize, this.bold, this.italic, this.underline, this.fontColor, this.showBackground, this.backgroundColor, this.showStyleName];arge, to any person obtaining a copy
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

import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

/**
 * Slicer Settings Card
 */
class SlicerSettingsCardSettings extends FormattingSettingsCard {
    // Style dropdown
    public style = new formattingSettings.ItemDropdown({
        name: "style",
        displayName: "Style",
        items: [
            { value: "before", displayName: "Before" },
            { value: "after", displayName: "After" },
            { value: "between", displayName: "Between" },
            { value: "list", displayName: "List" },
            { value: "dropdown", displayName: "Dropdown" },
            { value: "tiles", displayName: "Tiles" },
            { value: "relativeDate", displayName: "Relative Date" },
            { value: "relativeTime", displayName: "Relative Time" }
        ],
        value: { value: "before", displayName: "Before" }
    });

    // Granularity dropdown
    public granularity = new formattingSettings.ItemDropdown({
        name: "granularity",
        displayName: "Granularity",
        items: [
            { value: "date", displayName: "Date" },
            { value: "month", displayName: "Month" },
            { value: "year", displayName: "Year" }
        ],
        value: { value: "date", displayName: "Date" }
    });

    // Calendar icon toggle
    public showCalendarIcon = new formattingSettings.ToggleSwitch({
        name: "showCalendarIcon",
        displayName: "Show calendar icon",
        value: true
    });

    // Time slicer toggle
    public enableTimeSlicer = new formattingSettings.ToggleSwitch({
        name: "enableTimeSlicer",
        displayName: "Enable time slicer",
        value: false
    });

    // Time input (only visible when time slicer is enabled)
    public timeValue = new formattingSettings.TextInput({
        name: "timeValue",
        displayName: "Time (HH:MM)",
        value: "00:00",
        placeholder: "HH:MM"
    });

    public name: string = "slicerSettings";
    public displayName: string = "Slicer Settings";
    public slices: Array<FormattingSettingsSlice> = [this.style, this.granularity, this.showCalendarIcon, this.enableTimeSlicer, this.timeValue];
}

/**
 * Slicer Header Card
 */
class SlicerHeaderCardSettings extends FormattingSettingsCard {
    public show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    public titleText = new formattingSettings.TextInput({
        name: "titleText",
        displayName: "Title text",
        value: "",
        placeholder: "Enter title"
    });

    public fontFamily = new formattingSettings.FontPicker({
        name: "fontFamily",
        displayName: "Font",
        value: "DIN"
    });

    public textSize = new formattingSettings.NumUpDown({
        name: "textSize",
        displayName: "Text size",
        value: 12
    });

    public bold = new formattingSettings.ToggleSwitch({
        name: "bold",
        displayName: "Bold",
        value: false
    });

    public italic = new formattingSettings.ToggleSwitch({
        name: "italic",
        displayName: "Italic",
        value: false
    });

    public underline = new formattingSettings.ToggleSwitch({
        name: "underline",
        displayName: "Underline",
        value: false
    });

    public fontColor = new formattingSettings.ColorPicker({
        name: "fontColor",
        displayName: "Font color",
        value: { value: "#000000" }
    });

    public showBackground = new formattingSettings.ToggleSwitch({
        name: "showBackground",
        displayName: "Show background",
        value: false
    });

    public backgroundColor = new formattingSettings.ColorPicker({
        name: "backgroundColor",
        displayName: "Background Color",
        value: { value: "#f5f5f5" }
    });

    public showStyleName = new formattingSettings.ToggleSwitch({
        name: "showStyleName",
        displayName: "Show style name",
        value: true
    });

    public name: string = "slicerHeader";
    public displayName: string = "Slicer header";
    public slices: Array<FormattingSettingsSlice> = [
        this.show,
        this.titleText,
        this.fontFamily,
        this.textSize,
        this.bold,
        this.italic,
        this.underline,
        this.fontColor,
        this.showBackground,
        this.backgroundColor,
        this.showStyleName
    ];
}

/**
 * Values Card
 */
class ValuesCardSettings extends FormattingSettingsCard {
    public fontColor = new formattingSettings.ColorPicker({
        name: "fontColor",
        displayName: "Font color",
        value: { value: "#000000" }
    });

    public showBackground = new formattingSettings.ToggleSwitch({
        name: "showBackground",
        displayName: "Show background",
        value: false
    });

    public background = new formattingSettings.ColorPicker({
        name: "background",
        displayName: "Background",
        value: { value: "#ffffff" }
    });

    public textSize = new formattingSettings.NumUpDown({
        name: "textSize",
        displayName: "Text size",
        value: 12
    });

    public fontFamily = new formattingSettings.FontPicker({
        name: "fontFamily",
        displayName: "Font family",
        value: "Arial"
    });

    public bold = new formattingSettings.ToggleSwitch({
        name: "bold",
        displayName: "Bold",
        value: false
    });

    public italic = new formattingSettings.ToggleSwitch({
        name: "italic",
        displayName: "Italic",
        value: false
    });

    public underline = new formattingSettings.ToggleSwitch({
        name: "underline",
        displayName: "Underline",
        value: false
    });

    public padding = new formattingSettings.NumUpDown({
        name: "padding",
        displayName: "Padding",
        value: 8
    });

    public name: string = "values";
    public displayName: string = "Values";
    public slices: Array<FormattingSettingsSlice> = [
        this.fontColor,
        this.showBackground,
        this.background,
        this.textSize,
        this.fontFamily,
        this.bold,
        this.italic,
        this.underline,
        this.padding
    ];
}

/**
 * Slider Card
 */
class SliderCardSettings extends FormattingSettingsCard {
    public show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    public color = new formattingSettings.ColorPicker({
        name: "color",
        displayName: "Handle color",
        value: { value: "#0078d4" }
    });

    public background = new formattingSettings.ColorPicker({
        name: "background",
        displayName: "Track background",
        value: { value: "#e0e0e0" }
    });

    public activeTrackColor = new formattingSettings.ColorPicker({
        name: "activeTrackColor",
        displayName: "Active track color",
        value: { value: "#0078d4" }
    });

    public handleSize = new formattingSettings.NumUpDown({
        name: "handleSize",
        displayName: "Handle size",
        value: 16
    });

    public trackHeight = new formattingSettings.NumUpDown({
        name: "trackHeight",
        displayName: "Track height",
        value: 4
    });

    public trackWidth = new formattingSettings.NumUpDown({
        name: "trackWidth",
        displayName: "Track width (%)",
        value: 100
    });

    public handleShape = new formattingSettings.ItemDropdown({
        name: "handleShape",
        displayName: "Handle shape",
        items: [
            { value: "circle", displayName: "Circle" },
            { value: "square", displayName: "Square" },
            { value: "diamond", displayName: "Diamond" }
        ],
        value: { value: "circle", displayName: "Circle" }
    });

    public name: string = "slider";
    public displayName: string = "Slider";
    public slices: Array<FormattingSettingsSlice> = [
        this.show,
        this.color,
        this.background,
        this.activeTrackColor,
        this.handleSize,
        this.trackHeight,
        this.trackWidth,
        this.handleShape
    ];
}

/**
 * Selection Card
 */
class SelectionCardSettings extends FormattingSettingsCard {
    public selectionMode = new formattingSettings.ItemDropdown({
        name: "selectionMode",
        displayName: "Selection mode",
        items: [
            { value: "single", displayName: "Single select" },
            { value: "multi", displayName: "Multi-select with CTRL" }
        ],
        value: { value: "multi", displayName: "Multi-select with CTRL" }
    });

    public showSelectAll = new formattingSettings.ToggleSwitch({
        name: "showSelectAll",
        displayName: "Show 'Select all' option",
        value: true
    });

    public name: string = "selection";
    public displayName: string = "Selection";
    public slices: Array<FormattingSettingsSlice> = [
        this.selectionMode,
        this.showSelectAll
    ];
}

/**
 * Data colors settings model
 */
export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    // Create formatting settings model formatting cards
    public slicerSettings: SlicerSettingsCardSettings = new SlicerSettingsCardSettings();
    public slicerHeader: SlicerHeaderCardSettings = new SlicerHeaderCardSettings();
    public values: ValuesCardSettings = new ValuesCardSettings();
    public slider: SliderCardSettings = new SliderCardSettings();
    public selection: SelectionCardSettings = new SelectionCardSettings();

    public cards: Array<FormattingSettingsCard> = [
        this.slicerSettings,
        this.slicerHeader,
        this.values,
        this.slider,
        this.selection
    ];
}
