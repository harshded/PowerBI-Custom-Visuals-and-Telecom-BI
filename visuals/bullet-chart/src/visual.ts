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
import * as d3 from "d3";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import DataView = powerbi.DataView;
import IColorPalette = powerbi.extensibility.IColorPalette;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import ISelectionId = powerbi.visuals.ISelectionId;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;

import { VisualFormattingSettingsModel } from "./settings";

interface BulletChartDataPoint {
    category: string;
    value: number;
    comparisonValue?: number;
    targets?: number[];
    targetVariance?: number;
    tooltips?: number[];
    states?: string;
    selectionId: ISelectionId;
}

interface BulletChartViewModel {
    dataPoints: BulletChartDataPoint[];
    maxValue: number;
    settings: VisualFormattingSettingsModel;
}

export class Visual implements IVisual {
    private target: HTMLElement;
    private svg: d3.Selection<SVGElement, unknown, HTMLElement, any>;
    private container: d3.Selection<SVGElement, unknown, HTMLElement, any>;
    private formattingSettings: VisualFormattingSettingsModel;
    private formattingSettingsService: FormattingSettingsService;
    private selectionManager: ISelectionManager;
    private colorPalette: IColorPalette;
    private host: IVisualHost;
    private viewModel: BulletChartViewModel;

    constructor(options: VisualConstructorOptions) {
        console.log('Visual constructor', options);
        this.formattingSettingsService = new FormattingSettingsService();
        this.target = options.element;
        this.host = options.host;
        this.selectionManager = options.host.createSelectionManager();
        this.colorPalette = options.host.colorPalette;

        // Create SVG element
        this.svg = d3.select(this.target)
            .append('svg')
            .classed('bulletChart', true);

        this.container = this.svg.append('g')
            .classed('container', true);
    }

    public update(options: VisualUpdateOptions) {
        this.formattingSettings = this.formattingSettingsService.populateFormattingSettingsModel(VisualFormattingSettingsModel, options.dataViews[0]);
        this.viewModel = this.visualTransform(options, this.formattingSettings);

        let width = options.viewport.width;
        let height = options.viewport.height;

        this.svg
            .attr('width', width)
            .attr('height', height);

        if (!this.viewModel || !this.viewModel.dataPoints || this.viewModel.dataPoints.length === 0) {
            return;
        }

        this.renderBulletChart(width, height);
    }

    private visualTransform(options: VisualUpdateOptions, settings: VisualFormattingSettingsModel): BulletChartViewModel {
        let dataViews = options.dataViews;
        let viewModel: BulletChartViewModel = {
            dataPoints: [],
            maxValue: 0,
            settings: settings
        };

        if (!dataViews
            || !dataViews[0]
            || !dataViews[0].categorical
            || !dataViews[0].categorical.categories
            || !dataViews[0].categorical.categories[0].source
            || !dataViews[0].categorical.values) {
            return viewModel;
        }

        let categorical = dataViews[0].categorical;
        let category = categorical.categories[0];
        let values = categorical.values;

        let dataPoints: BulletChartDataPoint[] = [];
        let maxValue = 0;

        for (let i = 0; i < category.values.length; i++) {
            let categoryValue = category.values[i] as string;
            
            // Get values for each measure
            let value = this.getMeasureValue(values, 'value', i) as number || 0;
            let comparisonValue = this.getMeasureValue(values, 'comparisonValue', i) as number;
            let targets = this.getMeasureValue(values, 'targets', i) as number;
            let targetVariance = this.getMeasureValue(values, 'targetVariance', i) as number;
            let tooltips = this.getMeasureValue(values, 'tooltips', i) as number;
            let states = this.getMeasureValue(values, 'states', i) as string;

            let targetsArray: number[] = [];
            if (targets && typeof targets === 'number') {
                targetsArray = [targets];
            }

            let tooltipsArray: number[] = [];
            if (tooltips && typeof tooltips === 'number') {
                tooltipsArray = [tooltips];
            }

            let dataPoint: BulletChartDataPoint = {
                category: categoryValue,
                value: value,
                comparisonValue: comparisonValue,
                targets: targetsArray,
                targetVariance: targetVariance,
                tooltips: tooltipsArray,
                states: states,
                selectionId: this.host.createSelectionIdBuilder()
                    .withCategory(category, i)
                    .createSelectionId()
            };

            dataPoints.push(dataPoint);

            // Update max value
            maxValue = Math.max(maxValue, value);
            if (comparisonValue && typeof comparisonValue === 'number') {
                maxValue = Math.max(maxValue, comparisonValue);
            }
            if (targets && typeof targets === 'number') {
                maxValue = Math.max(maxValue, targets);
            }
        }

        viewModel.dataPoints = dataPoints;
        viewModel.maxValue = maxValue;

        return viewModel;
    }

    private getMeasureValue(values: powerbi.DataViewValueColumns, roleName: string, index: number): number | string {
        for (let i = 0; i < values.length; i++) {
            if (values[i].source.roles[roleName]) {
                return values[i].values[index] as number | string;
            }
        }
        return null;
    }

    private renderBulletChart(width: number, height: number) {
        let margin = { top: 20, right: 20, bottom: 40, left: 100 };
        let chartWidth = width - margin.left - margin.right;
        let chartHeight = height - margin.top - margin.bottom;

        this.container.selectAll("*").remove();

        // Get bullet height settings from General formatting
        let minBulletHeight = this.formattingSettings.generalCard.minimumBulletHeight.value || 20;
        let maxBulletHeight = this.formattingSettings.generalCard.maximumBulletHeight.value || 50;
        let bulletSpacing = this.formattingSettings.generalCard.bulletSpacing.value || 5;
        
        let bulletHeight = Math.min(maxBulletHeight, Math.max(minBulletHeight, 
            (chartHeight / this.viewModel.dataPoints.length) - bulletSpacing));
        let bulletWidth = chartWidth;

        // Get value axis settings
        let axisStart = this.formattingSettings.valueAxisCard.start.value || 0;
        let axisEnd = this.formattingSettings.valueAxisCard.end.value || this.viewModel.maxValue;
        let showValueAxis = this.formattingSettings.valueAxisCard.show.value;

        let xScale = d3.scaleLinear()
            .domain([axisStart, axisEnd])
            .range([0, bulletWidth]);

        let yScale = d3.scaleBand()
            .domain(this.viewModel.dataPoints.map(d => d.category))
            .range([0, chartHeight])
            .padding(bulletSpacing / 100);

        this.container
            .attr('transform', `translate(${margin.left}, ${margin.top})`);

        // Add value axis
        if (showValueAxis) {
            this.renderValueAxis(xScale, chartHeight);
        }

        // Create bullet chart for each data point
        let bulletGroups = this.container.selectAll('.bullet-group')
            .data(this.viewModel.dataPoints)
            .enter()
            .append('g')
            .classed('bullet-group', true)
            .attr('transform', (d, i) => `translate(0, ${yScale(d.category)})`);

        // Add background bar
        bulletGroups.append('rect')
            .classed('background', true)
            .attr('x', 0)
            .attr('y', 0)
            .attr('width', bulletWidth)
            .attr('height', bulletHeight)
            .attr('fill', '#f0f0f0')
            .attr('stroke', '#ccc')
            .attr('stroke-width', 1);

        // Add target ranges (if available)
        bulletGroups.each((d, i, nodes) => {
            if (d.targets && d.targets.length > 0) {
                let group = d3.select(nodes[i]);
                d.targets.forEach((target, targetIndex) => {
                    group.append('rect')
                        .classed('target-range', true)
                        .attr('x', 0)
                        .attr('y', 0)
                        .attr('width', xScale(target))
                        .attr('height', bulletHeight)
                        .attr('fill', this.getTargetColor(targetIndex))
                        .attr('opacity', 0.6);
                });
            }
        });

        // Add comparison value bar
        bulletGroups.append('rect')
            .classed('comparison', true)
            .attr('x', 0)
            .attr('y', bulletHeight * 0.25)
            .attr('width', d => d.comparisonValue ? xScale(d.comparisonValue) : 0)
            .attr('height', bulletHeight * 0.5)
            .attr('fill', this.formattingSettings.dataPointCard.comparisonColor.value.value)
            .attr('opacity', 0.8);

        // Add value bar
        bulletGroups.append('rect')
            .classed('value', true)
            .attr('x', 0)
            .attr('y', bulletHeight * 0.4)
            .attr('width', d => xScale(d.value))
            .attr('height', bulletHeight * 0.2)
            .attr('fill', this.formattingSettings.dataPointCard.valueColor.value.value);

        // Add target markers
        bulletGroups.each((d, i, nodes) => {
            if (d.targets && d.targets.length > 0) {
                let group = d3.select(nodes[i]);
                d.targets.forEach(target => {
                    group.append('line')
                        .classed('target-marker', true)
                        .attr('x1', xScale(target))
                        .attr('x2', xScale(target))
                        .attr('y1', 0)
                        .attr('y2', bulletHeight)
                        .attr('stroke', this.formattingSettings.dataPointCard.targetColor.value.value)
                        .attr('stroke-width', 3);
                });
            }
        });

        // Add category labels
        if (this.formattingSettings.categoryAxisCard.show.value && 
            this.formattingSettings.categoryAxisCard.text.value.value !== "off") {
            bulletGroups.append('text')
                .classed('category-label', true)
                .attr('x', -10)
                .attr('y', bulletHeight / 2)
                .attr('dy', '0.35em')
                .attr('text-anchor', 'end')
                .attr('font-size', this.formattingSettings.categoryAxisCard.fontSize.value + 'px')
                .attr('font-family', this.formattingSettings.categoryAxisCard.fontFamily.value.value)
                .attr('fill', this.formattingSettings.categoryAxisCard.fontColor.value.value)
                .text(d => {
                    let text = d.category;
                    if (!this.formattingSettings.categoryAxisCard.showEntireText.value && text.length > 15) {
                        text = text.substring(0, 12) + "...";
                    }
                    return text;
                });
        }

        // Add value labels with number formatting
        bulletGroups.append('text')
            .classed('value-label', true)
            .attr('x', d => xScale(d.value) + 5)
            .attr('y', bulletHeight / 2)
            .attr('dy', '0.35em')
            .attr('font-size', (this.formattingSettings.dataPointCard.fontSize.value - 2) + 'px')
            .attr('fill', '#666')
            .text(d => this.formatNumber(d.value));

        // Add click event handlers
        bulletGroups.on('click', (event, d) => {
            this.selectionManager.select(d.selectionId).then((ids: ISelectionId[]) => {
                this.syncSelectionState(bulletGroups, ids);
            });
        });

        // Add tooltips
        bulletGroups.append('title')
            .text(d => {
                let tooltip = `${d.category}\nValue: ${this.formatNumber(d.value)}`;
                if (d.comparisonValue) {
                    tooltip += `\nComparison: ${this.formatNumber(d.comparisonValue)}`;
                }
                if (d.targets && d.targets.length > 0) {
                    tooltip += `\nTarget: ${this.formatNumber(d.targets[0])}`;
                }
                return tooltip;
            });
    }

    private renderValueAxis(xScale: d3.ScaleLinear<number, number>, chartHeight: number) {
        const axisSettings = this.formattingSettings.valueAxisCard;
        const position = axisSettings.position.value.value;
        
        // Create axis based on position
        let axis = d3.axisBottom(xScale);
        
        // Configure axis ticks and formatting
        if (axisSettings.precision.value > 0) {
            axis.tickFormat(d => this.formatAxisValue(d as number, axisSettings.precision.value));
        } else {
            axis.tickFormat(d => this.formatAxisValue(d as number));
        }
        
        // Create axis group
        let axisGroup = this.container.append('g')
            .classed('value-axis', true);
            
        // Position axis based on setting
        if (position === 'backward') {
            axisGroup.attr('transform', `translate(0, ${chartHeight + 20})`);
        } else {
            axisGroup.attr('transform', `translate(0, -10)`);
        }
        
        // Render axis
        axisGroup.call(axis);
        
        // Apply axis styling
        axisGroup.selectAll('text')
            .style('font-family', axisSettings.fontFamily.value.value as string)
            .style('font-size', axisSettings.fontSize.value + 'px')
            .style('fill', axisSettings.fontColor.value.value);
            
        // Style axis line
        axisGroup.select('.domain')
            .style('stroke', axisSettings.lineColor.value.value)
            .style('stroke-width', axisSettings.strokeWidth.value + 'px')
            .style('stroke-dasharray', this.getStrokeDashArray(axisSettings.lineStyle.value.value as string))
            .style('stroke-linecap', axisSettings.linecap.value.value as string);
            
        // Style tick lines
        axisGroup.selectAll('.tick line')
            .style('stroke', axisSettings.lineColor.value.value)
            .style('stroke-width', (axisSettings.strokeWidth.value * 0.5) + 'px');
            
        // Add baseline if enabled
        if (axisSettings.baseline.value) {
            this.container.append('line')
                .classed('baseline', true)
                .attr('x1', xScale(0))
                .attr('x2', xScale(0))
                .attr('y1', 0)
                .attr('y2', chartHeight)
                .style('stroke', axisSettings.lineColor.value.value)
                .style('stroke-width', (axisSettings.strokeWidth.value * 1.5) + 'px')
                .style('stroke-dasharray', this.getStrokeDashArray(axisSettings.lineStyle.value.value as string));
        }
    }

    private getStrokeDashArray(lineStyle: string): string {
        switch (lineStyle) {
            case 'dashed':
                return '5,5';
            case 'dotted':
                return '2,2';
            case 'solid':
            default:
                return 'none';
        }
    }

    private formatAxisValue(value: number, precision: number = 0): string {
        const displayUnit = this.formattingSettings.valueAxisCard.displayUnit.value.value as string;
        let formattedValue = value;
        let suffix = '';
        
        // Apply display unit conversion
        switch (displayUnit) {
            case 'thousands':
                formattedValue = value / 1000;
                suffix = 'K';
                break;
            case 'millions':
                formattedValue = value / 1000000;
                suffix = 'M';
                break;
            case 'billions':
                formattedValue = value / 1000000000;
                suffix = 'B';
                break;
            case 'trillions':
                formattedValue = value / 1000000000000;
                suffix = 'T';
                break;
            case 'none':
            case 'auto':
            default:
                formattedValue = value;
                suffix = '';
                break;
        }
        
        // Format with precision
        let formatted = precision > 0 ? formattedValue.toFixed(precision) : formattedValue.toString();
        
        // Apply number formatting
        const numberFormat = this.formattingSettings.generalCard.numberFormatting.value.value as string;
        switch (numberFormat) {
            case "none":
                return formatted + suffix;
            case "european":
                return parseFloat(formatted).toLocaleString('de-DE') + suffix;
            case "spaces":
                return parseFloat(formatted).toLocaleString('fr-FR') + suffix;
            case "standard":
            default:
                return parseFloat(formatted).toLocaleString('en-US') + suffix;
        }
    }

    private formatNumber(value: number): string {
        const displayUnit = this.formattingSettings.valueAxisCard.displayUnit.value.value as string;
        const precision = this.formattingSettings.valueAxisCard.precision.value || 0;
        
        return this.formatAxisValue(value, precision);
    }

    private getTargetColor(index: number): string {
        const colors = ['#e0e0e0', '#d0d0d0', '#c0c0c0'];
        return colors[index % colors.length];
    }

    private syncSelectionState(selection: d3.Selection<SVGGElement, BulletChartDataPoint, SVGElement, unknown>, selectionIds: ISelectionId[]): void {
        if (!selection || !selectionIds) {
            return;
        }

        if (!selectionIds.length) {
            selection.attr('opacity', 1);
            return;
        }

        selection.each(function (d) {
            let isSelected = selectionIds.some(id => id.equals(d.selectionId));
            d3.select(this).attr('opacity', isSelected ? 1 : 0.5);
        });
    }

    /**
     * Returns properties pane formatting model content hierarchies, properties and latest formatting values, Then populate properties pane.
     * This method is called once every time we open properties pane or when the user edit any format property. 
     */
    public getFormattingModel(): powerbi.visuals.FormattingModel {
        return this.formattingSettingsService.buildFormattingModel(this.formattingSettings);
    }
}