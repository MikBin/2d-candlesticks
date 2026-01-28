import { RenderConfig, Theme, ViewState, CandleData, LayoutResult, Candle2D } from '../types/index';
import { mergeConfig } from './config';
import { calculateLayout } from '../logic/layout';
import { renderChart } from '../render/renderer';
import { measureAxisDimensions } from '../render/axes';
import { handlePan, handleZoom } from '../interactions/handlers';
import { renderTooltip } from '../render/tooltip';

export class Engine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: RenderConfig;
  private data: CandleData[] = [];
  private viewState: ViewState;
  private theme: Theme;
  private animationFrameId?: number;

  private currentLayout: LayoutResult | null = null;
  private hoveredCandle: Candle2D | null = null;

  constructor(canvas: HTMLCanvasElement, config?: Partial<RenderConfig>) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D context');
    this.ctx = ctx;

    this.config = mergeConfig(config || {});

    // Default ViewState
    this.viewState = {
      offset: 0,
      panY: 0,
      zoom: 1.0,
    };

    // Default Theme (colors now in config, but keeping others)
    this.theme = {
      background: '#111111',
      upColor: '#00ff00',
      downColor: '#ff0000',
      wickColor: '#cccccc',
      wickWidth: 1,
      gridColor: '#333333',
      textColor: '#cccccc', // Slightly grey text
      indicatorLineColor: '#00bfff' // Default indicator color
    };

    this.setupEventListeners();
  }

  public setData(data: CandleData[]): void {
    this.data = data;
    this.render();
  }

  public updateConfig(newConfig: Partial<RenderConfig>): void {
    this.config = mergeConfig({ ...this.config, ...newConfig });
    this.render();
  }

  private setupEventListeners(): void {
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    this.canvas.addEventListener('mousedown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;

      this.viewState = handlePan(this.viewState, dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      this.requestRender();
    });

    // Hover Listener
    this.canvas.addEventListener('mousemove', (e) => {
      if (isDragging) return; // Don't check hover while dragging

      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (!this.currentLayout) return;

      // Hit Test
      // Check intersection with candle X range and vertical range (High to Low)
      const found = this.currentLayout.items.find(item => {
          // X Bounds: item.bodyX to item.bodyX + item.bodyWidth
          // Y Bounds: min(wickHighY, wickLowY) to max(wickHighY, wickLowY)
          const inX = x >= item.bodyX && x <= item.bodyX + item.bodyWidth;
          if (!inX) return false;

          const minY = Math.min(item.wickHighY, item.wickLowY);
          const maxY = Math.max(item.wickHighY, item.wickLowY);

          // Loosen Y bounds slightly for better UX? e.g. +/- 2px
          const inY = y >= (minY - 2) && y <= (maxY + 2);
          return inY;
      });

      if (found !== this.hoveredCandle) {
          this.hoveredCandle = found || null;
          this.requestRender();
      }
    });

    this.canvas.addEventListener('mouseleave', () => {
        if (this.hoveredCandle) {
            this.hoveredCandle = null;
            this.requestRender();
        }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = Math.sign(e.deltaY);
      this.viewState = handleZoom(this.viewState, delta);
      this.requestRender();
    });

    // Resize Observer
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        this.canvas.width = width;
        this.canvas.height = height;
        // Directly update config without full merge overhead if just size
        this.updateConfig({ canvasWidth: width, canvasHeight: height });
      }
    });
    ro.observe(this.canvas);
  }

  private requestRender(): void {
    if (!this.animationFrameId) {
      this.animationFrameId = requestAnimationFrame(() => this.render());
    }
  }

  private render(): void {
    this.animationFrameId = undefined;

    // Auto-Shrink / Auto-Padding Logic
    // 1. Calculate Initial Layout with current config padding
    let layout = calculateLayout(this.data, this.config, this.viewState);

    // 2. Measure Axes
    const visibleDuration = layout.visibleTimeRange.end - layout.visibleTimeRange.start;
    const dims = measureAxisDimensions(
        this.ctx,
        layout.minPrice,
        layout.maxPrice,
        visibleDuration || 86400000
    );

    // 3. Determine if padding needs update
    const requiredBottom = dims.height + 10;
    const requiredSide = dims.width + 10; // Left or Right based on config

    // Create effective padding
    const effectivePadding = { ...this.config.padding };

    // Update Bottom
    effectivePadding.bottom = Math.max(this.config.padding.bottom, requiredBottom);

    // Update Left/Right
    if (this.config.axisPosition === 'left') {
        effectivePadding.left = Math.max(this.config.padding.left, requiredSide);
    } else {
        effectivePadding.right = Math.max(this.config.padding.right, requiredSide);
    }

    // 4. Re-calculate layout with effective padding
    // We construct a temporary config for this frame
    const frameConfig: RenderConfig = {
        ...this.config,
        padding: effectivePadding
    };

    layout = calculateLayout(this.data, frameConfig, this.viewState);

    // Auto-Clamp Offset
    // If the view is completely out of bounds (due to normalization change shrinking width),
    // clamp it to the new valid range.
    if (layout.totalWidth > 0) {
      const plotWidth = frameConfig.canvasWidth - frameConfig.padding.left - frameConfig.padding.right;
      const visibleWorldWidth = plotWidth / this.viewState.zoom;
      const maxOffset = Math.max(0, layout.totalWidth - visibleWorldWidth);

      if (this.viewState.offset > maxOffset) {
        // We are out of bounds. Clamp and Re-layout.
        this.viewState = { ...this.viewState, offset: maxOffset };
        layout = calculateLayout(this.data, frameConfig, this.viewState);
      }
    }

    // Store for Hit Testing
    this.currentLayout = layout;

    // Clear
    this.ctx.fillStyle = this.theme.background;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Render Chart
    renderChart(this.ctx, layout, frameConfig, this.theme);

    // Render Tooltip
    if (this.hoveredCandle) {
        renderTooltip(this.ctx, this.hoveredCandle, this.theme);
    }
  }
}
