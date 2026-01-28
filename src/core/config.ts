import { RenderConfig, VolumeNormalizationType } from '../types/index';

const DEFAULT_CONFIG: RenderConfig = {
  canvasWidth: 800,
  canvasHeight: 600,
  padding: { top: 20, bottom: 40, left: 50, right: 50 },
  volumeNormalization: 'linear',
  axisPosition: 'right',
  candleColors: { up: '#00ff00', down: '#ff0000' },
  gapRatio: 0.1, // 10% gap
  showGrid: true,
  showIndicators: false,
  indicatorPanelHeightRatio: 0.25,
  activeIndicators: [],
  indicatorColors: {}
};

const VALID_VOLUME_NORMALIZATIONS: Set<VolumeNormalizationType> = new Set([
  'log',
  'linear',
  'decile',
  'z-score',
]);

export const createDefaultConfig = (): RenderConfig => {
  return {
    ...DEFAULT_CONFIG,
    padding: { ...DEFAULT_CONFIG.padding },
    candleColors: { ...DEFAULT_CONFIG.candleColors },
    activeIndicators: [],
    indicatorColors: {},
  };
};

export const mergeConfig = (userConfig: Partial<RenderConfig>): RenderConfig => {
  // Start with default config
  const config: RenderConfig = {
    ...DEFAULT_CONFIG,
    ...userConfig,
    padding: {
      ...DEFAULT_CONFIG.padding,
      ...(userConfig.padding || {}),
    },
    candleColors: {
      ...DEFAULT_CONFIG.candleColors,
      ...(userConfig.candleColors || {}),
    },
    activeIndicators: userConfig.activeIndicators || DEFAULT_CONFIG.activeIndicators,
    indicatorColors: {
      ...DEFAULT_CONFIG.indicatorColors,
      ...(userConfig.indicatorColors || {}),
    }
  };

  validateConfig(config);

  return config;
};

const validateConfig = (config: RenderConfig): void => {
  if (config.canvasWidth <= 0) {
    throw new Error(`Invalid canvasWidth: ${config.canvasWidth}. Must be > 0.`);
  }
  if (config.canvasHeight <= 0) {
    throw new Error(`Invalid canvasHeight: ${config.canvasHeight}. Must be > 0.`);
  }

  const { top, bottom, left, right } = config.padding;
  if (top < 0 || bottom < 0 || left < 0 || right < 0) {
    throw new Error(
      `Invalid padding values: top=${top}, bottom=${bottom}, left=${left}, right=${right}. All must be >= 0.`
    );
  }

  if (!VALID_VOLUME_NORMALIZATIONS.has(config.volumeNormalization)) {
    throw new Error(
      `Invalid volumeNormalization: '${config.volumeNormalization}'. Must be one of: ${Array.from(
        VALID_VOLUME_NORMALIZATIONS
      ).join(', ')}.`
    );
  }

  if (config.gapRatio < 0 || config.gapRatio >= 1) {
      throw new Error(`Invalid gapRatio: ${config.gapRatio}. Must be between 0 and 1.`);
  }

  if (config.indicatorPanelHeightRatio <= 0 || config.indicatorPanelHeightRatio >= 0.9) {
    throw new Error(`Invalid indicatorPanelHeightRatio: ${config.indicatorPanelHeightRatio}. Must be between 0 and 0.9.`);
  }
};
