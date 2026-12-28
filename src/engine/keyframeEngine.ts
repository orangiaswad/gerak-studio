import { evaluateEasing, LINEAR_EASING } from '../data/easingPresets';
import type {
  AnimatableProperty,
  EasingCurve,
  EffectInstance,
  Keyframe,
  Layer,
} from '../types/project';
import { deepClone, lerp, uid } from '../utils/id';

export const KF_EPSILON = 0.02;

export function sortKeyframes(list: Keyframe[]): Keyframe[] {
  return [...list].sort((a, b) => a.time - b.time);
}

export function evaluateKeyframes(
  keyframes: Keyframe[] | undefined,
  time: number,
  fallback: number
): number {
  if (!keyframes || keyframes.length === 0) return fallback;
  if (keyframes.length === 1) return keyframes[0].value;

  const sorted = sortKeyframes(keyframes);
  if (time <= sorted[0].time) return sorted[0].value;
  if (time >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time;
      if (span <= 1e-6) return b.value;
      const rawT = (time - a.time) / span;
      const easedT = evaluateEasing(a.easing || LINEAR_EASING, rawT);
      return lerp(a.value, b.value, easedT);
    }
  }
  return fallback;
}

export function getLayerBaseValue(layer: Layer, prop: AnimatableProperty): number {
  switch (prop) {
    case 'x':
      return layer.transform.x;
    case 'y':
      return layer.transform.y;
    case 'z':
      return layer.transform.z;
    case 'rotation':
      return layer.transform.rotation;
    case 'scaleX':
      return layer.transform.scaleX;
    case 'scaleY':
      return layer.transform.scaleY;
    case 'skewX':
      return layer.transform.skewX;
    case 'skewY':
      return layer.transform.skewY;
    case 'opacity':
      return layer.transform.opacity;
    case 'anchorX':
      return layer.transform.anchorX;
    case 'anchorY':
      return layer.transform.anchorY;
    case 'width':
      return layer.width;
    case 'height':
      return layer.height;
    case 'cornerRadius':
      return layer.cornerRadius ?? 0;
    case 'strokeWidth':
      return layer.stroke.width;
    case 'fontSize':
      return layer.fontSize ?? 64;
    case 'letterSpacing':
      return layer.letterSpacing ?? 0;
    case 'drawProgress':
      return layer.drawProgress ?? 100;
  }
}

export function getLayerAnimatedValue(
  layer: Layer,
  prop: AnimatableProperty,
  time: number
): number {
  return evaluateKeyframes(layer.keyframes[prop], time, getLayerBaseValue(layer, prop));
}

export function getEffectAnimatedParam(
  fx: EffectInstance,
  paramKey: string,
  time: number
): number | string | boolean {
  const base = fx.params[paramKey];
  if (typeof base === 'number') {
    return evaluateKeyframes(fx.keyframes[paramKey], time, base);
  }
  return base;
}

export function upsertKeyframe(
  list: Keyframe[] | undefined,
  time: number,
  value: number,
  easing: EasingCurve = LINEAR_EASING
): Keyframe[] {
  const arr = list ? [...list] : [];
  const existingIdx = arr.findIndex((k) => Math.abs(k.time - time) <= KF_EPSILON);
  if (existingIdx >= 0) {
    arr[existingIdx] = { ...arr[existingIdx], value };
  } else {
    arr.push({
      id: uid('kf'),
      time,
      value,
      easing: deepClone(easing),
    });
  }
  return sortKeyframes(arr);
}

export function findKeyframeAtTime(
  list: Keyframe[] | undefined,
  time: number
): Keyframe | undefined {
  if (!list) return undefined;
  return list.find((k) => Math.abs(k.time - time) <= KF_EPSILON);
}

export function getAllLayerKeyframeTimes(layer: Layer): {
  propKey: string;
  keyframe: Keyframe;
}[] {
  const out: { propKey: string; keyframe: Keyframe }[] = [];
  for (const [prop, list] of Object.entries(layer.keyframes)) {
    if (!list) continue;
    for (const kf of list) {
      out.push({ propKey: prop, keyframe: kf });
    }
  }
  for (const fx of layer.effects) {
    for (const [paramKey, list] of Object.entries(fx.keyframes)) {
      if (!list) continue;
      for (const kf of list) {
        out.push({ propKey: `fx:${fx.id}:${paramKey}`, keyframe: kf });
      }
    }
  }
  return out;
}

export function getPrevNextKeyframeTime(
  list: Keyframe[] | undefined,
  currentTime: number,
  dir: 'prev' | 'next'
): number | null {
  if (!list || list.length === 0) return null;
  const sorted = sortKeyframes(list);
  if (dir === 'prev') {
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].time < currentTime - KF_EPSILON) return sorted[i].time;
    }
  } else {
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].time > currentTime + KF_EPSILON) return sorted[i].time;
    }
  }
  return null;
}

export function updateLayerPropOrKeyframe(
  layer: Layer,
  prop: AnimatableProperty,
  value: number,
  time: number
): Layer {
  const next: Layer = {
    ...layer,
    transform: { ...layer.transform },
    stroke: { ...layer.stroke },
    keyframes: { ...layer.keyframes },
  };

  // Set base value
  switch (prop) {
    case 'x': next.transform.x = value; break;
    case 'y': next.transform.y = value; break;
    case 'z': next.transform.z = value; break;
    case 'rotation': next.transform.rotation = value; break;
    case 'scaleX': next.transform.scaleX = value; break;
    case 'scaleY': next.transform.scaleY = value; break;
    case 'skewX': next.transform.skewX = value; break;
    case 'skewY': next.transform.skewY = value; break;
    case 'opacity': next.transform.opacity = value; break;
    case 'anchorX': next.transform.anchorX = value; break;
    case 'anchorY': next.transform.anchorY = value; break;
    case 'width': next.width = value; break;
    case 'height': next.height = value; break;
    case 'cornerRadius': next.cornerRadius = value; break;
    case 'strokeWidth': next.stroke.width = value; break;
    case 'fontSize': next.fontSize = value; break;
    case 'letterSpacing': next.letterSpacing = value; break;
    case 'drawProgress': next.drawProgress = value; break;
  }

  // If property already has keyframes, update/insert at current time
  const existing = next.keyframes[prop];
  if (existing && existing.length > 0) {
    next.keyframes[prop] = upsertKeyframe(existing, time, value);
  }
  return next;
}
