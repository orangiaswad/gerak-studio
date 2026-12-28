import type { EffectInstance, Layer, Project, ShapeKind } from '../types/project';
import { getEffectAnimatedParam, getLayerAnimatedValue } from './keyframeEngine';

export interface RenderOptions {
  selectedLayerId?: string | null;
  showOverlays?: boolean;
  showGuides?: boolean;
  viewZoom?: number;
  viewPanX?: number;
  viewPanY?: number;
  freehandDraft?: { x: number; y: number }[];
  vectorDraft?: { x: number; y: number }[];
  snapLines?: { x: boolean; y: boolean };
  forExport?: boolean;
}

export interface HandleHit {
  type: 'rotate' | 'scale-tl' | 'scale-tr' | 'scale-bl' | 'scale-br' | 'anchor' | 'body';
  layerId: string;
}

// Media cache (images & videos)
const imageCache = new Map<string, HTMLImageElement>();
const videoCache = new Map<string, HTMLVideoElement>();

export function getCachedImage(src: string): HTMLImageElement | null {
  if (!src) return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getCachedVideo(src: string): HTMLVideoElement {
  let vid = videoCache.get(src);
  if (!vid) {
    vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.src = src;
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    videoCache.set(src, vid);
  }
  return vid;
}

export function syncMediaPlayback(project: Project, time: number, isPlaying: boolean) {
  for (const layer of project.layers) {
    if (layer.type !== 'video' || !layer.mediaSrc) continue;
    const vid = getCachedVideo(layer.mediaSrc);
    const active = time >= layer.startTime && time <= layer.endTime && layer.visible;
    if (!active) {
      if (!vid.paused) vid.pause();
      continue;
    }
    const targetTime = Math.max(0, (time - layer.startTime) * (layer.speed || 1) + (layer.mediaOffset || 0));
    vid.playbackRate = Math.max(0.25, Math.min(4, layer.speed || 1));
    vid.muted = !!layer.muted;
    vid.volume = Math.max(0, Math.min(1, (layer.volume ?? 100) / 100));
    if (Math.abs(vid.currentTime - targetTime) > 0.18) {
      try {
        vid.currentTime = targetTime;
      } catch {
        // ignore seek before metadata
      }
    }
    if (isPlaying && vid.paused) {
      vid.play().catch(() => {});
    } else if (!isPlaying && !vid.paused) {
      vid.pause();
    }
  }
}

export interface EvaluatedTransform {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  skewX: number;
  skewY: number;
  anchorX: number;
  anchorY: number;
  opacity: number;
}

function getLocalTransform(layer: Layer, time: number): EvaluatedTransform {
  const localTime = time;
  let x = getLayerAnimatedValue(layer, 'x', localTime);
  let y = getLayerAnimatedValue(layer, 'y', localTime);
  const z = getLayerAnimatedValue(layer, 'z', localTime);
  let rotation = getLayerAnimatedValue(layer, 'rotation', localTime);
  let scaleX = getLayerAnimatedValue(layer, 'scaleX', localTime) / 100;
  let scaleY = getLayerAnimatedValue(layer, 'scaleY', localTime) / 100;
  const skewX = getLayerAnimatedValue(layer, 'skewX', localTime);
  const skewY = getLayerAnimatedValue(layer, 'skewY', localTime);
  const anchorX = getLayerAnimatedValue(layer, 'anchorX', localTime);
  const anchorY = getLayerAnimatedValue(layer, 'anchorY', localTime);
  let opacity = getLayerAnimatedValue(layer, 'opacity', localTime) / 100;

  // Approximate Z depth perspective scale
  if (z !== 0) {
    const persp = 1000 / Math.max(120, 1000 - z);
    scaleX *= persp;
    scaleY *= persp;
  }

  // Transform-level procedural effects (Oscillate, Swing, Shake, Pulse, Blink)
  for (const fx of layer.effects) {
    if (!fx.enabled) continue;
    if (fx.defId === 'oscillate') {
      const ang = (Number(getEffectAnimatedParam(fx, 'angle', time)) * Math.PI) / 180;
      const freq = Number(getEffectAnimatedParam(fx, 'frequency', time));
      const mag = Number(getEffectAnimatedParam(fx, 'magnitude', time));
      const disp = Math.sin(time * freq * Math.PI * 2) * mag;
      x += Math.cos(ang) * disp;
      y += Math.sin(ang) * disp;
    } else if (fx.defId === 'swing') {
      const freq = Number(getEffectAnimatedParam(fx, 'frequency', time));
      const a1 = Number(getEffectAnimatedParam(fx, 'angle1', time));
      const a2 = Number(getEffectAnimatedParam(fx, 'angle2', time));
      const s = 0.5 + 0.5 * Math.sin(time * freq * Math.PI * 2);
      rotation += a1 + (a2 - a1) * s;
    } else if (fx.defId === 'cameraShake') {
      const mag = Number(getEffectAnimatedParam(fx, 'magnitude', time));
      const spd = Number(getEffectAnimatedParam(fx, 'speed', time));
      const rotAmt = Number(getEffectAnimatedParam(fx, 'rotation', time));
      const nx = Math.sin(time * spd * 1.7 + 1.3) * Math.cos(time * spd * 0.9);
      const ny = Math.cos(time * spd * 2.1 + 0.7) * Math.sin(time * spd * 1.1);
      const nr = Math.sin(time * spd * 2.4 + 2.5);
      x += nx * mag;
      y += ny * mag;
      rotation += nr * rotAmt;
    } else if (fx.defId === 'pulseScale') {
      const freq = Number(getEffectAnimatedParam(fx, 'frequency', time));
      const amt = Number(getEffectAnimatedParam(fx, 'amount', time)) / 100;
      const p = Math.pow(Math.max(0, Math.sin(time * freq * Math.PI)), 2);
      const mult = 1 + p * amt;
      scaleX *= mult;
      scaleY *= mult;
    } else if (fx.defId === 'blink') {
      const freq = Number(getEffectAnimatedParam(fx, 'frequency', time));
      const minOp = Number(fx.params.minOpacity ?? 15) / 100;
      const phase = Math.sin(time * freq * Math.PI * 2);
      if (phase < 0) opacity *= minOp;
    }
  }

  return { x, y, rotation, scaleX, scaleY, skewX, skewY, anchorX, anchorY, opacity };
}

function applyParentMatrix(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  layersById: Map<string, Layer>,
  time: number,
  visited = new Set<string>()
) {
  if (visited.has(layer.id)) return;
  visited.add(layer.id);

  if (layer.parentId) {
    const parent = layersById.get(layer.parentId);
    if (parent) {
      applyParentMatrix(ctx, parent, layersById, time, visited);
    }
  }

  const tf = getLocalTransform(layer, time);
  ctx.translate(tf.x, tf.y);
  ctx.rotate((tf.rotation * Math.PI) / 180);
  if (tf.skewX !== 0 || tf.skewY !== 0) {
    ctx.transform(
      1,
      Math.tan((tf.skewY * Math.PI) / 180),
      Math.tan((tf.skewX * Math.PI) / 180),
      1,
      0,
      0
    );
  }
  const fx = layer.flipX ? -1 : 1;
  const fy = layer.flipY ? -1 : 1;
  ctx.scale(tf.scaleX * fx, tf.scaleY * fy);
  ctx.translate(-tf.anchorX, -tf.anchorY);
}

function getEffectiveOpacity(
  layer: Layer,
  layersById: Map<string, Layer>,
  time: number,
  visited = new Set<string>()
): number {
  if (visited.has(layer.id)) return 1;
  visited.add(layer.id);
  const tf = getLocalTransform(layer, time);
  const selfOp = Math.max(0, Math.min(1, tf.opacity));
  if (layer.parentId) {
    const parent = layersById.get(layer.parentId);
    if (parent && parent.type !== 'null') {
      return selfOp * getEffectiveOpacity(parent, layersById, time, visited);
    }
  }
  return selfOp;
}

function buildFilterString(effects: EffectInstance[], time: number): string {
  const parts: string[] = [];
  for (const fx of effects) {
    if (!fx.enabled) continue;
    switch (fx.defId) {
      case 'brightnessContrast': {
        const b = 100 + Number(getEffectAnimatedParam(fx, 'brightness', time));
        const c = 100 + Number(getEffectAnimatedParam(fx, 'contrast', time));
        parts.push(`brightness(${Math.max(0, b)}%) contrast(${Math.max(0, c)}%)`);
        break;
      }
      case 'saturation': {
        const s = 100 + Number(getEffectAnimatedParam(fx, 'saturation', time));
        parts.push(`saturate(${Math.max(0, s)}%)`);
        break;
      }
      case 'hueShift': {
        const a = Number(getEffectAnimatedParam(fx, 'angle', time));
        parts.push(`hue-rotate(${a}deg)`);
        break;
      }
      case 'exposure': {
        const exp = Number(getEffectAnimatedParam(fx, 'exposure', time));
        const gamma = Number(getEffectAnimatedParam(fx, 'gamma', time));
        const br = Math.max(0, Math.pow(2, exp) * 100);
        const ct = Math.max(20, (1 / Math.max(0.2, gamma)) * 100);
        parts.push(`brightness(${br}%) contrast(${ct}%)`);
        break;
      }
      case 'grayscale': {
        const amt = Number(getEffectAnimatedParam(fx, 'amount', time));
        parts.push(`grayscale(${amt}%)`);
        break;
      }
      case 'sepia': {
        const amt = Number(getEffectAnimatedParam(fx, 'amount', time));
        parts.push(`sepia(${amt}%)`);
        break;
      }
      case 'invert': {
        const amt = Number(getEffectAnimatedParam(fx, 'amount', time));
        parts.push(`invert(${amt}%)`);
        break;
      }
      case 'gaussianBlur': {
        const str = Number(getEffectAnimatedParam(fx, 'strength', time));
        if (str > 0) parts.push(`blur(${str}px)`);
        break;
      }
    }
  }
  return parts.join(' ');
}

function drawShapePath(
  ctx: CanvasRenderingContext2D,
  kind: ShapeKind,
  w: number,
  h: number,
  cornerRadius = 0,
  sides = 6,
  innerRatio = 0.45
) {
  const hw = w / 2;
  const hh = h / 2;
  ctx.beginPath();

  switch (kind) {
    case 'rect':
      ctx.rect(-hw, -hh, w, h);
      break;
    case 'roundedRect': {
      const r = Math.min(cornerRadius, hw, hh);
      ctx.moveTo(-hw + r, -hh);
      ctx.lineTo(hw - r, -hh);
      ctx.quadraticCurveTo(hw, -hh, hw, -hh + r);
      ctx.lineTo(hw, hh - r);
      ctx.quadraticCurveTo(hw, hh, hw - r, hh);
      ctx.lineTo(-hw + r, hh);
      ctx.quadraticCurveTo(-hw, hh, -hw, hh - r);
      ctx.lineTo(-hw, -hh + r);
      ctx.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      ctx.closePath();
      break;
    }
    case 'circle':
      ctx.arc(0, 0, Math.min(hw, hh), 0, Math.PI * 2);
      break;
    case 'ring':
      ctx.arc(0, 0, Math.min(hw, hh), -Math.PI / 2, Math.PI * 1.5);
      break;
    case 'ellipse':
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      break;
    case 'triangle':
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      break;
    case 'polygon': {
      const n = Math.max(3, Math.round(sides));
      for (let i = 0; i < n; i++) {
        const ang = (i * Math.PI * 2) / n - Math.PI / 2;
        const px = Math.cos(ang) * hw;
        const py = Math.sin(ang) * hh;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'star': {
      const n = Math.max(3, Math.round(sides));
      for (let i = 0; i < n * 2; i++) {
        const ang = (i * Math.PI) / n - Math.PI / 2;
        const rad = i % 2 === 0 ? 1 : Math.max(0.15, Math.min(0.9, innerRatio));
        const px = Math.cos(ang) * hw * rad;
        const py = Math.sin(ang) * hh * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'arrow': {
      const shaftH = h * 0.28;
      ctx.moveTo(-hw, -shaftH);
      ctx.lineTo(hw * 0.2, -shaftH);
      ctx.lineTo(hw * 0.2, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw * 0.2, hh);
      ctx.lineTo(hw * 0.2, shaftH);
      ctx.lineTo(-hw, shaftH);
      ctx.closePath();
      break;
    }
    case 'line':
      ctx.moveTo(-hw, 0);
      ctx.lineTo(hw, 0);
      break;
    case 'heart': {
      ctx.moveTo(0, hh * 0.72);
      ctx.bezierCurveTo(-hw * 1.15, hh * 0.05, -hw * 0.95, -hh * 1.0, 0, -hh * 0.35);
      ctx.bezierCurveTo(hw * 0.95, -hh * 1.0, hw * 1.15, hh * 0.05, 0, hh * 0.72);
      ctx.closePath();
      break;
    }
  }
}

function createFillStyle(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  w: number,
  h: number
): string | CanvasGradient {
  if (layer.fill.mode === 'gradient') {
    const ang = (layer.fill.gradientAngle * Math.PI) / 180;
    const dx = Math.cos(ang) * (w / 2);
    const dy = Math.sin(ang) * (h / 2);
    const grad = ctx.createLinearGradient(-dx, -dy, dx, dy);
    grad.addColorStop(0, layer.fill.color);
    grad.addColorStop(1, layer.fill.gradientColor2 || layer.fill.color);
    return grad;
  }
  return layer.fill.color;
}

function drawLayerContent(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  time: number
) {
  const w = Math.max(2, getLayerAnimatedValue(layer, 'width', time));
  const h = Math.max(2, getLayerAnimatedValue(layer, 'height', time));
  const cornerRadius = getLayerAnimatedValue(layer, 'cornerRadius', time);
  const strokeWidth = getLayerAnimatedValue(layer, 'strokeWidth', time);
  const drawProg = Math.max(0, Math.min(100, getLayerAnimatedValue(layer, 'drawProgress', time))) / 100;

  // Apply base drop shadow from layer style or shadow/glow effect
  const glowFx = layer.effects.find((f) => f.enabled && f.defId === 'glow');
  const dsFx = layer.effects.find((f) => f.enabled && f.defId === 'dropShadow');

  if (glowFx) {
    const col = String(glowFx.params.color || '#00D4A8');
    const rad = Number(getEffectAnimatedParam(glowFx, 'radius', time));
    ctx.shadowColor = col;
    ctx.shadowBlur = rad;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  } else if (dsFx) {
    ctx.shadowColor = String(dsFx.params.color || '#000000');
    ctx.shadowBlur = Number(getEffectAnimatedParam(dsFx, 'blur', time));
    ctx.shadowOffsetX = Number(getEffectAnimatedParam(dsFx, 'offsetX', time));
    ctx.shadowOffsetY = Number(getEffectAnimatedParam(dsFx, 'offsetY', time));
  } else if (layer.shadow.enabled) {
    ctx.shadowColor = layer.shadow.color;
    ctx.shadowBlur = layer.shadow.blur;
    ctx.shadowOffsetX = layer.shadow.offsetX;
    ctx.shadowOffsetY = layer.shadow.offsetY;
  }

  if (layer.type === 'shape') {
    const kind = layer.shapeKind || 'rect';
    drawShapePath(ctx, kind, w, h, cornerRadius, layer.sides ?? 6, layer.innerRadius ?? 0.45);
    if (layer.fill.enabled && kind !== 'line' && kind !== 'ring') {
      ctx.fillStyle = createFillStyle(ctx, layer, w, h);
      ctx.fill();
    }
    if (layer.stroke.enabled || kind === 'line' || kind === 'ring') {
      const sw = Math.max(1, strokeWidth || 4);
      ctx.strokeStyle = layer.stroke.enabled ? layer.stroke.color : layer.fill.color;
      ctx.lineWidth = sw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (drawProg < 0.999) {
        const approxLen =
          kind === 'ring' || kind === 'circle'
            ? Math.PI * Math.min(w, h)
            : 2 * (w + h);
        ctx.setLineDash([approxLen * drawProg, approxLen * 2]);
      } else if (layer.stroke.dashed) {
        ctx.setLineDash([sw * 3.5, sw * 2.2]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (layer.type === 'text') {
    const fontSize = getLayerAnimatedValue(layer, 'fontSize', time);
    const letterSpacing = getLayerAnimatedValue(layer, 'letterSpacing', time);
    const fontFamily = layer.fontFamily || 'Plus Jakarta Sans';
    const fontWeight = layer.fontWeight || '700';
    const fontStyle = layer.fontStyle || 'normal';
    const lineHeight = layer.lineHeight || 1.15;
    const align = layer.textAlign || 'center';
    const text = layer.text || '';
    const lines = text.split('\n');
    const totalH = lines.length * fontSize * lineHeight;

    ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const fillStyle = createFillStyle(ctx, layer, w, totalH);
    const anim = layer.textAnim;
    const localElapsed = Math.max(0, time - layer.startTime);

    lines.forEach((line, lineIdx) => {
      const ly = -totalH / 2 + (lineIdx + 0.5) * fontSize * lineHeight;
      const chars = [...line];
      const widths = chars.map((ch) => ctx.measureText(ch).width + letterSpacing);
      const lineW = widths.reduce((a, b) => a + b, 0) - (chars.length ? letterSpacing : 0);

      let cursorX = -lineW / 2;
      if (align === 'left') cursorX = -w / 2;
      if (align === 'right') cursorX = w / 2 - lineW;

      chars.forEach((ch, idx) => {
        const chW = widths[idx];
        let offsetY = 0;
        let alphaMult = 1;
        let scaleMult = 1;

        if (anim && anim.type !== 'none') {
          const tChar = Math.max(0, Math.min(1, localElapsed * 2.2 * (anim.speed || 1) - idx * (anim.spread || 0.08) * 0.25));
          const eased = 1 - Math.pow(1 - tChar, 3);
          if (anim.type === 'fade') alphaMult = eased;
          else if (anim.type === 'slideUp') {
            alphaMult = eased;
            offsetY = (1 - eased) * fontSize * 0.55;
          } else if (anim.type === 'scale') {
            alphaMult = eased;
            scaleMult = 0.2 + eased * 0.8;
          } else if (anim.type === 'wave') {
            offsetY = Math.sin(time * 5 * (anim.speed || 1) + idx * 0.6) * fontSize * 0.12;
          } else if (anim.type === 'typewriter') {
            alphaMult = tChar > 0.05 ? 1 : 0;
          }
        }

        if (alphaMult > 0.01) {
          ctx.save();
          ctx.globalAlpha *= alphaMult;
          ctx.translate(cursorX + chW / 2, ly + offsetY);
          if (scaleMult !== 1) ctx.scale(scaleMult, scaleMult);
          const drawX = -((chW - letterSpacing) / 2);

          if (layer.fill.enabled) {
            ctx.fillStyle = fillStyle;
            ctx.fillText(ch, drawX, 0);
          }
          if (layer.stroke.enabled) {
            ctx.strokeStyle = layer.stroke.color;
            ctx.lineWidth = Math.max(1, strokeWidth);
            ctx.lineJoin = 'round';
            ctx.strokeText(ch, drawX, 0);
          }
          ctx.restore();
        }
        cursorX += chW;
      });
    });
  } else if (layer.type === 'image' && layer.mediaSrc) {
    const img = getCachedImage(layer.mediaSrc);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#1e2633';
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
  } else if (layer.type === 'video' && layer.mediaSrc) {
    const vid = getCachedVideo(layer.mediaSrc);
    if (vid.readyState >= 2) {
      ctx.drawImage(vid, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#9aa7b8';
      ctx.font = '600 18px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Memuat Video...', 0, 0);
    }
  } else if (layer.type === 'freehand' && layer.points && layer.points.length > 1) {
    const count = Math.max(2, Math.floor(layer.points.length * drawProg));
    ctx.beginPath();
    ctx.moveTo(layer.points[0].x, layer.points[0].y);
    for (let i = 1; i < count; i++) {
      ctx.lineTo(layer.points[i].x, layer.points[i].y);
    }
    ctx.strokeStyle = layer.stroke.color || layer.fill.color;
    ctx.lineWidth = Math.max(1, layer.brushWidth ?? strokeWidth ?? 8);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if (layer.type === 'vector' && layer.vectorNodes && layer.vectorNodes.length > 1) {
    ctx.beginPath();
    ctx.moveTo(layer.vectorNodes[0].x, layer.vectorNodes[0].y);
    for (let i = 1; i < layer.vectorNodes.length; i++) {
      ctx.lineTo(layer.vectorNodes[i].x, layer.vectorNodes[i].y);
    }
    if (layer.vectorClosed) ctx.closePath();
    if (layer.fill.enabled && layer.vectorClosed) {
      ctx.fillStyle = createFillStyle(ctx, layer, w, h);
      ctx.fill();
    }
    if (layer.stroke.enabled) {
      ctx.strokeStyle = layer.stroke.color;
      ctx.lineWidth = Math.max(1, strokeWidth || 4);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  // Border / stroke effect around layer box
  const borderFx = layer.effects.find((f) => f.enabled && f.defId === 'borderGlow');
  if (borderFx) {
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = String(borderFx.params.color || '#ffffff');
    ctx.lineWidth = Number(getEffectAnimatedParam(borderFx, 'width', time));
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  ctx.shadowBlur = 0;
}

// Re-usable offscreen canvases for post-processing effects
function makeOffscreen(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function applyCanvasPostEffects(
  source: HTMLCanvasElement,
  effects: EffectInstance[],
  time: number
): HTMLCanvasElement {
  let current = source;
  const W = source.width;
  const H = source.height;

  for (const fx of effects) {
    if (!fx.enabled) continue;

    if (fx.defId === 'tiles') {
      const crop = Math.max(0.5, Number(getEffectAnimatedParam(fx, 'crop', time)));
      const offX = (Number(getEffectAnimatedParam(fx, 'offsetX', time)) / 100) * W;
      const offY = (Number(getEffectAnimatedParam(fx, 'offsetY', time)) / 100) * H;
      const mirror = Boolean(fx.params.mirror);

      const out = makeOffscreen(W, H);
      const octx = out.getContext('2d')!;
      const tw = W / crop;
      const th = H / crop;
      const startX = -Math.ceil((W + Math.abs(offX)) / tw) - 1;
      const endX = Math.ceil((W + Math.abs(offX)) / tw) + 1;
      const startY = -Math.ceil((H + Math.abs(offY)) / th) - 1;
      const endY = Math.ceil((H + Math.abs(offY)) / th) + 1;

      for (let gx = startX; gx <= endX; gx++) {
        for (let gy = startY; gy <= endY; gy++) {
          const px = W / 2 + (gx - 0.5) * tw + (offX % tw);
          const py = H / 2 + (gy - 0.5) * th + (offY % th);
          if (px > W || py > H || px + tw < 0 || py + th < 0) continue;
          octx.save();
          const mx = mirror && Math.abs(gx) % 2 === 1 ? -1 : 1;
          const my = mirror && Math.abs(gy) % 2 === 1 ? -1 : 1;
          octx.translate(px + tw / 2, py + th / 2);
          octx.scale(mx, my);
          octx.drawImage(current, -tw / 2, -th / 2, tw, th);
          octx.restore();
        }
      }
      current = out;
    } else if (fx.defId === 'motionBlur') {
      const str = Number(getEffectAnimatedParam(fx, 'strength', time));
      const ang = (Number(getEffectAnimatedParam(fx, 'angle', time)) * Math.PI) / 180;
      if (str > 0.5) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        const samples = 7;
        octx.globalAlpha = 1 / samples;
        for (let i = 0; i < samples; i++) {
          const k = (i / (samples - 1) - 0.5) * 2 * str;
          octx.drawImage(current, Math.cos(ang) * k, Math.sin(ang) * k);
        }
        current = out;
      }
    } else if (fx.defId === 'radialBlur') {
      const str = Number(getEffectAnimatedParam(fx, 'strength', time)) / 100;
      if (str > 0.01) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        const samples = 7;
        octx.globalAlpha = 1 / samples;
        for (let i = 0; i < samples; i++) {
          const s = 1 + (i / (samples - 1)) * str * 0.25;
          octx.save();
          octx.translate(W / 2, H / 2);
          octx.scale(s, s);
          octx.drawImage(current, -W / 2, -H / 2);
          octx.restore();
        }
        current = out;
      }
    } else if (fx.defId === 'waveWarp') {
      const mag = Number(getEffectAnimatedParam(fx, 'magnitude', time));
      const spacing = Math.max(10, Number(getEffectAnimatedParam(fx, 'spacing', time)));
      const spd = Number(getEffectAnimatedParam(fx, 'speed', time));
      if (mag > 0.5) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        const strip = 4;
        for (let y = 0; y < H; y += strip) {
          const dx = Math.sin((y / spacing) * Math.PI * 2 + time * spd * Math.PI) * mag;
          octx.drawImage(current, 0, y, W, strip, dx, y, W, strip);
        }
        current = out;
      }
    } else if (fx.defId === 'mirror') {
      const mode = String(fx.params.mode || 'horizontal');
      const out = makeOffscreen(W, H);
      const octx = out.getContext('2d')!;
      if (mode === 'horizontal' || mode === 'quad') {
        octx.drawImage(current, 0, 0, W / 2, H, 0, 0, W / 2, H);
        octx.save();
        octx.translate(W, 0);
        octx.scale(-1, 1);
        octx.drawImage(current, 0, 0, W / 2, H, 0, 0, W / 2, H);
        octx.restore();
      }
      if (mode === 'vertical') {
        octx.drawImage(current, 0, 0, W, H / 2, 0, 0, W, H / 2);
        octx.save();
        octx.translate(0, H);
        octx.scale(1, -1);
        octx.drawImage(current, 0, 0, W, H / 2, 0, 0, W, H / 2);
        octx.restore();
      } else if (mode === 'quad') {
        const tmp = makeOffscreen(W, H);
        const tctx = tmp.getContext('2d')!;
        tctx.drawImage(out, 0, 0);
        octx.clearRect(0, 0, W, H);
        octx.drawImage(tmp, 0, 0, W, H / 2, 0, 0, W, H / 2);
        octx.save();
        octx.translate(0, H);
        octx.scale(1, -1);
        octx.drawImage(tmp, 0, 0, W, H / 2, 0, 0, W, H / 2);
        octx.restore();
      }
      current = out;
    } else if (fx.defId === 'rgbSplit') {
      const amt = Number(getEffectAnimatedParam(fx, 'amount', time));
      const ang = (Number(getEffectAnimatedParam(fx, 'angle', time)) * Math.PI) / 180;
      if (amt > 0.5) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        const dx = Math.cos(ang) * amt;
        const dy = Math.sin(ang) * amt;
        octx.drawImage(current, 0, 0);
        octx.globalCompositeOperation = 'screen';
        octx.globalAlpha = 0.65;
        // Red shift
        const rc = makeOffscreen(W, H);
        const rctx = rc.getContext('2d')!;
        rctx.drawImage(current, dx, dy);
        rctx.globalCompositeOperation = 'source-in';
        rctx.fillStyle = '#ff2a55';
        rctx.fillRect(0, 0, W, H);
        octx.drawImage(rc, 0, 0);
        // Cyan shift
        const bc = makeOffscreen(W, H);
        const bctx = bc.getContext('2d')!;
        bctx.drawImage(current, -dx, -dy);
        bctx.globalCompositeOperation = 'source-in';
        bctx.fillStyle = '#00e5ff';
        bctx.fillRect(0, 0, W, H);
        octx.drawImage(bc, 0, 0);
        current = out;
      }
    } else if (fx.defId === 'glitch') {
      const str = Number(getEffectAnimatedParam(fx, 'strength', time)) / 100;
      const slices = Math.max(2, Math.round(Number(fx.params.slices ?? 8)));
      if (str > 0.02) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        const sliceH = H / slices;
        const tick = Math.floor(time * 16);
        for (let i = 0; i < slices; i++) {
          const seed = Math.sin(i * 127.1 + tick * 311.7) * 43758.5453;
          const rnd = seed - Math.floor(seed);
          const dx = rnd > 0.45 ? (rnd - 0.72) * 160 * str : 0;
          octx.drawImage(current, 0, i * sliceH, W, sliceH, dx, i * sliceH, W, sliceH);
        }
        current = out;
      }
    } else if (fx.defId === 'pixelate') {
      const size = Math.max(2, Math.round(Number(getEffectAnimatedParam(fx, 'size', time))));
      const sw = Math.max(1, Math.floor(W / size));
      const sh = Math.max(1, Math.floor(H / size));
      const small = makeOffscreen(sw, sh);
      small.getContext('2d')!.drawImage(current, 0, 0, sw, sh);
      const out = makeOffscreen(W, H);
      const octx = out.getContext('2d')!;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(small, 0, 0, sw, sh, 0, 0, W, H);
      current = out;
    } else if (fx.defId === 'solidTint') {
      const amt = Number(getEffectAnimatedParam(fx, 'amount', time)) / 100;
      const color = String(fx.params.color || '#00D4A8');
      if (amt > 0.01) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        octx.drawImage(current, 0, 0);
        octx.globalCompositeOperation = 'source-atop';
        octx.globalAlpha = amt;
        octx.fillStyle = color;
        octx.fillRect(0, 0, W, H);
        current = out;
      }
    } else if (fx.defId === 'colorTemp') {
      const amt = Number(getEffectAnimatedParam(fx, 'amount', time));
      if (Math.abs(amt) > 1) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        octx.drawImage(current, 0, 0);
        octx.globalCompositeOperation = 'source-atop';
        octx.globalAlpha = Math.abs(amt) / 220;
        octx.fillStyle = amt > 0 ? '#ff9d2e' : '#38bdf8';
        octx.fillRect(0, 0, W, H);
        current = out;
      }
    } else if (fx.defId === 'vignette') {
      const strength = Number(getEffectAnimatedParam(fx, 'strength', time)) / 100;
      const size = Number(getEffectAnimatedParam(fx, 'size', time)) / 100;
      const out = makeOffscreen(W, H);
      const octx = out.getContext('2d')!;
      octx.drawImage(current, 0, 0);
      const grad = octx.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.25 * size,
        W / 2,
        H / 2,
        Math.hypot(W, H) * 0.52
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.95, strength)})`);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, W, H);
      current = out;
    } else if (fx.defId === 'scanlines') {
      const spacing = Math.max(2, Number(fx.params.spacing ?? 4));
      const opacity = Number(getEffectAnimatedParam(fx, 'opacity', time)) / 100;
      const out = makeOffscreen(W, H);
      const octx = out.getContext('2d')!;
      octx.drawImage(current, 0, 0);
      octx.fillStyle = `rgba(0,0,0,${opacity})`;
      for (let y = 0; y < H; y += spacing * 2) {
        octx.fillRect(0, y, W, spacing);
      }
      current = out;
    } else if (fx.defId === 'posterize') {
      const levels = Math.max(2, Math.round(Number(getEffectAnimatedParam(fx, 'levels', time))));
      const out = makeOffscreen(W, H);
      const octx = out.getContext('2d')!;
      octx.drawImage(current, 0, 0);
      const imgData = octx.getImageData(0, 0, W, H);
      const d = imgData.data;
      const step = 255 / (levels - 1);
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.round(Math.round(d[i] / step) * step);
        d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
        d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
      }
      octx.putImageData(imgData, 0, 0);
      current = out;
    } else if (fx.defId === 'noise') {
      const amount = Number(getEffectAnimatedParam(fx, 'amount', time)) / 100;
      if (amount > 0.01) {
        const out = makeOffscreen(W, H);
        const octx = out.getContext('2d')!;
        octx.drawImage(current, 0, 0);
        const grain = makeOffscreen(Math.min(320, W), Math.min(180, H));
        const gctx = grain.getContext('2d')!;
        const gd = gctx.createImageData(grain.width, grain.height);
        const tick = Math.floor(time * 24) * 19;
        for (let i = 0; i < gd.data.length; i += 4) {
          const r = (Math.sin(i * 12.9898 + tick) * 43758.5453) % 1;
          const v = Math.abs(r) * 255;
          gd.data[i] = v;
          gd.data[i + 1] = v;
          gd.data[i + 2] = v;
          gd.data[i + 3] = Math.round(amount * 95);
        }
        gctx.putImageData(gd, 0, 0);
        octx.drawImage(grain, 0, 0, W, H);
        current = out;
      }
    }
  }

  return current;
}

const POST_FX_IDS = new Set([
  'tiles',
  'motionBlur',
  'radialBlur',
  'waveWarp',
  'mirror',
  'rgbSplit',
  'glitch',
  'pixelate',
  'solidTint',
  'colorTemp',
  'vignette',
  'scanlines',
  'posterize',
  'noise',
]);

function drawCheckerboard(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const s = 20;
  ctx.fillStyle = '#202630';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2c3442';
  for (let y = 0; y < h; y += s) {
    for (let x = 0; x < w; x += s) {
      if (((x / s) + (y / s)) % 2 === 0) {
        ctx.fillRect(x, y, s, s);
      }
    }
  }
}

export function renderProjectToCanvas(
  compCanvas: HTMLCanvasElement,
  project: Project,
  time: number,
  forExport = false
) {
  const W = project.width;
  const H = project.height;
  if (compCanvas.width !== W || compCanvas.height !== H) {
    compCanvas.width = W;
    compCanvas.height = H;
  }
  const ctx = compCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  // Background
  if (project.backgroundMode === 'transparent') {
    if (!forExport) drawCheckerboard(ctx, W, H);
  } else if (project.backgroundMode === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
  } else if (project.backgroundMode === 'green') {
    ctx.fillStyle = '#00b140';
    ctx.fillRect(0, 0, W, H);
  } else if (project.backgroundMode === 'black') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = project.backgroundColor || '#0b0e14';
    ctx.fillRect(0, 0, W, H);
  }

  const layersById = new Map(project.layers.map((l) => [l.id, l]));
  const hasSolo = project.layers.some((l) => l.solo);

  // Render bottom-to-top (array index 0 is TOP layer in timeline, like Alight Motion / AE)
  const ordered = [...project.layers].reverse();

  // Check if any active Camera layer exists
  const camLayer = ordered.find(
    (l) => l.type === 'camera' && l.visible && time >= l.startTime && time <= l.endTime
  );

  ctx.save();
  if (camLayer) {
    const ctf = getLocalTransform(camLayer, time);
    ctx.translate(W / 2, H / 2);
    ctx.scale(1 / Math.max(0.1, ctf.scaleX), 1 / Math.max(0.1, ctf.scaleY));
    ctx.rotate((-ctf.rotation * Math.PI) / 180);
    ctx.translate(-W / 2 - ctf.x, -H / 2 - ctf.y);
  }

  for (const layer of ordered) {
    if (!layer.visible) continue;
    if (hasSolo && !layer.solo) continue;
    if (time < layer.startTime || time > layer.endTime) continue;
    if (layer.type === 'audio' || layer.type === 'null' || layer.type === 'camera') continue;

    // Adjustment layer applies CSS filter / post fx over everything drawn beneath it
    if (layer.type === 'adjustment') {
      const snap = makeOffscreen(W, H);
      const sctx = snap.getContext('2d')!;
      const fStr = buildFilterString(layer.effects, time);
      if (fStr) sctx.filter = fStr;
      sctx.drawImage(compCanvas, 0, 0);
      sctx.filter = 'none';
      const processed = applyCanvasPostEffects(snap, layer.effects, time);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, getEffectiveOpacity(layer, layersById, time)));
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(processed, 0, 0);
      ctx.restore();
      continue;
    }

    const op = getEffectiveOpacity(layer, layersById, time);
    if (op <= 0.002) continue;

    const filterStr = buildFilterString(layer.effects, time);
    const hasPostFx = layer.effects.some((f) => f.enabled && POST_FX_IDS.has(f.defId));

    if (hasPostFx || layer.maskMode !== 'none') {
      const off = makeOffscreen(W, H);
      const octx = off.getContext('2d')!;
      octx.save();
      octx.translate(W / 2, H / 2);
      applyParentMatrix(octx, layer, layersById, time);
      if (filterStr) octx.filter = filterStr;
      drawLayerContent(octx, layer, time);
      octx.restore();

      const processed = hasPostFx ? applyCanvasPostEffects(off, layer.effects, time) : off;

      ctx.save();
      ctx.globalAlpha = op;
      if (layer.maskMode === 'clip') {
        ctx.globalCompositeOperation = 'destination-in';
      } else if (layer.maskMode === 'exclude') {
        ctx.globalCompositeOperation = 'destination-out';
      } else {
        ctx.globalCompositeOperation = layer.blendMode || 'source-over';
      }
      ctx.drawImage(processed, 0, 0);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = op;
      ctx.globalCompositeOperation = layer.blendMode || 'source-over';
      if (filterStr) ctx.filter = filterStr;
      ctx.translate(W / 2, H / 2);
      applyParentMatrix(ctx, layer, layersById, time);
      drawLayerContent(ctx, layer, time);
      ctx.restore();
    }
  }

  ctx.restore();
}

export function getLayerCornersInProjectSpace(
  layer: Layer,
  project: Project,
  time: number
): { x: number; y: number }[] {
  const layersById = new Map(project.layers.map((l) => [l.id, l]));
  const w = Math.max(16, getLayerAnimatedValue(layer, 'width', time));
  const h = Math.max(16, getLayerAnimatedValue(layer, 'height', time));
  const hw = w / 2;
  const hh = h / 2;

  const tempCanvas = document.createElement('canvas');
  const tctx = tempCanvas.getContext('2d')!;
  tctx.translate(project.width / 2, project.height / 2);
  applyParentMatrix(tctx, layer, layersById, time);
  const m = tctx.getTransform();

  const pts = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
    { x: 0, y: -hh - 34 }, // rotate knob
    { x: 0, y: 0 }, // anchor
  ];
  return pts.map((p) => ({
    x: m.a * p.x + m.c * p.y + m.e,
    y: m.b * p.x + m.d * p.y + m.f,
  }));
}

export function renderViewportCanvas(
  displayCanvas: HTMLCanvasElement,
  compCanvas: HTMLCanvasElement,
  project: Project,
  time: number,
  options: RenderOptions
) {
  const dpr = window.devicePixelRatio || 1;
  const rect = displayCanvas.getBoundingClientRect();
  const cw = Math.max(1, Math.floor(rect.width * dpr));
  const ch = Math.max(1, Math.floor(rect.height * dpr));
  if (displayCanvas.width !== cw || displayCanvas.height !== ch) {
    displayCanvas.width = cw;
    displayCanvas.height = ch;
  }

  renderProjectToCanvas(compCanvas, project, time, false);

  const ctx = displayCanvas.getContext('2d')!;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const fitScale = Math.min((rect.width - 48) / project.width, (rect.height - 48) / project.height);
  const zoom = (options.viewZoom ?? 1) * Math.max(0.05, fitScale);
  const drawW = project.width * zoom;
  const drawH = project.height * zoom;
  const ox = (rect.width - drawW) / 2 + (options.viewPanX ?? 0);
  const oy = (rect.height - drawH) / 2 + (options.viewPanY ?? 0);

  // Drop shadow behind artboard
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#000';
  ctx.fillRect(ox, oy, drawW, drawH);
  ctx.restore();

  // Draw composed frame
  ctx.drawImage(compCanvas, ox, oy, drawW, drawH);

  // Artboard crisp border
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, drawW, drawH);

  // Safe center guides
  if (options.showGuides || options.snapLines?.x || options.snapLines?.y) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    if (options.showGuides || options.snapLines?.x) {
      ctx.strokeStyle = options.snapLines?.x ? '#00D4A8' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = options.snapLines?.x ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(ox + drawW / 2, oy);
      ctx.lineTo(ox + drawW / 2, oy + drawH);
      ctx.stroke();
    }
    if (options.showGuides || options.snapLines?.y) {
      ctx.strokeStyle = options.snapLines?.y ? '#00D4A8' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = options.snapLines?.y ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(ox, oy + drawH / 2);
      ctx.lineTo(ox + drawW, oy + drawH / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Freehand live preview
  if (options.freehandDraft && options.freehandDraft.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#00D4A8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const p0 = options.freehandDraft[0];
    ctx.moveTo(ox + (p0.x + project.width / 2) * zoom, oy + (p0.y + project.height / 2) * zoom);
    for (let i = 1; i < options.freehandDraft.length; i++) {
      const p = options.freehandDraft[i];
      ctx.lineTo(ox + (p.x + project.width / 2) * zoom, oy + (p.y + project.height / 2) * zoom);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Vector pen draft preview
  if (options.vectorDraft && options.vectorDraft.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#00D4A8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    options.vectorDraft.forEach((p, idx) => {
      const sx = ox + (p.x + project.width / 2) * zoom;
      const sy = oy + (p.y + project.height / 2) * zoom;
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    options.vectorDraft.forEach((p) => {
      const sx = ox + (p.x + project.width / 2) * zoom;
      const sy = oy + (p.y + project.height / 2) * zoom;
      ctx.fillStyle = '#0c0f14';
      ctx.strokeStyle = '#00D4A8';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  // Selection gizmo
  if (options.showOverlays && options.selectedLayerId) {
    const sel = project.layers.find((l) => l.id === options.selectedLayerId);
    if (sel && sel.visible && time >= sel.startTime && time <= sel.endTime && sel.type !== 'audio') {
      const pts = getLayerCornersInProjectSpace(sel, project, time).map((p) => ({
        x: ox + p.x * zoom,
        y: oy + p.y * zoom,
      }));
      const [tl, tr, br, bl, rotKnob, anchor] = pts;
      const topMid = { x: (tl.x + tr.x) / 2, y: (tl.y + tr.y) / 2 };

      ctx.save();
      ctx.strokeStyle = '#00D4A8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      ctx.stroke();

      // Rotate stem + knob
      ctx.beginPath();
      ctx.moveTo(topMid.x, topMid.y);
      ctx.lineTo(rotKnob.x, rotKnob.y);
      ctx.stroke();

      ctx.fillStyle = '#0c0f14';
      ctx.strokeStyle = '#00D4A8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rotKnob.x, rotKnob.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Corner scale handles
      [tl, tr, br, bl].forEach((c) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#00D4A8';
        ctx.lineWidth = 1.8;
        ctx.fillRect(c.x - 4.5, c.y - 4.5, 9, 9);
        ctx.strokeRect(c.x - 4.5, c.y - 4.5, 9, 9);
      });

      // Anchor / Pivot crosshair
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(anchor.x - 8, anchor.y);
      ctx.lineTo(anchor.x + 8, anchor.y);
      ctx.moveTo(anchor.x, anchor.y - 8);
      ctx.lineTo(anchor.x, anchor.y + 8);
      ctx.stroke();

      ctx.restore();
    }
  }

  ctx.restore();
}

export function getArtboardTransform(
  displayCanvas: HTMLCanvasElement,
  project: Project,
  viewZoom: number,
  viewPanX: number,
  viewPanY: number
) {
  const rect = displayCanvas.getBoundingClientRect();
  const fitScale = Math.min((rect.width - 48) / project.width, (rect.height - 48) / project.height);
  const zoom = viewZoom * Math.max(0.05, fitScale);
  const drawW = project.width * zoom;
  const drawH = project.height * zoom;
  const ox = (rect.width - drawW) / 2 + viewPanX;
  const oy = (rect.height - drawH) / 2 + viewPanY;
  return { ox, oy, zoom, drawW, drawH };
}

function pointInPoly(x: number, y: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function hitTestCanvas(
  displayCanvas: HTMLCanvasElement,
  project: Project,
  time: number,
  clientX: number,
  clientY: number,
  selectedLayerId: string | null,
  viewZoom: number,
  viewPanX: number,
  viewPanY: number
): HandleHit | null {
  const rect = displayCanvas.getBoundingClientRect();
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;
  const { ox, oy, zoom } = getArtboardTransform(displayCanvas, project, viewZoom, viewPanX, viewPanY);

  // First test selected layer gizmo handles
  if (selectedLayerId) {
    const sel = project.layers.find((l) => l.id === selectedLayerId);
    if (sel && sel.visible && !sel.locked && time >= sel.startTime && time <= sel.endTime) {
      const pts = getLayerCornersInProjectSpace(sel, project, time).map((p) => ({
        x: ox + p.x * zoom,
        y: oy + p.y * zoom,
      }));
      const [tl, tr, br, bl, rotKnob, anchor] = pts;
      const dist = (a: { x: number; y: number }) => Math.hypot(sx - a.x, sy - a.y);

      if (dist(rotKnob) <= 11) return { type: 'rotate', layerId: sel.id };
      if (dist(tl) <= 10) return { type: 'scale-tl', layerId: sel.id };
      if (dist(tr) <= 10) return { type: 'scale-tr', layerId: sel.id };
      if (dist(br) <= 10) return { type: 'scale-br', layerId: sel.id };
      if (dist(bl) <= 10) return { type: 'scale-bl', layerId: sel.id };
      if (dist(anchor) <= 9) return { type: 'anchor', layerId: sel.id };
    }
  }

  // Hit test layers top-to-bottom
  for (const layer of project.layers) {
    if (!layer.visible || layer.locked) continue;
    if (layer.type === 'audio' || layer.type === 'adjustment' || layer.type === 'camera') continue;
    if (time < layer.startTime || time > layer.endTime) continue;

    const pts = getLayerCornersInProjectSpace(layer, project, time).map((p) => ({
      x: ox + p.x * zoom,
      y: oy + p.y * zoom,
    }));
    const poly = pts.slice(0, 4);
    if (pointInPoly(sx, sy, poly)) {
      return { type: 'body', layerId: layer.id };
    }
  }
  return null;
}
