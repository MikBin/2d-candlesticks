# 2D-Candlesticks

A high-performance, standalone 2D CandleVolume visualization engine built using the pure HTML5 Canvas API.

![2D-Candlesticks Demo](screenshot.png)

## Features

- **Performance-First**: Optimized for large datasets using native Canvas rendering.
- **Zero Runtime Dependencies**: Lightweight and easy to integrate into any web project.
- **Interactive**: Built-in support for Panning, Zooming, and tooltips.
- **Flexible Data Parsing**: Supports CSV and JSON formats out of the box with smart column mapping.
- **Advanced Normalization**: Visual volume scaling using Linear, Log, Decile, or Z-Score strategies.
- **Indicator Support**: Render multiple technical indicators in a synchronized secondary panel.

## Installation

```bash
npm install 2d-candlesticks
```

## Quick Start

```javascript
import { Engine, parseData } from '2d-candlesticks';

// Initialize the engine
const canvas = document.getElementById('myChart');
const engine = new Engine(canvas, {
  volumeNormalization: 'log',
  axisPosition: 'right'
});

// Load and parse data
const csvData = `Date,Open,High,Low,Close,Volume
2023-01-01,100,110,95,105,1000000`;
const data = parseData(csvData);

// Set data and render
engine.setData(data);
```

## API Reference

### `Engine(canvas, config)`
The main controller for the chart.
- `canvas`: `HTMLCanvasElement`
- `config`: `RenderConfig` object.

### `RenderConfig`
| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `volumeNormalization` | `string` | `'linear'` | `'linear'`, `'log'`, `'decile'`, or `'z-score'` |
| `axisPosition` | `string` | `'right'` | `'left'` or `'right'` |
| `showIndicators` | `boolean` | `false` | Whether to show the secondary indicator panel. |
| `gapRatio` | `number` | `0.1` | Space between candles (0 to 1). |

## Development

```bash
# Install dependencies
npm install

# Run the project in watch mode
npm run dev

# Run the demo server
npm run demo

# Execute tests
npm test
```

## License

MIT © [Project Contributors]
