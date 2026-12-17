/* Núcleo puro de classificação temporal; não acessa câmera nem modifica a cena. */
export const SENSITIVITY = {
  low: { pinch: 0.045, motion: 0.025, zoom: 0.075 },
  medium: { pinch: 0.060, motion: 0.016, zoom: 0.050 },
  high: { pinch: 0.078, motion: 0.010, zoom: 0.035 },
};

export function classifyHand(landmarks, sensitivity = 'medium') {
  if (!Array.isArray(landmarks) || landmarks.length < 21) return null;
  const limits = SENSITIVITY[sensitivity] || SENSITIVITY.medium;
  const extended = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([tip, joint]) => landmarks[tip].y < landmarks[joint].y - 0.015);
  const pinchDistance = Math.hypot(landmarks[4].x - landmarks[8].x, landmarks[4].y - landmarks[8].y);
  const indexPoint = extended[0] && !extended[1] && !extended[2] && !extended[3];
  const openPalm = extended.every(Boolean);
  return {
    gesture: pinchDistance < limits.pinch ? 'pinch' : indexPoint ? 'point' : openPalm ? 'open' : 'idle',
    pinchDistance,
    center: { x: (landmarks[0].x + landmarks[5].x + landmarks[9].x + landmarks[13].x + landmarks[17].x) / 5, y: (landmarks[0].y + landmarks[5].y + landmarks[9].y + landmarks[13].y + landmarks[17].y) / 5 },
    index: { x: landmarks[8].x, y: landmarks[8].y },
  };
}

export class StableGestureGate {
  constructor(frames = 3) { this.frames = frames; this.last = ''; this.count = 0; this.active = ''; }
  update(candidate) {
    if (candidate !== this.last) { this.last = candidate; this.count = 1; }
    else this.count++;
    if (this.count >= this.frames) this.active = candidate;
    return this.active;
  }
  reset() { this.last = ''; this.count = 0; this.active = ''; }
}

export function smoothPoint(previous, current, alpha = 0.36) {
  if (!previous) return { ...current };
  return { x: previous.x + (current.x - previous.x) * alpha, y: previous.y + (current.y - previous.y) * alpha };
}

export function mirroredClientPoint(point, rect) {
  return { x: rect.left + (1 - point.x) * rect.width, y: rect.top + point.y * rect.height };
}

export function zoomFactor(previousDistance, currentDistance, threshold = 0.05) {
  if (!(previousDistance > 0) || !(currentDistance > 0)) return 1;
  const ratio = currentDistance / previousDistance;
  if (ratio > 1 + threshold) return 0.94;
  if (ratio < 1 - threshold) return 1.06;
  return 1;
}
