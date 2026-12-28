import type { EasingCurve } from '../types/project';

export interface EasingPreset {
  id: string;
  labelId: string;
  labelEn: string;
  curve: EasingCurve;
}

export const LINEAR_EASING: EasingCurve = {
  type: 'linear',
  x1: 0,
  y1: 0,
  x2: 1,
  y2: 1,
};

export const EASING_PRESETS: EasingPreset[] = [
  {
    id: 'linear',
    labelId: 'Linear',
    labelEn: 'Linear',
    curve: { type: 'linear', x1: 0, y1: 0, x2: 1, y2: 1 },
  },
  {
    id: 'ease-in',
    labelId: 'Halus Masuk',
    labelEn: 'Ease In',
    curve: { type: 'bezier', x1: 0.42, y1: 0, x2: 1, y2: 1 },
  },
  {
    id: 'ease-out',
    labelId: 'Halus Keluar',
    labelEn: 'Ease Out',
    curve: { type: 'bezier', x1: 0, y1: 0, x2: 0.58, y2: 1 },
  },
  {
    id: 'ease-in-out',
    labelId: 'Halus M-K',
    labelEn: 'Ease In-Out',
    curve: { type: 'bezier', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
  },
  {
    id: 'am-fast-slow',
    labelId: 'Cepat → Lambat',
    labelEn: 'Fast-Slow (JJ)',
    curve: { type: 'bezier', x1: 0.16, y1: 1, x2: 0.3, y2: 1 },
  },
  {
    id: 'am-slow-fast',
    labelId: 'Lambat → Cepat',
    labelEn: 'Slow-Fast (JJ)',
    curve: { type: 'bezier', x1: 0.7, y1: 0, x2: 0.84, y2: 0 },
  },
  {
    id: 'am-snap',
    labelId: 'Sentak Tengah',
    labelEn: 'Center Snap',
    curve: { type: 'bezier', x1: 0.85, y1: 0, x2: 0.15, y2: 1 },
  },
  {
    id: 'overshoot',
    labelId: 'Lewat (Overshoot)',
    labelEn: 'Back Out',
    curve: { type: 'bezier', x1: 0.34, y1: 1.45, x2: 0.64, y2: 1 },
  },
  {
    id: 'anticipate',
    labelId: 'Ancang-Ancang',
    labelEn: 'Back In',
    curve: { type: 'bezier', x1: 0.36, y1: 0, x2: 0.66, y2: -0.45 },
  },
  {
    id: 'bounce-out',
    labelId: 'Pantul Keluar',
    labelEn: 'Bounce Out',
    curve: { type: 'bounceOut', x1: 0.25, y1: 0.8, x2: 0.5, y2: 1 },
  },
  {
    id: 'elastic-out',
    labelId: 'Elastis',
    labelEn: 'Elastic Out',
    curve: { type: 'elasticOut', x1: 0.2, y1: 1.2, x2: 0.4, y2: 1 },
  },
  {
    id: 'step',
    labelId: 'Tangga (Hold)',
    labelEn: 'Step / Hold',
    curve: { type: 'step', x1: 1, y1: 0, x2: 1, y2: 0 },
  },
];

function sampleCubicBezier(t: number, p1: number, p2: number): number {
  const c = 3 * p1;
  const b = 3 * (p2 - p1) - c;
  const a = 1 - c - b;
  return ((a * t + b) * t + c) * t;
}

function sampleCubicBezierDerivative(t: number, p1: number, p2: number): number {
  const c = 3 * p1;
  const b = 3 * (p2 - p1) - c;
  const a = 1 - c - b;
  return (3 * a * t + 2 * b) * t + c;
}

export function solveCubicBezier(x: number, x1: number, y1: number, x2: number, y2: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x1 === y1 && x2 === y2) return x;

  // Newton-Raphson with bisection fallback
  let t = x;
  for (let i = 0; i < 8; i++) {
    const err = sampleCubicBezier(t, x1, x2) - x;
    if (Math.abs(err) < 1e-6) return sampleCubicBezier(t, y1, y2);
    const d = sampleCubicBezierDerivative(t, x1, x2);
    if (Math.abs(d) < 1e-6) break;
    t -= err / d;
  }

  let lo = 0;
  let hi = 1;
  t = x;
  for (let i = 0; i < 16; i++) {
    const v = sampleCubicBezier(t, x1, x2);
    if (Math.abs(v - x) < 1e-6) break;
    if (v < x) lo = t;
    else hi = t;
    t = 0.5 * (lo + hi);
  }
  return sampleCubicBezier(t, y1, y2);
}

function easeOutBounce(x: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

function easeOutElastic(x: number): number {
  if (x === 0) return 0;
  if (x === 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
}

export function evaluateEasing(curve: EasingCurve, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  switch (curve.type) {
    case 'linear':
      return clamped;
    case 'step':
      return clamped >= 1 ? 1 : 0;
    case 'bounceOut':
      return easeOutBounce(clamped);
    case 'bounceIn':
      return 1 - easeOutBounce(1 - clamped);
    case 'elasticOut':
      return easeOutElastic(clamped);
    case 'backOut': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
    }
    case 'backIn': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return c3 * clamped * clamped * clamped - c1 * clamped * clamped;
    }
    case 'bezier':
    default:
      return solveCubicBezier(clamped, curve.x1, curve.y1, curve.x2, curve.y2);
  }
}
