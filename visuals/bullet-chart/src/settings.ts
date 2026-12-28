/*
 *  Power BI Visualizations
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

import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

/**
 * General Formatting Card
 */
class GeneralCardSettings extends FormattingSettingsCard {
    orientation = new formattingSettings.ItemDropdown({
        name: "orientation",
        displayName: "Orientation",
        items: [
            { value: "horizontal", displayName: "Horizontal" },
            { value: "vertical", displayName: "Vertical" }
        ],
        value: { value: "horizontal", displayName: "Horizontal" }
    });

    minimumBulletHeight = new formattingSettings.NumUpDown({
        name: "minimumBulletHeight",
        displayName: "Minimum bullet height",
        value: 20
    });

    maximumBulletHeight = new formattingSettings.NumUpDown({
        name: "maximumBulletHeight",
        displayName: "Maximum bullet height",
        value: 50
    });

    bulletSpacing = new formattingSettings.NumUpDown({
        name: "bulletSpacing",
        displayName: "Bullet spacing",
        value: 5
    });

    maxRowsToRetrieve = new formattingSettings.ItemDropdown({
        name: "maxRowsToRetrieve",
        displayName: "Max rows to retrieve",
        items: [
            { value: "all", displayName: "All rows" },
            { value: "100", displayName: "Top 100" },
            { value: "1000", displayName: "Top 1000" },
            { value: "10000", displayName: "Top 10000" }
        ],
        value: { value: "all", displayName: "All rows" }
    });

    numberFormatting = new formattingSettings.ItemDropdown({
        name: "numberFormatting",
        displayName: "Number formatting",
        items: [
            { value: "standard", displayName: "123,456,789" },
            { value: "none", displayName: "123456789" },
            { value: "european", displayName: "123.456.789" },
            { value: "spaces", displayName: "123 456 789" }
        ],
        value: { value: "standard", displayName: "123,456,789" }
    });

    dateLocalization = new formattingSettings.ItemDropdown({
        name: "dateLocalization",
        displayName: "Date localization",
        items: [
            { value: "en-US", displayName: "en-US" },
            { value: "en-GB", displayName: "en-GB" },
            { value: "de-DE", displayName: "de-DE" },
            { value: "fr-FR", displayName: "fr-FR" },
            { value: "es-ES", displayName: "es-ES" },
            { value: "it-IT", displayName: "it-IT" },
            { value: "ja-JP", displayName: "ja-JP" },
            { value: "zh-CN", displayName: "zh-CN" }
        ],
        value: { value: "en-US", displayName: "en-US" }
    });

    responsive = new formattingSettings.ToggleSwitch({
        name: "responsive",
        displayName: "Responsive",
        value: true
    });

    keepLayerOrder = new formattingSettings.ToggleSwitch({
        name: "keepLayerOrder",
        displayName: "Keep layer order",
        value: true
    });

    properties = new formattingSettings.ToggleSwitch({
        name: "properties",
        displayName: "Properties",
        value: true
    });

    name: string = "general";
    displayName: string = "General";
    slices: Array<FormattingSettingsSlice> = [
        this.orientation,
        this.minimumBulletHeight,
        this.maximumBulletHeight,
        this.bulletSpacing,
        this.maxRowsToRetrieve,
        this.numberFormatting,
        this.dateLocalization,
        this.responsive,
        this.keepLayerOrder,
        this.properties
    ];
}

/**
 * Category Axis Formatting Card
 */
class CategoryAxisCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    text = new formattingSettings.ItemDropdown({
        name: "text",
        displayName: "Text",
        items: [
            { value: "auto", displayName: "Auto" },
            { value: "on", displayName: "On" },
            { value: "off", displayName: "Off" }
        ],
        value: { value: "auto", displayName: "Auto" }
    });

    showEntireText = new formattingSettings.ToggleSwitch({
        name: "showEntireText",
        displayName: "Show entire text",
        value: true
    });

    sizePercent = new formattingSettings.NumUpDown({
        name: "sizePercent",
        displayName: "Size %",
        value: 0
    });

    fontFamily = new formattingSettings.ItemDropdown({
        name: "fontFamily",
        displayName: "Font family",
        items: [
            { value: "Arial", displayName: "Arial" },
            { value: "Segoe UI", displayName: "Segoe UI" },
            { value: "Times New Roman", displayName: "Times New Roman" },
            { value: "Calibri", displayName: "Calibri" },
            { value: "Verdana", displayName: "Verdana" },
            { value: "Helvetica", displayName: "Helvetica" }
        ],
        value: { value: "Segoe UI", displayName: "Segoe UI" }
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text size",
        value: 9
    });

    fontColor = new formattingSettings.ColorPicker({
        name: "fontColor",
        displayName: "Color",
        value: { value: "#000000" }
    });

    position = new formattingSettings.ItemDropdown({
        name: "position",
        displayName: "Position",
        items: [
            { value: "left", displayName: "Left" },
            { value: "right", displayName: "Right" }
        ],
        value: { value: "left", displayName: "Left" }
    });

    scale = new formattingSettings.ItemDropdown({
        name: "scale",
        displayName: "Scale",
        items: [
            { value: "linear", displayName: "Linear" },
            { value: "log", displayName: "Log" }
        ],
        value: { value: "linear", displayName: "Linear" }
    });

    name: string = "categoryAxis";
    displayName: string = "Category Axis";
    slices: Array<FormattingSettingsSlice> = [
        this.show,
        this.text,
        this.showEntireText,
        this.sizePercent,
        this.fontFamily,
        this.fontSize,
        this.fontColor,
        this.position,
        this.scale
    ];
}

/**
 * Value Axis Formatting Card
 */
class ValueAxisCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    position = new formattingSettings.ItemDropdown({
        name: "position",
        displayName: "Position",
        items: [
            { value: "left", displayName: "Left" },
            { value: "right", displayName: "Right" },
            { value: "backward", displayName: "Backward" }
        ],
        value: { value: "left", displayName: "Left" }
    });

    scale = new formattingSettings.ItemDropdown({
        name: "scale",
        displayName: "Scale",
        items: [
            { value: "linear", displayName: "Linear" },
            { value: "log", displayName: "Log" }
        ],
        value: { value: "linear", displayName: "Linear" }
    });

    start = new formattingSettings.NumUpDown({
        name: "start",
        displayName: "Start",
        value: 0
    });

    end = new formattingSettings.NumUpDown({
        name: "end",
        displayName: "End",
        value: 100
    });

    fontFamily = new formattingSettings.ItemDropdown({
        name: "fontFamily",
        displayName: "Font family",
        items: [
            { value: "Arial", displayName: "Arial" },
            { value: "Segoe UI", displayName: "Segoe UI" },
            { value: "Times New Roman", displayName: "Times New Roman" },
            { value: "Calibri", displayName: "Calibri" },
            { value: "Verdana", displayName: "Verdana" },
            { value: "Helvetica", displayName: "Helvetica" }
        ],
        value: { value: "Segoe UI", displayName: "Segoe UI" }
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text Size",
        value: 10
    });

    fontColor = new formattingSettings.ColorPicker({
        name: "fontColor",
        displayName: "Color",
        value: { value: "#000000" }
    });

    displayUnit = new formattingSettings.ItemDropdown({
        name: "displayUnit",
        displayName: "Display unit",
        items: [
            { value: "auto", displayName: "Auto" },
            { value: "none", displayName: "None" },
            { value: "thousands", displayName: "Thousands" },
            { value: "millions", displayName: "Millions" },
            { value: "billions", displayName: "Billions" },
            { value: "trillions", displayName: "Trillions" }
        ],
        value: { value: "auto", displayName: "Auto" }
    });

    precision = new formattingSettings.NumUpDown({
        name: "precision",
        displayName: "Value decimal places",
        value: 0
    });

    baseline = new formattingSettings.ToggleSwitch({
        name: "baseline",
        displayName: "Baseline",
        value: false
    });

    lineColor = new formattingSettings.ColorPicker({
        name: "lineColor",
        displayName: "Line color",
        value: { value: "#000000" }
    });

    strokeWidth = new formattingSettings.NumUpDown({
        name: "strokeWidth",
        displayName: "Stroke width",
        value: 1
    });

    lineStyle = new formattingSettings.ItemDropdown({
        name: "lineStyle",
        displayName: "Line style",
        items: [
            { value: "solid", displayName: "Solid" },
            { value: "dashed", displayName: "Dashed" },
            { value: "dotted", displayName: "Dotted" }
        ],
        value: { value: "solid", displayName: "Solid" }
    });

    linecap = new formattingSettings.ItemDropdown({
        name: "linecap",
        displayName: "Linecap",
        items: [
            { value: "square", displayName: "Square" },
            { value: "round", displayName: "Round" },
            { value: "butt", displayName: "Butt" }
        ],
        value: { value: "square", displayName: "Square" }
    });

    name: string = "valueAxis";
    displayName: string = "Value Axis";
    slices: Array<FormattingSettingsSlice> = [
        this.show, 
        this.position, 
        this.scale, 
        this.start, 
        this.end, 
        this.fontFamily, 
        this.fontSize, 
        this.fontColor, 
        this.displayUnit, 
        this.precision, 
        this.baseline, 
        this.lineColor, 
        this.strokeWidth, 
        this.lineStyle, 
        this.linecap
    ];
}

/**
 * Data Labels Formatting Card
 */
class DataLabelsCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    color = new formattingSettings.ColorPicker({
        name: "color",
        displayName: "Color",
        value: { value: "#000000" }
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text Size",
        value: 10
    });

    fontFamily = new formattingSettings.ItemDropdown({
        name: "fontFamily",
        displayName: "Font Family",
        items: [
            { value: "Arial", displayName: "Arial" },
            { value: "Segoe UI", displayName: "Segoe UI" },
            { value: "Times New Roman", displayName: "Times New Roman" }
        ],
        value: { value: "Segoe UI", displayName: "Segoe UI" }
    });

    displayUnits = new formattingSettings.ItemDropdown({
        name: "displayUnits",
        displayName: "Display Units",
        items: [
            { value: "none", displayName: "None" },
            { value: "thousands", displayName: "Thousands" },
            { value: "millions", displayName: "Millions" }
        ],
        value: { value: "none", displayName: "None" }
    });

    precision = new formattingSettings.NumUpDown({
        name: "precision",
        displayName: "Decimal Places",
        value: 0
    });

    name: string = "dataLabels";
    displayName: string = "Data Labels";
    slices: Array<FormattingSettingsSlice> = [this.show, this.color, this.fontSize, this.fontFamily, this.displayUnits, this.precision];
}

/**
 * Bullet Shape Formatting Card
 */
class BulletShapeCardSettings extends FormattingSettingsCard {
    bulletType = new formattingSettings.ItemDropdown({
        name: "bulletType",
        displayName: "Bullet Type",
        items: [
            { value: "rectangle", displayName: "Rectangle" },
            { value: "rounded", displayName: "Rounded" }
        ],
        value: { value: "rectangle", displayName: "Rectangle" }
    });

    bulletHeight = new formattingSettings.NumUpDown({
        name: "bulletHeight",
        displayName: "Bullet Height",
        value: 30
    });

    bulletWidth = new formattingSettings.NumUpDown({
        name: "bulletWidth",
        displayName: "Bullet Width",
        value: 200
    });

    spacing = new formattingSettings.NumUpDown({
        name: "spacing",
        displayName: "Spacing",
        value: 5
    });

    name: string = "bulletShape";
    displayName: string = "Bullet Shape";
    slices: Array<FormattingSettingsSlice> = [this.bulletType, this.bulletHeight, this.bulletWidth, this.spacing];
}

/**
 * Bullet Chart Formatting Card
 */
class BulletChartCardSettings extends FormattingSettingsCard {
    orientation = new formattingSettings.ItemDropdown({
        name: "orientation",
        displayName: "Orientation",
        items: [
            { value: "horizontal", displayName: "Horizontal" },
            { value: "vertical", displayName: "Vertical" }
        ],
        value: { value: "horizontal", displayName: "Horizontal" }
    });

    showTitle = new formattingSettings.ToggleSwitch({
        name: "showTitle",
        displayName: "Show Title",
        value: true
    });

    titleFontSize = new formattingSettings.NumUpDown({
        name: "titleFontSize",
        displayName: "Title Font Size",
        value: 14
    });

    titleColor = new formattingSettings.ColorPicker({
        name: "titleColor",
        displayName: "Title Color",
        value: { value: "#000000" }
    });

    name: string = "bulletChart";
    displayName: string = "Bullet Chart";
    slices: Array<FormattingSettingsSlice> = [this.orientation, this.showTitle, this.titleFontSize, this.titleColor];
}

/**
 * Data Point Formatting Card
 */
class DataPointCardSettings extends FormattingSettingsCard {
    defaultColor = new formattingSettings.ColorPicker({
        name: "defaultColor",
        displayName: "Default Color",
        value: { value: "#01B8AA" }
    });

    valueColor = new formattingSettings.ColorPicker({
        name: "valueColor",
        displayName: "Value Color",
        value: { value: "#374649" }
    });

    comparisonColor = new formattingSettings.ColorPicker({
        name: "comparisonColor",
        displayName: "Comparison Color",
        value: { value: "#FD625E" }
    });

    targetColor = new formattingSettings.ColorPicker({
        name: "targetColor",
        displayName: "Target Color",
        value: { value: "#000000" }
    });

    showAllDataPoints = new formattingSettings.ToggleSwitch({
        name: "showAllDataPoints",
        displayName: "Show All Data Points",
        value: true
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text Size",
        value: 12
    });

    name: string = "dataPoint";
    displayName: string = "Data Colors";
    slices: Array<FormattingSettingsSlice> = [this.defaultColor, this.valueColor, this.comparisonColor, this.targetColor, this.showAllDataPoints, this.fontSize];
}

/**
 * Color Rules Formatting Card
 */
class ColorRulesCardSettings extends FormattingSettingsCard {
    enable = new formattingSettings.ToggleSwitch({
        name: "enable",
        displayName: "Enable Color Rules",
        value: false
    });

    goodColor = new formattingSettings.ColorPicker({
        name: "goodColor",
        displayName: "Good Color",
        value: { value: "#00FF00" }
    });

    satisfactoryColor = new formattingSettings.ColorPicker({
        name: "satisfactoryColor",
        displayName: "Satisfactory Color",
        value: { value: "#FFFF00" }
    });

    poorColor = new formattingSettings.ColorPicker({
        name: "poorColor",
        displayName: "Poor Color",
        value: { value: "#FF0000" }
    });

    name: string = "colorRules";
    displayName: string = "Conditional Colors";
    slices: Array<FormattingSettingsSlice> = [this.enable, this.goodColor, this.satisfactoryColor, this.poorColor];
}

/**
 * Variances Formatting Card
 */
class VariancesCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    showVarianceLabel = new formattingSettings.ToggleSwitch({
        name: "showVarianceLabel",
        displayName: "Show Variance Label",
        value: true
    });

    varianceColor = new formattingSettings.ColorPicker({
        name: "varianceColor",
        displayName: "Variance Color",
        value: { value: "#FF6B35" }
    });

    varianceFontSize = new formattingSettings.NumUpDown({
        name: "varianceFontSize",
        displayName: "Variance Text Size",
        value: 10
    });

    variancePosition = new formattingSettings.ItemDropdown({
        name: "variancePosition",
        displayName: "Variance Position",
        items: [
            { value: "above", displayName: "Above" },
            { value: "below", displayName: "Below" },
            { value: "right", displayName: "Right" }
        ],
        value: { value: "right", displayName: "Right" }
    });

    name: string = "variances";
    displayName: string = "Variances";
    slices: Array<FormattingSettingsSlice> = [this.show, this.showVarianceLabel, this.varianceColor, this.varianceFontSize, this.variancePosition];
}

/**
 * States Formatting Card
 */
class StatesCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    stateColors = new formattingSettings.ColorPicker({
        name: "stateColors",
        displayName: "State Colors",
        value: { value: "#A8A8A8" }
    });

    stateTransparency = new formattingSettings.NumUpDown({
        name: "stateTransparency",
        displayName: "Transparency",
        value: 50
    });

    stateBorderWidth = new formattingSettings.NumUpDown({
        name: "stateBorderWidth",
        displayName: "Border Width",
        value: 1
    });

    stateBorderColor = new formattingSettings.ColorPicker({
        name: "stateBorderColor",
        displayName: "Border Color",
        value: { value: "#000000" }
    });

    name: string = "states";
    displayName: string = "States";
    slices: Array<FormattingSettingsSlice> = [this.show, this.stateColors, this.stateTransparency, this.stateBorderWidth, this.stateBorderColor];
}

/**
 * Legend Formatting Card
 */
class LegendCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: false
    });

    position = new formattingSettings.ItemDropdown({
        name: "position",
        displayName: "Position",
        items: [
            { value: "top", displayName: "Top" },
            { value: "bottom", displayName: "Bottom" },
            { value: "left", displayName: "Left" },
            { value: "right", displayName: "Right" }
        ],
        value: { value: "right", displayName: "Right" }
    });

    showTitle = new formattingSettings.ToggleSwitch({
        name: "showTitle",
        displayName: "Show Title",
        value: true
    });

    titleText = new formattingSettings.TextInput({
        name: "titleText",
        displayName: "Title Text",
        value: "Legend",
        placeholder: "Enter legend title"
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text Size",
        value: 10
    });

    fontColor = new formattingSettings.ColorPicker({
        name: "fontColor",
        displayName: "Color",
        value: { value: "#000000" }
    });

    name: string = "legend";
    displayName: string = "Legend";
    slices: Array<FormattingSettingsSlice> = [this.show, this.position, this.showTitle, this.titleText, this.fontSize, this.fontColor];
}

/**
 * Tooltips Formatting Card
 */
class TooltipsCardSettings extends FormattingSettingsCard {
    show = new formattingSettings.ToggleSwitch({
        name: "show",
        displayName: "Show",
        value: true
    });

    backgroundColor = new formattingSettings.ColorPicker({
        name: "backgroundColor",
        displayName: "Background Color",
        value: { value: "#FFFFFF" }
    });

    textColor = new formattingSettings.ColorPicker({
        name: "textColor",
        displayName: "Text Color",
        value: { value: "#000000" }
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text Size",
        value: 10
    });

    transparency = new formattingSettings.NumUpDown({
        name: "transparency",
        displayName: "Transparency",
        value: 10
    });

    name: string = "tooltips";
    displayName: string = "Tooltips";
    slices: Array<FormattingSettingsSlice> = [this.show, this.backgroundColor, this.textColor, this.fontSize, this.transparency];
}

/**
 * Drill Through Formatting Card
 */
class DrillThroughCardSettings extends FormattingSettingsCard {
    crossReport = new formattingSettings.ToggleSwitch({
        name: "crossReport",
        displayName: "Cross-report",
        value: false
    });

    keepAllFilters = new formattingSettings.ToggleSwitch({
        name: "keepAllFilters",
        displayName: "Keep all filters",
        value: false
    });

    name: string = "drillThrough";
    displayName: string = "Drill Through";
    slices: Array<FormattingSettingsSlice> = [this.crossReport, this.keepAllFilters];
}

/**
* visual settings model class
*
*/
export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    // Create formatting settings model formatting cards
    generalCard = new GeneralCardSettings();
    categoryAxisCard = new CategoryAxisCardSettings();
    valueAxisCard = new ValueAxisCardSettings();
    dataLabelsCard = new DataLabelsCardSettings();
    bulletShapeCard = new BulletShapeCardSettings();
    bulletChartCard = new BulletChartCardSettings();
    dataPointCard = new DataPointCardSettings();
    colorRulesCard = new ColorRulesCardSettings();
    variancesCard = new VariancesCardSettings();
    statesCard = new StatesCardSettings();
    legendCard = new LegendCardSettings();
    tooltipsCard = new TooltipsCardSettings();
    drillThroughCard = new DrillThroughCardSettings();

    cards = [
        this.generalCard,
        this.categoryAxisCard,
        this.valueAxisCard,
        this.dataLabelsCard,
        this.bulletShapeCard,
        this.bulletChartCard,
        this.dataPointCard,
        this.colorRulesCard,
        this.variancesCard,
        this.statesCard,
        this.legendCard,
        this.tooltipsCard,
        this.drillThroughCard
    ];
}
