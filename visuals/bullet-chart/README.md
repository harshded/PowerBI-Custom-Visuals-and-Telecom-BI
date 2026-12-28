# Bullet Chart Visual for Power BI

A comprehensive bullet chart visual for Power BI with support for multiple data fields, comparison values, targets, and customizable formatting options.

## Features

### Data Fields
- **Category**: The main categorical field for grouping data
- **Value**: The primary measure to be displayed as the main bar
- **Comparison Value**: Secondary measure for comparison (displayed as a thicker bar)
- **Targets**: Target values to be displayed as vertical lines
- **Target for Variance**: Additional target field for variance calculations
- **States**: Categorical field for additional grouping
- **Tooltips**: Additional measures to be shown in tooltips

### Formatting Options

#### General Settings
- **Orientation**: Choose between horizontal or vertical layout
- **Minimum bullet height**: Set the minimum height for bullet bars
- **Maximum bullet height**: Set the maximum height for bullet bars
- **Bullet spacing**: Control spacing between bullet elements
- **Max rows to retrieve**: Limit data retrieval (All rows, Top 100, 1000, 10000)
- **Number formatting**: Choose number display format (123,456,789 | 123456789 | 123.456.789 | 123 456 789)
- **Date localization**: Select date/number locale (en-US, en-GB, de-DE, fr-FR, es-ES, it-IT, ja-JP, zh-CN)
- **Responsive**: Enable responsive layout
- **Keep layer order**: Maintain visual layer ordering
- **Properties**: Show/hide properties panel

#### Category Axis Settings
- **Show**: Toggle category axis visibility
- **Text**: Control text display (Auto/On/Off)
- **Show entire text**: Toggle full text display or truncation
- **Size %**: Percentage size control for axis
- **Font family**: Choose from Arial, Segoe UI, Times New Roman, Calibri, Verdana, Helvetica
- **Text size**: Font size control (default: 9pt)
- **Color**: Text color customization
- **Position**: Axis position (Left/Right)
- **Scale**: Scale type (Linear/Log)

#### Value Axis Settings
- **Show**: Toggle value axis visibility
- **Position**: Axis position (Left/Right/Backward)
- **Scale**: Scale type (Linear/Log)
- **Start**: Set axis start value
- **End**: Set axis end value
- **Font family**: Choose from Arial, Segoe UI, Times New Roman, Calibri, Verdana, Helvetica
- **Text Size**: Font size control
- **Color**: Text color customization
- **Display unit**: Unit display (Auto/None/Thousands/Millions/Billions/Trillions)
- **Value decimal places**: Number of decimal places to show
- **Baseline**: Show/hide baseline at zero
- **Line color**: Color for axis lines
- **Stroke width**: Width of axis lines
- **Line style**: Line style (Solid/Dashed/Dotted)
- **Linecap**: Line cap style (Square/Round/Butt)

#### Data Labels
- **Show**: Toggle data label visibility
- **Color**: Text color for labels
- **Text Size**: Font size for labels
- **Font Family**: Choose font family
- **Display Units**: Unit display for labels
- **Decimal Places**: Number of decimal places

#### Data Colors
- **Default Color**: Base color for the visual
- **Value Color**: Color for the primary value bar
- **Comparison Color**: Color for the comparison value bar
- **Target Color**: Color for target markers
- **Show All Data Points**: Toggle to show/hide all data points
- **Text Size**: Customize text size for labels

#### Color Rules
- **Enable Color Rules**: Toggle conditional coloring
- **Good Color**: Color for good performance
- **Satisfactory Color**: Color for satisfactory performance
- **Poor Color**: Color for poor performance

#### Drill Through
- **Cross-report**: Enable cross-report drill through
- **Keep all filters**: Maintain filters during drill through

## How to Use

1. **Install the Visual**: Import the `.pbiviz` file into Power BI
2. **Add Data**: 
   - Drag your categorical field to the "Category" bucket
   - Add your primary measure to the "Value" bucket
   - Optionally add comparison values, targets, and other fields
3. **Format**: Use the formatting pane to customize colors, orientation, and other visual properties
4. **Interact**: Click on bars to filter other visuals, hover for tooltips

## Visual Elements

- **Background Bar**: Light gray background showing the full scale
- **Target Ranges**: Semi-transparent colored ranges showing target zones
- **Comparison Bar**: Thicker bar showing comparison values
- **Value Bar**: Main bar showing primary values
- **Target Markers**: Vertical lines indicating target values
- **Category Labels**: Text labels for each category
- **Value Labels**: Numeric labels showing exact values

## Technical Details

- Built with D3.js for data visualization
- Supports Power BI's selection and filtering capabilities
- Responsive design that adapts to different viewport sizes
- TypeScript implementation for type safety
- Follows Power BI visual best practices

## Package Contents

- `bulletChart.pbiviz` - The packaged visual file
- Source code in TypeScript
- Capabilities configuration
- Formatting settings
- CSS styling

## Installation

1. Download the `bulletChart.pbiviz` file from the `dist` folder
2. Open Power BI Desktop
3. Go to "Get Data" > "More" > "Other" > "Import a custom visual"
4. Select the `.pbiviz` file
5. The visual will appear in the visualizations pane

## Development

To modify or extend this visual:

1. Clone the repository
2. Navigate to the bulletChart folder
3. Run `npm install` to install dependencies
4. Run `npm start` to start the development server
5. Run `npm run package` to create the `.pbiviz` file

## License

MIT License - See LICENSE file for details
