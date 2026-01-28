import { CandleData, VolumeNormalizationType } from '../types/index';

/**
 * Normalizes volume data into visual factors (e.g., width/depth) based on the selected strategy.
 * Returns an array of normalized values, typically between 0.1 and 1.0.
 *
 * @param data - Array of candle data containing volume information.
 * @param strategy - The normalization strategy to apply ('linear', 'log', 'decile', 'z-score').
 * @returns Array of normalized volume factors corresponding to the input data.
 */
export const normalizeVolume = (
  data: CandleData[],
  strategy: VolumeNormalizationType
): number[] => {
  if (data.length === 0) {
    return [];
  }

  // Extract non-negative volumes. Treat negative volumes as 0.
  const volumes = data.map((d) => Math.max(0, d.volume));

  // Handle case where all volumes are identical (variance = 0)
  const allSame = volumes.every((v) => v === volumes[0]);
  if (allSame) {
    return new Array(volumes.length).fill(0.5); // Default mid-range factor
  }

  switch (strategy) {
    case 'linear':
      return normalizeLinear(volumes);
    case 'log':
      return normalizeLog(volumes);
    case 'decile':
      return normalizeDecile(volumes);
    case 'z-score':
      return normalizeZScore(volumes);
    default:
      // Fallback to linear if strategy is unknown
      return normalizeLinear(volumes);
  }
};

/**
 * Linear Normalization:
 * Maps volumes linearly to range [0.1, 1.0].
 */
const normalizeLinear = (volumes: number[]): number[] => {
  let min = Infinity;
  let max = -Infinity;

  for (const v of volumes) {
    if (v < min) min = v;
    if (v > max) max = v;
  }

  const range = max - min;
  if (range === 0) return volumes.map(() => 0.5);

  return volumes.map((v) => 0.1 + 0.9 * ((v - min) / range));
};

/**
 * Logarithmic Normalization:
 * Applies Log10 to volumes, then maps linearly to range [0.1, 1.0].
 * Useful for data with massive outliers.
 */
const normalizeLog = (volumes: number[]): number[] => {
  // Use log10(v + 1) to handle 0 volumes gracefully
  const logs = volumes.map((v) => Math.log10(v + 1));

  return normalizeLinear(logs);
};

/**
 * Decile Normalization:
 * Maps volumes to discrete steps [0.1, 0.2, ..., 1.0] based on rank.
 * Handles ties by assigning the same percentile to identical values.
 */
const normalizeDecile = (volumes: number[]): number[] => {
  const n = volumes.length;

  // Sort volumes to determine rank
  const sorted = [...volumes].sort((a, b) => a - b);

  // Create a map of value -> max percentile
  // Using the index of the last occurrence ensures that if values are repeated,
  // they all get the rank of the highest index (e.g. 10, 10 -> indices 0, 1 -> rank 2)
  const percentiles = new Map<number, number>();

  for (let i = 0; i < n; i++) {
    const v = sorted[i];
    // Always overwrite, so the last index (highest rank) is stored
    percentiles.set(v, (i + 1) / n);
  }

  return volumes.map((v) => {
    const percentile = percentiles.get(v) || 0;

    // Map to 1-10 integer, then to 0.1-1.0
    const decile = Math.ceil(percentile * 10);
    const normalized = Math.max(1, Math.min(10, decile)) / 10;

    return normalized;
  });
};

/**
 * Z-Score Normalization:
 * Calculates Standard Score (z = (x - mean) / std).
 * Maps z-scores from [-3, 3] to [0.1, 1.0].
 * Values outside [-3, 3] are clamped.
 */
const normalizeZScore = (volumes: number[]): number[] => {
  const n = volumes.length;
  const mean = volumes.reduce((sum, v) => sum + v, 0) / n;

  const variance = volumes.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / n;
  const std = Math.sqrt(variance);

  if (std === 0) return volumes.map(() => 0.5);

  return volumes.map((v) => {
    const z = (v - mean) / std;

    // Clamp Z to [-3, 3]
    const clampedZ = Math.max(-3, Math.min(3, z));

    // Map [-3, 3] to [0, 1] -> [-3 maps to 0], [3 maps to 1]
    // (z - (-3)) / (3 - (-3)) = (z + 3) / 6
    const zeroOne = (clampedZ + 3) / 6;

    // Map [0, 1] to [0.1, 1.0]
    return 0.1 + 0.9 * zeroOne;
  });
};
