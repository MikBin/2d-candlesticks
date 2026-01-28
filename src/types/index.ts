// --- Data Structures ---

/**
 * Raw input data for a single candlestick.
 */
export interface CandleData {
  readonly timestamp: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume: number;
  readonly indicators?: Record<string, number | null>;
}

/**
 * Represents a candle in 2D space (calculated layout).
 */
export interface Candle2D extends CandleData {
  readonly x: number; // Screen/World X (left edge)
  readonly y: number; // Screen/World Y (midpoint or specific Y logic)
  readonly bodyX: number;
  readonly bodyY: number; // Top-left Y of body (min of open/close)
  readonly bodyWidth: number;
  readonly bodyHeight: number;
  readonly wickX: number; // Center of wick
  readonly wickHighY: number;
  readonly wickLowY: number;
  readonly color: string; // Computed color based on theme
}

// --- Configuration ---

export type VolumeNormalizationType = 'log' | 'linear' | 'decile' | 'z-score';

export interface RenderConfig {
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  readonly padding: { top: number; bottom: number; left: number; right: number };
  readonly volumeNormalization: VolumeNormalizationType;

  // New Configuration
  readonly axisPosition: 'left' | 'right';
  readonly candleColors: { up: string; down: string };
  readonly gapRatio: number; // Percentage of base unit width (0.0 to 1.0)
  readonly showGrid: boolean;

  // Indicator Panel Configuration
  readonly showIndicators: boolean;
  readonly indicatorPanelHeightRatio: number; // e.g. 0.3
  readonly activeIndicators?: string[]; // Updated: Support multiple indicators
  readonly indicatorColors?: Record<string, string>; // New: Custom colors for each indicator
}

export interface Theme {
  readonly background: string;
  readonly upColor: string; // Deprecated, use RenderConfig.candleColors
  readonly downColor: string; // Deprecated, use RenderConfig.candleColors
  readonly wickColor: string;
  readonly wickWidth: number;
  readonly gridColor: string;
  readonly textColor: string;
  readonly indicatorLineColor: string; // Default fallback color
}

// --- Layout Result ---
export interface LayoutResult {
  readonly items: Candle2D[];
  readonly minPrice: number;
  readonly maxPrice: number;
  readonly visibleTimeRange: { start: number; end: number };
  readonly totalWidth: number;

  // Indicator Layout
  readonly indicatorPaths?: Record<string, { x: number; y: number }[]>; // Updated: Multiple paths
  readonly indicatorMin?: number;
  readonly indicatorMax?: number;
}

// --- State Management ---

export interface ViewState {
  readonly offset: number; // Horizontal Pan (Pixels or Units?)
  readonly panY: number; // Vertical Pan (Price)
  readonly zoom: number; // Pixels per Unit (Width Scaling Factor)
}

// --- Functional Component Signatures ---

export type Renderer = (ctx: CanvasRenderingContext2D, layout: LayoutResult, config: RenderConfig, theme: Theme) => void;
