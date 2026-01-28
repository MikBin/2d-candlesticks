import { CandleData, RenderConfig, ViewState, Candle2D, LayoutResult } from '../types/index';
import { normalizeVolume } from '../algorithms/normalization';
import { DATE_AXIS_HEIGHT } from '../constants';

export const calculateLayout = (
  data: CandleData[],
  config: RenderConfig,
  view: ViewState
): LayoutResult => {
  const result: LayoutResult = {
    items: [],
    minPrice: 0,
    maxPrice: 0,
    visibleTimeRange: { start: 0, end: 0 },
    totalWidth: 0
  };

  if (data.length === 0) return result;

  const widthFactors = normalizeVolume(data, config.volumeNormalization);

  // Constants
  const BASE_UNIT_WIDTH = 10;
  // Determine Gap (Margin) in World Units
  const gap = BASE_UNIT_WIDTH * config.gapRatio;

  const worldLayout: { x: number; width: number; index: number }[] = [];
  let currentX = 0;

  for (let i = 0; i < data.length; i++) {
    const factor = widthFactors[i];
    const fullWidth = BASE_UNIT_WIDTH * factor;

    const bodyWidth = Math.max(0.1, fullWidth - gap);
    // Center the body in the allocated space
    const offset = (fullWidth - bodyWidth) / 2;

    worldLayout.push({
      x: currentX + offset, // Start of body
      width: bodyWidth,
      index: i
    });

    currentX += fullWidth; // Advance by full step
  }

  // Visible Range
  const totalWidth = currentX;

  const { canvasWidth, canvasHeight, padding } = config;

  // Calculate Vertical Layout Area
  const totalPlotHeight = canvasHeight - padding.top - padding.bottom;

  let mainPlotHeight = totalPlotHeight;
  let indicatorPlotHeight = 0;
  let indicatorTop = 0;

  // Reserve space for indicator if active
  // Updated: Check activeIndicators array length
  const hasIndicators = config.showIndicators && config.activeIndicators && config.activeIndicators.length > 0;

  if (hasIndicators) {
      indicatorPlotHeight = totalPlotHeight * config.indicatorPanelHeightRatio;
      mainPlotHeight = totalPlotHeight - indicatorPlotHeight - DATE_AXIS_HEIGHT;
      if (mainPlotHeight < 0) mainPlotHeight = 0;
      indicatorTop = padding.top + mainPlotHeight + DATE_AXIS_HEIGHT;
  }

  // ViewState offset is in World Units (Pixels/Zoom).
  const plotWidth = canvasWidth - padding.left - padding.right;
  const visibleWorldLeft = view.offset;
  const visibleWorldRight = view.offset + (plotWidth / view.zoom);

  const visibleItems = [];
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  let minTime = Infinity;
  let maxTime = -Infinity;

  // Indicator Extents
  let indMin = Infinity;
  let indMax = -Infinity;
  // We'll collect raw data first, then map to screen coordinates later
  // Map<indicatorName, Array<{x, val}>>
  const rawIndicatorPoints: Record<string, { x: number, val: number }[]> = {};

  if (hasIndicators) {
      config.activeIndicators!.forEach(indName => {
          rawIndicatorPoints[indName] = [];
      });
  }

  for (let i = 0; i < data.length; i++) {
    const item = worldLayout[i];
    const itemRight = item.x + item.width;

    if (itemRight >= visibleWorldLeft && item.x <= visibleWorldRight) {
      const d = data[i];
      visibleItems.push({ ...item, data: d });

      minPrice = Math.min(minPrice, d.low);
      maxPrice = Math.max(maxPrice, d.high);
      minTime = Math.min(minTime, d.timestamp);
      maxTime = Math.max(maxTime, d.timestamp);

      // Indicator Min/Max
      if (hasIndicators && d.indicators) {
          config.activeIndicators!.forEach(indName => {
              const val = d.indicators![indName];
              if (val !== undefined && val !== null) {
                  indMin = Math.min(indMin, val);
                  indMax = Math.max(indMax, val);

                  // Calculate Center X for this candle
                  const screenBodyX = (item.x - view.offset) * view.zoom + padding.left;
                  const screenBodyWidth = item.width * view.zoom;
                  const centerX = screenBodyX + screenBodyWidth / 2;

                  rawIndicatorPoints[indName].push({ x: centerX, val });
              }
          });
      }
    }
  }

  if (visibleItems.length === 0) {
    return { ...result, totalWidth };
  }

  // Padding Price Range
  const priceRange = maxPrice - minPrice;
  const paddedMin = minPrice - (priceRange * 0.05);
  const paddedMax = maxPrice + (priceRange * 0.05);
  const safeRange = (paddedMax - paddedMin) || 1;

  // Map to Screen for Candles
  const items: Candle2D[] = visibleItems.map(item => {
    const { data: d, x: worldBodyX, width: worldBodyWidth } = item;

    // Screen X
    const screenBodyX = (worldBodyX - view.offset) * view.zoom + padding.left;
    const screenBodyWidth = worldBodyWidth * view.zoom;

    const mapY = (price: number) => {
      const normalized = (price - paddedMin) / safeRange;
      // Main Plot Area: padding.top to padding.top + mainPlotHeight
      return padding.top + mainPlotHeight * (1 - normalized) + view.panY;
    };

    const openY = mapY(d.open);
    const closeY = mapY(d.close);
    const highY = mapY(d.high);
    const lowY = mapY(d.low);

    const bodyTop = Math.min(openY, closeY);
    const bodyHeight = Math.abs(closeY - openY);

    const isUp = d.close >= d.open;
    const color = isUp ? config.candleColors.up : config.candleColors.down;

    return {
      ...d,
      x: screenBodyX,
      y: (highY + lowY) / 2,
      bodyX: screenBodyX,
      bodyY: bodyTop,
      bodyWidth: screenBodyWidth,
      bodyHeight: Math.max(1, bodyHeight),
      wickX: screenBodyX + screenBodyWidth / 2,
      wickHighY: highY,
      wickLowY: lowY,
      color
    };
  });

  // Calculate Indicator Paths
  const indicatorPaths: Record<string, {x: number, y: number}[]> = {};

  // If we collected indicator points, we might want to return the computed min/max for axis drawing
  let resultIndMin = indMin;
  let resultIndMax = indMax;

  if (hasIndicators && indMin !== Infinity) {
      let range = indMax - indMin;
      if (range === 0) range = 1;

      // Add 5% padding to indicator as well
      const pIndMin = indMin - range * 0.05;
      const pIndMax = indMax + range * 0.05;
      const safeIndRange = pIndMax - pIndMin;

      resultIndMin = pIndMin;
      resultIndMax = pIndMax;

      config.activeIndicators!.forEach(indName => {
          const points = rawIndicatorPoints[indName];
          if (points && points.length > 0) {
              indicatorPaths[indName] = points.map(p => {
                  const normalizedInd = (p.val - pIndMin) / safeIndRange;
                  const indY = indicatorTop + indicatorPlotHeight * (1 - normalizedInd);
                  return { x: p.x, y: indY };
              });
          }
      });
  }

  return {
    items,
    minPrice: paddedMin,
    maxPrice: paddedMax,
    visibleTimeRange: { start: minTime, end: maxTime },
    totalWidth,
    indicatorPaths: hasIndicators ? indicatorPaths : undefined,
    indicatorMin: resultIndMin !== Infinity ? resultIndMin : undefined,
    indicatorMax: resultIndMax !== -Infinity ? resultIndMax : undefined
  };
};
