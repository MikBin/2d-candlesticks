import { Candle2D, Theme } from '../types/index';

export const renderTooltip = (
  ctx: CanvasRenderingContext2D,
  candle: Candle2D,
  theme: Theme
): void => {
  // 1. Format Data
  const priceFormatter = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const volumeFormatter = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
  });

  const lines = [
    `Open: ${priceFormatter.format(candle.open)}`,
    `High: ${priceFormatter.format(candle.high)}`,
    `Low: ${priceFormatter.format(candle.low)}`,
    `Close: ${priceFormatter.format(candle.close)}`,
    `Vol: ${volumeFormatter.format(candle.volume)}`,
  ];

  // 2. Measure Text
  ctx.save();
  ctx.font = '12px sans-serif';
  const lineHeight = 16;
  const padding = 8;

  let maxWidth = 0;
  lines.forEach(line => {
    const w = ctx.measureText(line).width;
    maxWidth = Math.max(maxWidth, w);
  });

  const width = maxWidth + padding * 2;
  const height = lines.length * lineHeight + padding * 2;

  // 3. Calculate Position
  // Center vertically on the candle's visual center
  const candleCenterY = (candle.wickHighY + candle.wickLowY) / 2;
  const candleRight = candle.bodyX + candle.bodyWidth;

  let x = candleRight + 10;
  let y = candleCenterY - height / 2;

  // Boundary Checks
  const canvasWidth = ctx.canvas.width;
  const canvasHeight = ctx.canvas.height;

  // Flip X if offscreen
  if (x + width > canvasWidth) {
    x = candle.bodyX - width - 10;
  }

  // Clamp Y
  if (y < 0) y = 10;
  if (y + height > canvasHeight) y = canvasHeight - height - 10;

  // 4. Draw Background
  // Use a hardcoded dark color for tooltip background to ensure contrast over chart
  ctx.fillStyle = 'rgba(40, 40, 40, 0.95)';
  ctx.strokeStyle = theme.wickColor || '#cccccc';
  ctx.lineWidth = 1;

  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, 4);
  } else {
      ctx.rect(x, y, width, height);
  }
  ctx.fill();
  ctx.stroke();

  // 5. Draw Text
  ctx.fillStyle = theme.textColor || '#ffffff';
  ctx.textBaseline = 'top';

  lines.forEach((line, i) => {
    ctx.fillText(line, x + padding, y + padding + (i * lineHeight));
  });

  ctx.restore();
};
