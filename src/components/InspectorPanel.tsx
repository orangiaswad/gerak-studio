import React from 'react';
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Gauge,
  Link2,
  Lock,
  Move,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Unlink2,
  Unlock,
} from 'lucide-react';
import type {
  AnimatableProperty,
  AppLanguage,
  BlendMode,
  InspectorTab,
  Layer,
  MaskMode,
  Project,
  ShapeKind,
  TextAnimationConfig,
} from '../types/project';
import {
  findKeyframeAtTime,
  getEffectAnimatedParam,
  getLayerAnimatedValue,
  getPrevNextKeyframeTime,
} from '../engine/keyframeEngine';
import { getEffectDef } from '../data/effectsCatalog';
import {
  BLEND_MODES,
  FONT_OPTIONS,
  LAYER_COLORS,
  SHAPE_LIST,
  STRINGS,
  t,
} from '../i18n/translations';

interface InspectorPanelProps {
  project: Project;
  layer: Layer | null;
  lang: AppLanguage;
  tab: InspectorTab;
  currentTime: number;
  hasCopiedEffects: boolean;
  onChangeTab: (tab: InspectorTab) => void;
  onUpdateLayer: (layerId: string, updater: (l: Layer) => Layer, commitHistory?: boolean) => void;
  onPropChange: (layerId: string, prop: AnimatableProperty, value: number) => void;
  onToggleKeyframe: (layerId: string, prop: AnimatableProperty) => void;
  onToggleEffectKeyframe: (layerId: string, fxId: string, paramKey: string) => void;
  onUpdateEffectParam: (layerId: string, fxId: string, paramKey: string, value: number | string | boolean) => void;
  onOpenEffectsLibrary: () => void;
  onCopyEffects: () => void;
  onPasteEffects: () => void;
  onOpenGraphEditor: (propKey?: string) => void;
  onSeek: (time: number) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  project,
  layer,
  lang,
  tab,
  currentTime,
  hasCopiedEffects,
  onChangeTab,
  onUpdateLayer,
  onPropChange,
  onToggleKeyframe,
  onToggleEffectKeyframe,
  onUpdateEffectParam,
  onOpenEffectsLibrary,
  onCopyEffects,
  onPasteEffects,
  onOpenGraphEditor,
  onSeek,
}) => {
  const S = STRINGS[lang];

  if (!layer) {
    return (
      <aside className="inspector">
        <div className="inspector-header">
          <span style={{ fontWeight: 700, fontSize: 12.5 }}>{t(lang, 'Properti', 'Inspector')}</span>
        </div>
        <div className="inspector-empty">
          <Sparkles size={26} opacity={0.35} />
          <span>{S.noSelection}</span>
        </div>
      </aside>
    );
  }

  const renderKfControl = (prop: AnimatableProperty) => {
    const list = layer.keyframes[prop];
    const hasKf = !!list && list.length > 0;
    const atKf = !!findKeyframeAtTime(list, currentTime);
    const prevT = getPrevNextKeyframeTime(list, currentTime, 'prev');
    const nextT = getPrevNextKeyframeTime(list, currentTime, 'next');

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {hasKf && (
          <button
            className="kf-btn"
            disabled={prevT === null}
            onClick={() => prevT !== null && onSeek(prevT)}
            title={t(lang, 'Keyframe Sebelumnya', 'Previous Keyframe')}
          >
            <ChevronLeft size={12} />
          </button>
        )}
        <button
          className={`kf-btn ${hasKf ? 'has-kf' : ''} ${atKf ? 'at-kf' : ''}`}
          onClick={() => onToggleKeyframe(layer.id, prop)}
          title={
            atKf
              ? t(lang, 'Hapus Keyframe', 'Remove Keyframe')
              : t(lang, 'Tambah Keyframe', 'Add Keyframe')
          }
        >
          <span className="kf-diamond" />
        </button>
        {hasKf && (
          <button
            className="kf-btn"
            disabled={nextT === null}
            onClick={() => nextT !== null && onSeek(nextT)}
            title={t(lang, 'Keyframe Berikutnya', 'Next Keyframe')}
          >
            <ChevronRight size={12} />
          </button>
        )}
      </div>
    );
  };

  const numField = (
    prop: AnimatableProperty,
    label: string,
    opts?: { unit?: string; step?: number; min?: number; max?: number; slider?: boolean }
  ) => {
    const val = Math.round(getLayerAnimatedValue(layer, prop, currentTime) * 100) / 100;
    return (
      <div className="prop-row">
        <span className="prop-label" title={label}>
          {label}
        </span>
        <div className="prop-controls">
          {opts?.slider && (
            <input
              type="range"
              className="range-slider"
              min={opts.min ?? 0}
              max={opts.max ?? 100}
              step={opts.step ?? 1}
              value={val}
              onChange={(e) => onPropChange(layer.id, prop, Number(e.target.value))}
            />
          )}
          <div className="num-input-wrap" style={opts?.slider ? { maxWidth: 74, minWidth: 60 } : undefined}>
            <input
              type="number"
              className="num-input"
              step={opts?.step ?? 1}
              value={val}
              onChange={(e) => {
                const n = parseFloat(e.target.value);
                if (!Number.isNaN(n)) onPropChange(layer.id, prop, n);
              }}
            />
            {opts?.unit && <span className="num-unit">{opts.unit}</span>}
          </div>
          {renderKfControl(prop)}
        </div>
      </div>
    );
  };

  const possibleParents = project.layers.filter((l) => l.id !== layer.id);

  return (
    <aside className="inspector">
      {/* Header */}
      <div className="inspector-header">
        <div className="inspector-layer-title">
          <span className="layer-dot" style={{ background: layer.colorTag }} />
          <input
            className="inspector-name-input"
            value={layer.name}
            onChange={(e) => onUpdateLayer(layer.id, (l) => ({ ...l, name: e.target.value }), false)}
          />
        </div>
        <button
          className="icon-btn sm"
          onClick={() => onUpdateLayer(layer.id, (l) => ({ ...l, visible: !l.visible }))}
          title={t(lang, 'Tampilkan/Sembunyikan', 'Toggle Visibility')}
        >
          {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
        <button
          className="icon-btn sm"
          onClick={() => onUpdateLayer(layer.id, (l) => ({ ...l, locked: !l.locked }))}
          title={t(lang, 'Kunci/Buka Layer', 'Toggle Lock')}
        >
          {layer.locked ? <Lock size={13} /> : <Unlock size={13} />}
        </button>
      </div>

      {/* Tabs */}
      <div className="inspector-tabs">
        <button
          className={`inspector-tab ${tab === 'transform' ? 'active' : ''}`}
          onClick={() => onChangeTab('transform')}
        >
          <Move size={12} /> {t(lang, 'Gerak', 'Move')}
        </button>
        <button
          className={`inspector-tab ${tab === 'effects' ? 'active' : ''}`}
          onClick={() => onChangeTab('effects')}
          id="tab-effects"
        >
          <Sparkles size={12} /> {S.tabEffects}
        </button>
        <button
          className={`inspector-tab ${tab === 'style' ? 'active' : ''}`}
          onClick={() => onChangeTab('style')}
        >
          <Palette size={12} /> {S.tabStyle}
        </button>
        <button
          className={`inspector-tab ${tab === 'speed' ? 'active' : ''}`}
          onClick={() => onChangeTab('speed')}
        >
          <Gauge size={12} /> {t(lang, 'Waktu', 'Time')}
        </button>
      </div>

      <div className="inspector-body">
        {/* ==================== TRANSFORM TAB ==================== */}
        {tab === 'transform' && (
          <>
            <div className="prop-group">
              <div className="prop-group-header">
                <span>{S.position} & {S.rotation}</span>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--accent)', padding: '2px 6px' }}
                  onClick={() => onOpenGraphEditor()}
                  id="btn-open-graph-inspector"
                >
                  <Activity size={12} /> {S.graphEditor}
                </button>
              </div>
              {numField('x', `${S.position} X`, { unit: 'px' })}
              {numField('y', `${S.position} Y`, { unit: 'px' })}
              {numField('z', 'Kedalaman Z', { unit: 'px' })}
              {numField('rotation', S.rotation, { unit: '°', slider: true, min: -360, max: 360 })}
            </div>

            <div className="prop-group">
              <div className="prop-group-header">
                <span>{S.scale}</span>
                <button
                  className="icon-btn sm"
                  onClick={() =>
                    onUpdateLayer(layer.id, (l) => ({
                      ...l,
                      transform: { ...l.transform, scaleLocked: !l.transform.scaleLocked },
                    }))
                  }
                  title={t(lang, 'Kunci Proporsi Skala', 'Lock Aspect Ratio')}
                >
                  {layer.transform.scaleLocked ? (
                    <Link2 size={13} color="var(--accent)" />
                  ) : (
                    <Unlink2 size={13} />
                  )}
                </button>
              </div>
              <div className="prop-row">
                <span className="prop-label">Skala X / Y</span>
                <div className="prop-controls">
                  <div className="num-input-wrap">
                    <span className="num-prefix">X</span>
                    <input
                      type="number"
                      className="num-input"
                      value={Math.round(getLayerAnimatedValue(layer, 'scaleX', currentTime))}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v)) {
                          onPropChange(layer.id, 'scaleX', v);
                          if (layer.transform.scaleLocked) onPropChange(layer.id, 'scaleY', v);
                        }
                      }}
                    />
                    <span className="num-unit">%</span>
                  </div>
                  {renderKfControl('scaleX')}
                </div>
              </div>
              <div className="prop-row">
                <span className="prop-label" />
                <div className="prop-controls">
                  <div className="num-input-wrap">
                    <span className="num-prefix">Y</span>
                    <input
                      type="number"
                      className="num-input"
                      value={Math.round(getLayerAnimatedValue(layer, 'scaleY', currentTime))}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v)) {
                          onPropChange(layer.id, 'scaleY', v);
                          if (layer.transform.scaleLocked) onPropChange(layer.id, 'scaleX', v);
                        }
                      }}
                    />
                    <span className="num-unit">%</span>
                  </div>
                  {renderKfControl('scaleY')}
                </div>
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-header">{S.opacity} & {S.skew}</div>
              {numField('opacity', S.opacity, { unit: '%', slider: true, min: 0, max: 100 })}
              {numField('skewX', 'Miring X', { unit: '°', slider: true, min: -60, max: 60 })}
              {numField('skewY', 'Miring Y', { unit: '°', slider: true, min: -60, max: 60 })}
            </div>

            <div className="prop-group">
              <div className="prop-group-header">{S.anchor}</div>
              {numField('anchorX', 'Pivot X', { unit: 'px' })}
              {numField('anchorY', 'Pivot Y', { unit: 'px' })}
            </div>

            <div className="prop-group">
              <div className="prop-group-header">{S.parentLayer}</div>
              <select
                className="studio-select"
                value={layer.parentId || ''}
                onChange={(e) =>
                  onUpdateLayer(layer.id, (l) => ({
                    ...l,
                    parentId: e.target.value || null,
                  }))
                }
              >
                <option value="">— {S.none} —</option>
                {possibleParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {/* ==================== EFFECTS TAB ==================== */}
        {tab === 'effects' && (
          <>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={onOpenEffectsLibrary}
                id="btn-add-effect"
              >
                <Plus size={14} /> {S.addEffect}
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={layer.effects.length === 0}
                onClick={onCopyEffects}
                title={S.copyEffects}
              >
                <Copy size={13} />
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={!hasCopiedEffects}
                onClick={onPasteEffects}
                title={S.pasteEffects}
              >
                <ClipboardPaste size={13} />
              </button>
            </div>

            {layer.effects.length === 0 ? (
              <div className="inspector-empty" style={{ padding: '32px 14px' }}>
                <Sparkles size={24} opacity={0.3} />
                <span>{S.noEffects}</span>
                <span style={{ fontSize: 11, opacity: 0.7 }}>
                  {t(
                    lang,
                    'Coba tambahkan Ubin (Tiles), Cahaya Neon (Glow), Oscillate, atau Buram Gerak.',
                    'Try adding Tiles, Glow, Oscillate, or Motion Blur.'
                  )}
                </span>
              </div>
            ) : (
              layer.effects.map((fx, idx) => {
                const def = getEffectDef(fx.defId);
                if (!def) return null;
                return (
                  <div className={`effect-card ${fx.enabled ? '' : 'disabled'}`} key={fx.id}>
                    <div className="effect-card-head">
                      <div className="effect-card-title">
                        <span className="effect-name">
                          {lang === 'id' ? def.nameId : def.nameEn}
                        </span>
                        {def.amAlias && <span className="effect-alias">{def.amAlias}</span>}
                      </div>
                      <button
                        className="icon-btn sm"
                        disabled={idx === 0}
                        onClick={() =>
                          onUpdateLayer(layer.id, (l) => {
                            const arr = [...l.effects];
                            [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                            return { ...l, effects: arr };
                          })
                        }
                        title={t(lang, 'Naikkan', 'Move Up')}
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        className="icon-btn sm"
                        disabled={idx === layer.effects.length - 1}
                        onClick={() =>
                          onUpdateLayer(layer.id, (l) => {
                            const arr = [...l.effects];
                            [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                            return { ...l, effects: arr };
                          })
                        }
                        title={t(lang, 'Turunkan', 'Move Down')}
                      >
                        <ChevronDown size={13} />
                      </button>
                      <button
                        className="icon-btn sm"
                        onClick={() =>
                          onUpdateLayer(layer.id, (l) => ({
                            ...l,
                            effects: l.effects.map((e) =>
                              e.id === fx.id ? { ...e, enabled: !e.enabled } : e
                            ),
                          }))
                        }
                        title={t(lang, 'Aktif / Nonaktif', 'Toggle Effect')}
                      >
                        {fx.enabled ? <Eye size={13} color="var(--accent)" /> : <EyeOff size={13} />}
                      </button>
                      <button
                        className="icon-btn sm danger"
                        onClick={() =>
                          onUpdateLayer(layer.id, (l) => ({
                            ...l,
                            effects: l.effects.filter((e) => e.id !== fx.id),
                          }))
                        }
                        title={S.delete}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="effect-card-body">
                      {def.params.map((p) => {
                        const rawVal = getEffectAnimatedParam(fx, p.key, currentTime);
                        const label = lang === 'id' ? p.labelId : p.labelEn;

                        if (p.type === 'boolean') {
                          return (
                            <label
                              key={p.key}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                fontSize: 11.5,
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                              }}
                            >
                              <span>{label}</span>
                              <input
                                type="checkbox"
                                checked={Boolean(rawVal)}
                                onChange={(e) =>
                                  onUpdateEffectParam(layer.id, fx.id, p.key, e.target.checked)
                                }
                              />
                            </label>
                          );
                        }

                        if (p.type === 'color') {
                          return (
                            <div className="prop-row" key={p.key}>
                              <span className="prop-label">{label}</span>
                              <div className="prop-controls">
                                <input
                                  type="color"
                                  className="color-input"
                                  value={String(rawVal)}
                                  onChange={(e) =>
                                    onUpdateEffectParam(layer.id, fx.id, p.key, e.target.value)
                                  }
                                />
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                                  {String(rawVal).toUpperCase()}
                                </span>
                              </div>
                            </div>
                          );
                        }

                        if (p.type === 'select' && p.options) {
                          return (
                            <div className="prop-row" key={p.key}>
                              <span className="prop-label">{label}</span>
                              <select
                                className="studio-select"
                                value={String(rawVal)}
                                onChange={(e) =>
                                  onUpdateEffectParam(layer.id, fx.id, p.key, e.target.value)
                                }
                              >
                                {p.options.map((o) => (
                                  <option key={o.value} value={o.value}>
                                    {lang === 'id' ? o.labelId : o.labelEn}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        }

                        const numVal = Math.round(Number(rawVal) * 100) / 100;
                        const kfList = fx.keyframes[p.key];
                        const hasKf = !!kfList && kfList.length > 0;
                        const atKf = !!findKeyframeAtTime(kfList, currentTime);

                        return (
                          <div className="prop-row" key={p.key}>
                            <span className="prop-label" title={label}>
                              {label}
                            </span>
                            <div className="prop-controls">
                              <input
                                type="range"
                                className="range-slider"
                                min={p.min ?? 0}
                                max={p.max ?? 100}
                                step={p.step ?? 1}
                                value={numVal}
                                onChange={(e) =>
                                  onUpdateEffectParam(layer.id, fx.id, p.key, Number(e.target.value))
                                }
                              />
                              <div className="num-input-wrap" style={{ maxWidth: 68, minWidth: 56 }}>
                                <input
                                  type="number"
                                  className="num-input"
                                  step={p.step ?? 1}
                                  value={numVal}
                                  onChange={(e) => {
                                    const n = parseFloat(e.target.value);
                                    if (!Number.isNaN(n)) {
                                      onUpdateEffectParam(layer.id, fx.id, p.key, n);
                                    }
                                  }}
                                />
                                {p.unit && <span className="num-unit">{p.unit}</span>}
                              </div>
                              {p.keyframeable && (
                                <button
                                  className={`kf-btn ${hasKf ? 'has-kf' : ''} ${atKf ? 'at-kf' : ''}`}
                                  onClick={() => onToggleEffectKeyframe(layer.id, fx.id, p.key)}
                                  title={t(lang, 'Keyframe Efek', 'Effect Keyframe')}
                                >
                                  <span className="kf-diamond" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {/* ==================== STYLE TAB ==================== */}
        {tab === 'style' && (
          <>
            {/* Text-specific controls */}
            {layer.type === 'text' && (
              <div className="prop-group">
                <div className="prop-group-header">{S.text}</div>
                <textarea
                  className="studio-textarea"
                  value={layer.text || ''}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, (l) => ({ ...l, text: e.target.value }), false)
                  }
                />
                <div className="prop-row">
                  <span className="prop-label">Font</span>
                  <select
                    className="studio-select"
                    value={layer.fontFamily || 'Plus Jakarta Sans'}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, (l) => ({ ...l, fontFamily: e.target.value }))
                    }
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                {numField('fontSize', t(lang, 'Ukuran', 'Size'), { unit: 'px', slider: true, min: 10, max: 260 })}
                {numField('letterSpacing', t(lang, 'Spasi Huruf', 'Tracking'), { unit: 'px', slider: true, min: -10, max: 40 })}
                <div className="prop-row">
                  <span className="prop-label">{t(lang, 'Gaya & Rata', 'Style & Align')}</span>
                  <div className="prop-controls">
                    <select
                      className="studio-select"
                      value={layer.fontWeight || '700'}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, (l) => ({
                          ...l,
                          fontWeight: e.target.value as Layer['fontWeight'],
                        }))
                      }
                    >
                      <option value="400">Regular</option>
                      <option value="600">SemiBold</option>
                      <option value="700">Bold</option>
                      <option value="800">ExtraBold</option>
                    </select>
                    <select
                      className="studio-select"
                      value={layer.textAlign || 'center'}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, (l) => ({
                          ...l,
                          textAlign: e.target.value as Layer['textAlign'],
                        }))
                      }
                    >
                      <option value="left">{t(lang, 'Kiri', 'Left')}</option>
                      <option value="center">{t(lang, 'Tengah', 'Center')}</option>
                      <option value="right">{t(lang, 'Kanan', 'Right')}</option>
                    </select>
                  </div>
                </div>
                <div className="prop-row">
                  <span className="prop-label">{S.textAnimation}</span>
                  <select
                    className="studio-select"
                    value={layer.textAnim?.type || 'none'}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, (l) => ({
                        ...l,
                        textAnim: {
                          ...(l.textAnim || { progress: 100, spread: 0.35, speed: 1 }),
                          type: e.target.value as TextAnimationConfig['type'],
                        },
                      }))
                    }
                  >
                    <option value="none">{S.none}</option>
                    <option value="fade">{t(lang, 'Muncul Pudar (Fade)', 'Fade In')}</option>
                    <option value="slideUp">{t(lang, 'Geser Naik (Slide Up)', 'Slide Up')}</option>
                    <option value="scale">{t(lang, 'Skala Masuk (Pop)', 'Scale Pop')}</option>
                    <option value="wave">{t(lang, 'Gelombang (Wave)', 'Wave')}</option>
                    <option value="typewriter">{t(lang, 'Mesin Tik (Typewriter)', 'Typewriter')}</option>
                  </select>
                </div>
              </div>
            )}

            {/* Shape-specific controls */}
            {layer.type === 'shape' && (
              <div className="prop-group">
                <div className="prop-group-header">{S.shape}</div>
                <div className="prop-row">
                  <span className="prop-label">{t(lang, 'Jenis', 'Kind')}</span>
                  <select
                    className="studio-select"
                    value={layer.shapeKind || 'rect'}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, (l) => ({
                        ...l,
                        shapeKind: e.target.value as ShapeKind,
                      }))
                    }
                  >
                    {SHAPE_LIST.map((s) => (
                      <option key={s.kind} value={s.kind}>
                        {lang === 'id' ? s.labelId : s.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                {numField('width', t(lang, 'Lebar', 'Width'), { unit: 'px' })}
                {numField('height', t(lang, 'Tinggi', 'Height'), { unit: 'px' })}
                {layer.shapeKind === 'roundedRect' &&
                  numField('cornerRadius', t(lang, 'Sudut', 'Radius'), { unit: 'px', slider: true, min: 0, max: 160 })}
                {(layer.shapeKind === 'polygon' || layer.shapeKind === 'star') && (
                  <div className="prop-row">
                    <span className="prop-label">{t(lang, 'Sisi / Poin', 'Sides')}</span>
                    <input
                      type="range"
                      className="range-slider"
                      min={3}
                      max={16}
                      value={layer.sides ?? 6}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, (l) => ({ ...l, sides: Number(e.target.value) }), false)
                      }
                    />
                    <span style={{ fontFamily: 'var(--font-mono)', width: 22 }}>{layer.sides ?? 6}</span>
                  </div>
                )}
                {numField('drawProgress', t(lang, 'Progres Garis', 'Draw Prog.'), { unit: '%', slider: true, min: 0, max: 100 })}
              </div>
            )}

            {/* Fill */}
            <div className="prop-group">
              <div className="prop-group-header">
                <span>{S.fill}</span>
                <input
                  type="checkbox"
                  checked={layer.fill.enabled}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, (l) => ({
                      ...l,
                      fill: { ...l.fill, enabled: e.target.checked },
                    }))
                  }
                />
              </div>
              {layer.fill.enabled && (
                <>
                  <div className="prop-row">
                    <span className="prop-label">{t(lang, 'Tipe', 'Mode')}</span>
                    <select
                      className="studio-select"
                      value={layer.fill.mode}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, (l) => ({
                          ...l,
                          fill: { ...l.fill, mode: e.target.value as 'solid' | 'gradient' },
                        }))
                      }
                    >
                      <option value="solid">{t(lang, 'Warna Solid', 'Solid Color')}</option>
                      <option value="gradient">{t(lang, 'Gradasi (Gradient)', 'Gradient')}</option>
                    </select>
                  </div>
                  <div className="prop-row">
                    <span className="prop-label">{t(lang, 'Warna', 'Color')}</span>
                    <div className="prop-controls">
                      <input
                        type="color"
                        className="color-input"
                        value={layer.fill.color}
                        onChange={(e) =>
                          onUpdateLayer(
                            layer.id,
                            (l) => ({ ...l, fill: { ...l.fill, color: e.target.value } }),
                            false
                          )
                        }
                      />
                      {layer.fill.mode === 'gradient' && (
                        <>
                          <input
                            type="color"
                            className="color-input"
                            value={layer.fill.gradientColor2}
                            onChange={(e) =>
                              onUpdateLayer(
                                layer.id,
                                (l) => ({ ...l, fill: { ...l.fill, gradientColor2: e.target.value } }),
                                false
                              )
                            }
                          />
                          <div className="num-input-wrap">
                            <input
                              type="number"
                              className="num-input"
                              value={layer.fill.gradientAngle}
                              onChange={(e) =>
                                onUpdateLayer(
                                  layer.id,
                                  (l) => ({
                                    ...l,
                                    fill: { ...l.fill, gradientAngle: Number(e.target.value) || 0 },
                                  }),
                                  false
                                )
                              }
                            />
                            <span className="num-unit">°</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Stroke */}
            <div className="prop-group">
              <div className="prop-group-header">
                <span>{S.stroke}</span>
                <input
                  type="checkbox"
                  checked={layer.stroke.enabled}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, (l) => ({
                      ...l,
                      stroke: { ...l.stroke, enabled: e.target.checked },
                    }))
                  }
                />
              </div>
              {layer.stroke.enabled && (
                <>
                  <div className="prop-row">
                    <span className="prop-label">{t(lang, 'Warna', 'Color')}</span>
                    <div className="prop-controls">
                      <input
                        type="color"
                        className="color-input"
                        value={layer.stroke.color}
                        onChange={(e) =>
                          onUpdateLayer(
                            layer.id,
                            (l) => ({ ...l, stroke: { ...l.stroke, color: e.target.value } }),
                            false
                          )
                        }
                      />
                      <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
                        <input
                          type="checkbox"
                          checked={layer.stroke.dashed}
                          onChange={(e) =>
                            onUpdateLayer(layer.id, (l) => ({
                              ...l,
                              stroke: { ...l.stroke, dashed: e.target.checked },
                            }))
                          }
                        />
                        {t(lang, 'Putus-putus', 'Dashed')}
                      </label>
                    </div>
                  </div>
                  {numField('strokeWidth', t(lang, 'Ketebalan', 'Width'), { unit: 'px', slider: true, min: 1, max: 40 })}
                </>
              )}
            </div>

            {/* Shadow */}
            <div className="prop-group">
              <div className="prop-group-header">
                <span>{S.shadow}</span>
                <input
                  type="checkbox"
                  checked={layer.shadow.enabled}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, (l) => ({
                      ...l,
                      shadow: { ...l.shadow, enabled: e.target.checked },
                    }))
                  }
                />
              </div>
              {layer.shadow.enabled && (
                <div className="prop-row">
                  <span className="prop-label">Blur / Color</span>
                  <div className="prop-controls">
                    <input
                      type="color"
                      className="color-input"
                      value={layer.shadow.color}
                      onChange={(e) =>
                        onUpdateLayer(
                          layer.id,
                          (l) => ({ ...l, shadow: { ...l.shadow, color: e.target.value } }),
                          false
                        )
                      }
                    />
                    <input
                      type="range"
                      className="range-slider"
                      min={0}
                      max={60}
                      value={layer.shadow.blur}
                      onChange={(e) =>
                        onUpdateLayer(
                          layer.id,
                          (l) => ({ ...l, shadow: { ...l.shadow, blur: Number(e.target.value) } }),
                          false
                        )
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Blend & Mask */}
            <div className="prop-group">
              <div className="prop-group-header">{S.blendMode} & {S.maskMode}</div>
              <div className="prop-row">
                <span className="prop-label">{t(lang, 'Blend', 'Blend')}</span>
                <select
                  className="studio-select"
                  value={layer.blendMode}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, (l) => ({ ...l, blendMode: e.target.value as BlendMode }))
                  }
                >
                  {BLEND_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {lang === 'id' ? m.labelId : m.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="prop-row">
                <span className="prop-label">{t(lang, 'Masker', 'Mask')}</span>
                <select
                  className="studio-select"
                  value={layer.maskMode}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, (l) => ({ ...l, maskMode: e.target.value as MaskMode }))
                  }
                >
                  <option value="none">{S.maskNone}</option>
                  <option value="clip">{S.maskClip}</option>
                  <option value="exclude">{S.maskExclude}</option>
                </select>
              </div>
              <div className="prop-row">
                <span className="prop-label">{t(lang, 'Label', 'Tag')}</span>
                <div className="color-tags-row">
                  {LAYER_COLORS.map((c) => (
                    <button
                      key={c}
                      className={`color-tag-swatch ${layer.colorTag === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => onUpdateLayer(layer.id, (l) => ({ ...l, colorTag: c }))}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ==================== SPEED / TIMING TAB ==================== */}
        {tab === 'speed' && (
          <>
            <div className="prop-group">
              <div className="prop-group-header">{S.speedTitle}</div>
              <div className="prop-row">
                <span className="prop-label">{t(lang, 'Mulai', 'Start')}</span>
                <div className="num-input-wrap">
                  <input
                    type="number"
                    className="num-input"
                    step={0.1}
                    value={Math.round(layer.startTime * 100) / 100}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(layer.endTime - 0.1, Number(e.target.value)));
                      if (!Number.isNaN(v)) onUpdateLayer(layer.id, (l) => ({ ...l, startTime: v }));
                    }}
                  />
                  <span className="num-unit">dtk</span>
                </div>
              </div>
              <div className="prop-row">
                <span className="prop-label">{t(lang, 'Selesai', 'End')}</span>
                <div className="num-input-wrap">
                  <input
                    type="number"
                    className="num-input"
                    step={0.1}
                    value={Math.round(layer.endTime * 100) / 100}
                    onChange={(e) => {
                      const v = Math.max(layer.startTime + 0.1, Number(e.target.value));
                      if (!Number.isNaN(v)) onUpdateLayer(layer.id, (l) => ({ ...l, endTime: v }));
                    }}
                  />
                  <span className="num-unit">dtk</span>
                </div>
              </div>
              <div className="prop-row">
                <span className="prop-label">{t(lang, 'Kecepatan', 'Speed')}</span>
                <div className="prop-controls">
                  <input
                    type="range"
                    className="range-slider"
                    min={0.25}
                    max={4}
                    step={0.05}
                    value={layer.speed || 1}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, (l) => ({ ...l, speed: Number(e.target.value) }), false)
                    }
                  />
                  <span style={{ fontFamily: 'var(--font-mono)', width: 38, textAlign: 'right' }}>
                    {(layer.speed || 1).toFixed(2)}×
                  </span>
                </div>
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-header">{t(lang, 'Balik Layer (Flip)', 'Flip Layer')}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`btn btn-sm ${layer.flipX ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => onUpdateLayer(layer.id, (l) => ({ ...l, flipX: !l.flipX }))}
                >
                  <FlipHorizontal2 size={14} /> {t(lang, 'Horizontal', 'Flip H')}
                </button>
                <button
                  className={`btn btn-sm ${layer.flipY ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => onUpdateLayer(layer.id, (l) => ({ ...l, flipY: !l.flipY }))}
                >
                  <FlipVertical2 size={14} /> {t(lang, 'Vertikal', 'Flip V')}
                </button>
              </div>
            </div>

            {(layer.type === 'audio' || layer.type === 'video') && (
              <div className="prop-group">
                <div className="prop-group-header">{t(lang, 'Volume Audio', 'Audio Volume')}</div>
                <div className="prop-row">
                  <span className="prop-label">{t(lang, 'Volume', 'Volume')}</span>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={100}
                    value={layer.volume ?? 100}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, (l) => ({ ...l, volume: Number(e.target.value) }), false)
                    }
                  />
                  <span style={{ fontFamily: 'var(--font-mono)', width: 34 }}>{layer.volume ?? 100}%</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
