export const AR_SCALE_LIMITS = Object.freeze({ minMeters: 0.08, maxMeters: 0.75, initialMeters: 0.28 });

export function clampMeters(value, limits = AR_SCALE_LIMITS) {
  const number = Number(value);
  if (!Number.isFinite(number)) return limits.initialMeters;
  return Math.min(limits.maxMeters, Math.max(limits.minMeters, number));
}

export function scaleForLongestSide(modelLongestSide, targetMeters = AR_SCALE_LIMITS.initialMeters) {
  const dimension = Number(modelLongestSide);
  if (!Number.isFinite(dimension) || dimension <= 0) throw new RangeError('A dimensão maior do modelo precisa ser positiva.');
  return clampMeters(targetMeters) / dimension;
}

export function metersAfterFactor(currentMeters, factor) {
  const multiplier = Number(factor);
  if (!Number.isFinite(multiplier) || multiplier <= 0) return clampMeters(currentMeters);
  return clampMeters(Number(currentMeters) * multiplier);
}

export function getXRTranslation(matrix) {
  if (!matrix || matrix.length !== 16 || !Array.from(matrix).every(Number.isFinite)) return null;
  return { x: matrix[12], y: matrix[13], z: matrix[14] };
}
