export type AppLanguage = 'id' | 'en';

export type LayerType =
  | 'shape'
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'freehand'
  | 'vector'
  | 'null'
  | 'camera'
  | 'adjustment'
  | 'group';

export type ShapeKind =
  | 'rect'
  | 'roundedRect'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'polygon'
  | 'star'
  | 'arrow'
  | 'line'
  | 'ring'
  | 'heart';

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export type MaskMode = 'none' | 'clip' | 'exclude';

export type EasingType =
  | 'linear'
  | 'bezier'
  | 'step'
  | 'bounceIn'
  | 'bounceOut'
  | 'elasticOut'
  | 'backOut'
  | 'backIn';

export interface EasingCurve {
  type: EasingType;
  /** Cubic bezier control points [x1, y1, x2, y2] */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Keyframe {
  id: string;
  /** Time relative to project start (seconds) */
  time: number;
  value: number;
  /** Easing applied FROM this keyframe TO the next keyframe */
  easing: EasingCurve;
}

export type AnimatableProperty =
  | 'x'
  | 'y'
  | 'z'
  | 'rotation'
  | 'scaleX'
  | 'scaleY'
  | 'skewX'
  | 'skewY'
  | 'opacity'
  | 'anchorX'
  | 'anchorY'
  | 'width'
  | 'height'
  | 'cornerRadius'
  | 'strokeWidth'
  | 'fontSize'
  | 'letterSpacing'
  | 'drawProgress';

export type EffectParamType = 'number' | 'color' | 'select' | 'boolean';

export interface EffectParamDef {
  key: string;
  labelId: string;
  labelEn: string;
  type: EffectParamType;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  defaultValue: number | string | boolean;
  keyframeable?: boolean;
  options?: { value: string; labelId: string; labelEn: string }[];
}

export type EffectCategory =
  | 'color'
  | 'blur'
  | 'distortion'
  | 'edge'
  | 'stylize'
  | 'drawing';

export interface EffectDefinition {
  id: string;
  nameId: string;
  nameEn: string;
  amAlias?: string;
  descId: string;
  descEn: string;
  category: EffectCategory;
  params: EffectParamDef[];
}

export interface EffectInstance {
  id: string;
  defId: string;
  enabled: boolean;
  params: Record<string, number | string | boolean>;
  keyframes: Record<string, Keyframe[]>;
}

export interface TextAnimationConfig {
  type: 'none' | 'fade' | 'slideUp' | 'scale' | 'wave' | 'typewriter';
  progress: number;
  spread: number;
  speed: number;
}

export interface FreehandPoint {
  x: number;
  y: number;
}

export interface VectorNode {
  x: number;
  y: number;
  inX?: number;
  inY?: number;
  outX?: number;
  outY?: number;
}

export interface FillStyle {
  enabled: boolean;
  mode: 'solid' | 'gradient';
  color: string;
  gradientColor2: string;
  gradientAngle: number;
}

export interface StrokeStyle {
  enabled: boolean;
  color: string;
  width: number;
  dashed: boolean;
}

export interface ShadowStyle {
  enabled: boolean;
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
}

export interface LayerTransform {
  x: number;
  y: number;
  z: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  scaleLocked: boolean;
  skewX: number;
  skewY: number;
  anchorX: number;
  anchorY: number;
  opacity: number;
}

export interface Layer {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  solo?: boolean;
  colorTag: string;
  startTime: number;
  endTime: number;
  speed: number;
  flipX: boolean;
  flipY: boolean;
  parentId: string | null;
  blendMode: BlendMode;
  maskMode: MaskMode;
  transform: LayerTransform;
  /** Keyframes keyed by property name */
  keyframes: Partial<Record<AnimatableProperty, Keyframe[]>>;
  effects: EffectInstance[];
  fill: FillStyle;
  stroke: StrokeStyle;
  shadow: ShadowStyle;

  // Shape-specific
  shapeKind?: ShapeKind;
  width: number;
  height: number;
  cornerRadius?: number;
  sides?: number;
  innerRadius?: number;
  drawProgress?: number;

  // Text-specific
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: '400' | '600' | '700' | '800';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  textAnim?: TextAnimationConfig;

  // Media-specific
  mediaSrc?: string;
  mediaName?: string;
  mediaDuration?: number;
  mediaOffset?: number;
  volume?: number;
  muted?: boolean;
  waveformPeaks?: number[];

  // Freehand / Vector
  points?: FreehandPoint[];
  vectorNodes?: VectorNode[];
  vectorClosed?: boolean;
  brushWidth?: number;
}

export interface Marker {
  id: string;
  time: number;
  label: string;
  color: string;
}

export type BackgroundPreset = 'black' | 'white' | 'green' | 'transparent' | 'custom';

export interface Project {
  id: string;
  name: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  backgroundMode: BackgroundPreset;
  backgroundColor: string;
  layers: Layer[];
  markers: Marker[];
  updatedAt: number;
}

export type ToolMode =
  | 'select'
  | 'pan'
  | 'shape'
  | 'text'
  | 'freehand'
  | 'vector';

export type InspectorTab = 'transform' | 'effects' | 'style' | 'speed';

export interface ActiveKeyframeRef {
  layerId: string;
  /** Property key or `fx:<effectId>:<paramKey>` */
  propKey: string;
  keyframeId: string;
}

export interface SavedEffectPreset {
  id: string;
  name: string;
  effects: EffectInstance[];
  createdAt: number;
}

export interface GerakDesktopAPI {
  isDesktop: boolean;
  platform: string;
  onMenuAction: (callback: (action: string) => void) => () => void;
  saveProjectFile: (defaultName: string, content: string) => Promise<{ saved: boolean; filePath?: string }>;
  openProjectFile: () => Promise<{ filePath: string; content: string } | null>;
}

declare global {
  interface Window {
    gerakDesktop?: GerakDesktopAPI;
  }
}
