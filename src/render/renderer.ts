import { LayoutResult, RenderConfig, Theme } from '../types/index';
import { DATE_AXIS_HEIGHT } from '../constants';
import { drawGrid, drawAxisLabels, drawIndicatorAxis } from './axes';

export const renderChart = (
  ctx: CanvasRenderingContext2D,
  layout: LayoutResult,
  config: RenderConfig,
  theme: Theme
): void => {
  const { items, indicatorPaths } = layout;
  const { padding, canvasWidth, canvasHeight, showIndicators, indicatorPanelHeightRatio } = config;

  // Determine Plot Areas
  const totalPlotHeight = canvasHeight - padding.top - padding.bottom;
  let mainPlotHeight = totalPlotHeight;
  let indicatorTop = 0;
  let indicatorHeight = 0;

  const hasIndicators = showIndicators && config.activeIndicators && config.activeIndicators.length > 0;

  if (hasIndicators) {
      indicatorHeight = totalPlotHeight * indicatorPanelHeightRatio;
      mainPlotHeight = totalPlotHeight - indicatorHeight - DATE_AXIS_HEIGHT;
      indicatorTop = padding.top + mainPlotHeight + DATE_AXIS_HEIGHT;
  }

  // 1. Draw Grid (Clipped to Main Plot Area)
  ctx.save();
  ctx.beginPath();
  ctx.rect(
      padding.left,
      padding.top,
      canvasWidth - padding.left - padding.right,
      mainPlotHeight
  );
  ctx.clip();

  // Assuming drawGrid is updated to accept bounds
  drawGrid(ctx, layout, config, theme, padding.top, mainPlotHeight);

  // 2. Draw Candles (Clipped to Main Plot Area)
  items.forEach(candle => {
    const wickColor = theme.wickColor;

    // Draw Wick
    ctx.beginPath();
    ctx.strokeStyle = wickColor;
    ctx.lineWidth = theme.wickWidth;
    ctx.moveTo(candle.wickX, candle.wickHighY);
    ctx.lineTo(candle.wickX, candle.wickLowY);
    ctx.stroke();

    // Draw Body
    ctx.fillStyle = candle.color;

    ctx.fillRect(
      candle.bodyX,
      candle.bodyY,
      candle.bodyWidth,
      candle.bodyHeight
    );
  });

  ctx.restore();

  // 3. Draw Axis Labels (Unclipped)
  drawAxisLabels(ctx, layout, config, theme, padding.top, mainPlotHeight);

  // 4. Draw Indicator Panel
  if (hasIndicators && indicatorPaths) {
      // Clip to indicator area
      ctx.save();
      ctx.beginPath();
      ctx.rect(
          padding.left,
          indicatorTop,
          canvasWidth - padding.left - padding.right,
          indicatorHeight
      );
      ctx.clip();

      // Draw Separator Line
      ctx.beginPath();
      ctx.strokeStyle = theme.gridColor;
      ctx.moveTo(padding.left, indicatorTop - 5); // Center of gap
      ctx.lineTo(canvasWidth - padding.right, indicatorTop - 5);
      ctx.stroke();

      // Draw Indicator Lines
      Object.keys(indicatorPaths).forEach(indName => {
          const path = indicatorPaths[indName];
          if (path.length === 0) return;

          const color = (config.indicatorColors && config.indicatorColors[indName]) || theme.indicatorLineColor || '#00bfff';

          ctx.beginPath();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;

          ctx.moveTo(path[0].x, path[0].y);
          for (let i = 1; i < path.length; i++) {
              ctx.lineTo(path[i].x, path[i].y);
          }
          ctx.stroke();
      });

      ctx.restore();

      // Draw Legend (Simple text in top-left of indicator panel)
      renderIndicatorLegend(ctx, config, theme, indicatorTop);

      // Draw Indicator Axis
      drawIndicatorAxis(ctx, layout, config, theme, indicatorTop, indicatorHeight);
  }
};

const renderIndicatorLegend = (
  ctx: CanvasRenderingContext2D,
  config: RenderConfig,
  theme: Theme,
  panelTop: number
): void => {
    if (!config.activeIndicators || config.activeIndicators.length === 0) return;

    ctx.save();
    ctx.font = '12px sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const left = config.padding.left + 10;
    const top = panelTop + 5;

    let currentLeft = left;

    config.activeIndicators.forEach(indName => {
        const color = (config.indicatorColors && config.indicatorColors[indName]) || theme.indicatorLineColor || '#00bfff';

        // Draw Color Box
        ctx.fillStyle = color;
        ctx.fillRect(currentLeft, top + 2, 10, 10);

        // Draw Text
        ctx.fillStyle = theme.textColor;
        ctx.fillText(indName, currentLeft + 15, top);

        // Advance
        const textWidth = ctx.measureText(indName).width;
        currentLeft += 15 + textWidth + 15; // 15 gap
    });

    ctx.restore();
};
