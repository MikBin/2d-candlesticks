import { RenderConfig, Theme, LayoutResult } from '../types/index';
import { formatDate } from '../utils/date-utils';

export const drawGrid = (
  ctx: CanvasRenderingContext2D,
  layout: LayoutResult,
  config: RenderConfig,
  theme: Theme,
  top: number,
  height: number
): void => {
  if (!config.showGrid) return;

  const { canvasWidth, padding } = config;
  const { minPrice, maxPrice, items } = layout;

  ctx.lineWidth = 1;
  ctx.strokeStyle = theme.gridColor;
  ctx.setLineDash([2, 4]);

  // Price Grid (Horizontal)
  const priceRange = maxPrice - minPrice;
  const safeRange = priceRange || 1;
  const numPriceTicks = Math.floor(height / 40);
  const priceStep = safeRange / numPriceTicks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(priceStep)));
  const niceStep = Math.ceil(priceStep / magnitude) * magnitude;
  const step = niceStep === 0 ? 1 : niceStep;
  const startTick = Math.ceil(minPrice / step) * step;

  for (let p = startTick; p <= maxPrice; p += step) {
    const normalized = (p - minPrice) / safeRange;
    // Top is 'top', Bottom is 'top + height'
    const y = top + height * (1 - normalized);

    if (y < top - 1 || y > top + height + 1) continue;

    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(canvasWidth - padding.right, y);
    ctx.stroke();
  }

  // Time Grid (Vertical)
  // Drawn full height or just main panel?
  // Typically vertical grid lines span the whole chart including indicators.
  // But we passed 'top' and 'height' for the MAIN panel.
  // If we want it to span everything, we should use the config padding.top and full height.
  // However, `renderChart` clips to the main panel when calling this.
  // To have grid on indicator, we might need to draw it there too or not clip the vertical lines.
  // For now, let's just draw on the main panel as requested by the clip in renderer.

  const plotWidth = canvasWidth - padding.left - padding.right;
  const numTimeLabels = Math.max(2, Math.floor(plotWidth / 100));
  const interval = Math.ceil(items.length / numTimeLabels);

  // Use the passed bounds for vertical lines too
  const bottomY = top + height;

  for (let i = 0; i < items.length; i += interval) {
    const item = items[i];
    const x = item.wickX;

    if (x < padding.left || x > canvasWidth - padding.right) continue;

    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottomY);
    ctx.stroke();
  }

  ctx.setLineDash([]);
};

export const drawAxisLabels = (
  ctx: CanvasRenderingContext2D,
  layout: LayoutResult,
  config: RenderConfig,
  theme: Theme,
  top: number,
  height: number
): void => {
  const { canvasWidth, padding } = config;
  const { minPrice, maxPrice, items, visibleTimeRange } = layout;

  ctx.fillStyle = theme.textColor;
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1;
  const FONT = '10px sans-serif';
  ctx.font = FONT;

  // --- Price Axis Labels ---
  const priceRange = maxPrice - minPrice;
  const safeRange = priceRange || 1;
  const numPriceTicks = Math.floor(height / 40);
  const priceStep = safeRange / numPriceTicks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(priceStep)));
  const niceStep = Math.ceil(priceStep / magnitude) * magnitude;
  const step = niceStep === 0 ? 1 : niceStep;
  const startTick = Math.ceil(minPrice / step) * step;
  const priceAxisX = config.axisPosition === 'left' ? padding.left : canvasWidth - padding.right;

  // Vertical Axis Line (Main Panel)
  ctx.beginPath();
  ctx.strokeStyle = theme.gridColor;
  ctx.moveTo(priceAxisX, top);
  ctx.lineTo(priceAxisX, top + height);
  ctx.stroke();

  for (let p = startTick; p <= maxPrice; p += step) {
    const normalized = (p - minPrice) / safeRange;
    const y = top + height * (1 - normalized);

    if (y < top - 1 || y > top + height + 1) continue;

    const label = p.toFixed(2);
    const textWidth = ctx.measureText(label).width;
    const textX = config.axisPosition === 'left'
      ? priceAxisX - textWidth - 5
      : priceAxisX + 5;

    ctx.fillText(label, textX, y + 3);
  }

  // --- Date Axis Labels ---
  // The date axis should be at the very bottom of the main chart.
  // 'top' is padding.top, 'height' is the main panel height.
  // So the bottom of the main chart is 'top + height'.

  const axisY = top + height;

  // Horizontal Axis Line
  ctx.beginPath();
  ctx.strokeStyle = theme.gridColor;
  ctx.moveTo(padding.left, axisY);
  ctx.lineTo(canvasWidth - padding.right, axisY);
  ctx.stroke();

  if (items.length === 0) return;

  const plotWidth = canvasWidth - padding.left - padding.right;
  const numTimeLabels = Math.max(2, Math.floor(plotWidth / 100));
  const interval = Math.ceil(items.length / numTimeLabels);
  const visibleDuration = visibleTimeRange.end - visibleTimeRange.start;

  for (let i = 0; i < items.length; i += interval) {
    const item = items[i];
    const x = item.wickX;

    if (x < padding.left || x > canvasWidth - padding.right) continue;

    const dateStr = formatDate(item.timestamp, visibleDuration);
    const textWidth = ctx.measureText(dateStr).width;

    ctx.fillText(dateStr, x - textWidth / 2, axisY + 15);
  }
};

export const drawIndicatorAxis = (
    ctx: CanvasRenderingContext2D,
    layout: LayoutResult,
    config: RenderConfig,
    theme: Theme,
    top: number,
    height: number
): void => {
    const { canvasWidth, padding } = config;
    const { indicatorMin, indicatorMax } = layout;

    // Safety check
    if (indicatorMin === undefined || indicatorMax === undefined) return;

    ctx.fillStyle = theme.textColor;
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = 1;
    ctx.font = '10px sans-serif';

    const priceAxisX = config.axisPosition === 'left' ? padding.left : canvasWidth - padding.right;

    // Vertical Axis Line
    ctx.beginPath();
    ctx.moveTo(priceAxisX, top);
    ctx.lineTo(priceAxisX, top + height);
    ctx.stroke();

    const range = indicatorMax - indicatorMin;
    const safeRange = range || 1;

    // Maybe just 3 ticks? Min, Mid, Max?
    const ticks = [indicatorMin, (indicatorMin + indicatorMax) / 2, indicatorMax];

    ticks.forEach(val => {
        const normalized = (val - indicatorMin) / safeRange;
        const y = top + height * (1 - normalized);

        const label = val.toFixed(2);
        const textWidth = ctx.measureText(label).width;
        const textX = config.axisPosition === 'left'
          ? priceAxisX - textWidth - 5
          : priceAxisX + 5;

        ctx.fillText(label, textX, y + 3);

        // Optional: Grid line for these ticks inside indicator panel
        if (config.showGrid) {
            ctx.save();
            ctx.strokeStyle = theme.gridColor;
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(canvasWidth - padding.right, y);
            ctx.stroke();
            ctx.restore();
        }
    });
};

export const measureAxisDimensions = (
  ctx: CanvasRenderingContext2D,
  minPrice: number,
  maxPrice: number,
  timeRangeMs: number
): { width: number; height: number } => {
    ctx.font = '10px sans-serif';

    const labelMin = minPrice.toFixed(2);
    const labelMax = maxPrice.toFixed(2);
    const widthMin = ctx.measureText(labelMin).width;
    const widthMax = ctx.measureText(labelMax).width;
    const maxLabelWidth = Math.max(widthMin, widthMax) + 15;

    const dateHeight = 30;

    return {
        width: maxLabelWidth,
        height: dateHeight
    };
};
