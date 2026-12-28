import React, { useRef } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Camera,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  Flag,
  Image as ImageIcon,
  Lock,
  Minus,
  Music,
  PenTool,
  Plus,
  Scissors,
  Shapes,
  Sliders,
  Trash2,
  Type,
  Unlock,
  Video,
  Brush,
} from 'lucide-react';
import type { ActiveKeyframeRef, AppLanguage, Layer, LayerType, Project } from '../types/project';
import { getAllLayerKeyframeTimes } from '../engine/keyframeEngine';
import { STRINGS, t } from '../i18n/translations';

interface TimelinePanelProps {
  project: Project;
  lang: AppLanguage;
  currentTime: number;
  selectedLayerId: string | null;
  activeKeyframe: ActiveKeyframeRef | null;
  pxPerSecond: number;
  onChangeZoom: (px: number) => void;
  onSeek: (time: number) => void;
  onSelectLayer: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onToggleSolo: (id: string) => void;
  onMoveLayerOrder: (id: string, dir: 'up' | 'down') => void;
  onSplit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddMarker: () => void;
  onRemoveMarker: (id: string) => void;
  onOpenGraphEditor: () => void;
  onUpdateClipTiming: (layerId: string, start: number, end: number, commit: boolean) => void;
  onSelectKeyframe: (ref: ActiveKeyframeRef) => void;
  onMoveKeyframe: (layerId: string, propKey: string, kfId: string, newTime: number) => void;
  onChangeDuration: (dur: number) => void;
}

const LAYER_TYPE_ICONS: Record<LayerType, React.ReactNode> = {
  shape: <Shapes size={12} />,
  text: <Type size={12} />,
  image: <ImageIcon size={12} />,
  video: <Video size={12} />,
  audio: <Music size={12} />,
  freehand: <Brush size={12} />,
  vector: <PenTool size={12} />,
  null: <Crosshair size={12} />,
  camera: <Camera size={12} />,
  adjustment: <Sliders size={12} />,
  group: <Shapes size={12} />,
};

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  project,
  lang,
  currentTime,
  selectedLayerId,
  activeKeyframe,
  pxPerSecond,
  onChangeZoom,
  onSeek,
  onSelectLayer,
  onToggleVisible,
  onToggleLock,
  onToggleSolo,
  onMoveLayerOrder,
  onSplit,
  onDuplicate,
  onDelete,
  onAddMarker,
  onRemoveMarker,
  onOpenGraphEditor,
  onUpdateClipTiming,
  onSelectKeyframe,
  onMoveKeyframe,
  onChangeDuration,
}) => {
  const S = STRINGS[lang];
  const rulerRef = useRef<HTMLDivElement>(null);
  const totalWidth = Math.max(820, project.duration * pxPerSecond + 120);

  const timeFromClientX = (clientX: number): number => {
    const el = rulerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    return Math.max(0, Math.min(project.duration, x / pxPerSecond));
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onSeek(timeFromClientX(e.clientX));
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    onSeek(timeFromClientX(e.clientX));
  };

  const startClipDrag = (
    e: React.PointerEvent,
    layer: Layer,
    mode: 'move' | 'left' | 'right'
  ) => {
    e.stopPropagation();
    onSelectLayer(layer.id);
    const startX = e.clientX;
    const origStart = layer.startTime;
    const origEnd = layer.endTime;
    const span = origEnd - origStart;

    const onMove = (ev: PointerEvent) => {
      const dt = (ev.clientX - startX) / pxPerSecond;
      if (mode === 'move') {
        const ns = Math.max(0, Math.min(project.duration - span, origStart + dt));
        onUpdateClipTiming(layer.id, Math.round(ns * 100) / 100, Math.round((ns + span) * 100) / 100, false);
      } else if (mode === 'left') {
        const ns = Math.max(0, Math.min(origEnd - 0.15, origStart + dt));
        onUpdateClipTiming(layer.id, Math.round(ns * 100) / 100, origEnd, false);
      } else {
        const ne = Math.max(origStart + 0.15, Math.min(project.duration, origEnd + dt));
        onUpdateClipTiming(layer.id, origStart, Math.round(ne * 100) / 100, false);
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      onUpdateClipTiming(layer.id, layer.startTime, layer.endTime, true);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startKfDrag = (
    e: React.PointerEvent,
    layerId: string,
    propKey: string,
    kfId: string,
    origTime: number
  ) => {
    e.stopPropagation();
    onSelectLayer(layerId);
    onSelectKeyframe({ layerId, propKey, keyframeId: kfId });
    onSeek(origTime);
    const startX = e.clientX;

    const onMove = (ev: PointerEvent) => {
      const dt = (ev.clientX - startX) / pxPerSecond;
      const nt = Math.max(0, Math.min(project.duration, origTime + dt));
      onMoveKeyframe(layerId, propKey, kfId, Math.round(nt * 100) / 100);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Ruler ticks
  const majorStep = pxPerSecond >= 160 ? 0.5 : pxPerSecond >= 80 ? 1 : 2;
  const ticks: { t: number; major: boolean }[] = [];
  const minorStep = majorStep / 5;
  for (let i = 0; i <= Math.ceil(project.duration / minorStep) + 1; i++) {
    const val = Math.round(i * minorStep * 100) / 100;
    if (val > project.duration + 0.01) break;
    ticks.push({ t: val, major: i % 5 === 0 });
  }

  return (
    <section className="timeline-panel">
      {/* Toolbar */}
      <div className="timeline-toolbar">
        <div className="tl-tool-group">
          <button
            className="btn btn-secondary btn-sm"
            disabled={!selectedLayerId}
            onClick={onSplit}
            title={t(lang, 'Potong Layer di Playhead (S)', 'Split Layer at Playhead (S)')}
          >
            <Scissors size={13} /> {S.split}
          </button>
          <button
            className="btn btn-secondary btn-sm"
            disabled={!selectedLayerId}
            onClick={onDuplicate}
            title={t(lang, 'Duplikat Layer (Ctrl+D)', 'Duplicate Layer (Ctrl+D)')}
          >
            <Copy size={13} /> {S.duplicate}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            disabled={!selectedLayerId}
            onClick={() => selectedLayerId && onMoveLayerOrder(selectedLayerId, 'up')}
            title={t(lang, 'Naikkan Urutan Layer', 'Move Layer Up')}
          >
            <ArrowUp size={13} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            disabled={!selectedLayerId}
            onClick={() => selectedLayerId && onMoveLayerOrder(selectedLayerId, 'down')}
            title={t(lang, 'Turunkan Urutan Layer', 'Move Layer Down')}
          >
            <ArrowDown size={13} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            disabled={!selectedLayerId}
            onClick={onDelete}
            title={t(lang, 'Hapus Layer (Del)', 'Delete Layer (Del)')}
          >
            <Trash2 size={13} color="var(--danger)" />
          </button>
          <div style={{ width: 1, height: 18, background: 'var(--border-subtle)', margin: '0 4px' }} />
          <button
            className="btn btn-secondary btn-sm"
            onClick={onAddMarker}
            title={t(lang, 'Tambah Penanda Beat (M)', 'Add Beat Marker (M)')}
          >
            <Flag size={12} color="var(--marker)" /> {S.marker}
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={onOpenGraphEditor}
            id="btn-open-graph-tl"
            title={t(lang, 'Buka Editor Kurva Bézier', 'Open Bézier Graph Editor')}
          >
            <Activity size={13} color="var(--accent)" /> {S.graphEditor}
          </button>
        </div>

        <div className="tl-tool-group">
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {t(lang, 'Durasi:', 'Duration:')}
          </span>
          <div className="num-input-wrap" style={{ width: 64, height: 24 }}>
            <input
              type="number"
              className="num-input"
              min={1}
              max={120}
              step={1}
              value={project.duration}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= 120) onChangeDuration(v);
              }}
            />
            <span className="num-unit">d</span>
          </div>
          <button className="icon-btn sm" onClick={() => onChangeZoom(Math.max(40, pxPerSecond - 25))}>
            <Minus size={13} />
          </button>
          <input
            type="range"
            className="range-slider"
            style={{ width: 82 }}
            min={40}
            max={260}
            value={pxPerSecond}
            onChange={(e) => onChangeZoom(Number(e.target.value))}
          />
          <button className="icon-btn sm" onClick={() => onChangeZoom(Math.min(260, pxPerSecond + 25))}>
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="timeline-main">
        {/* Left Layer Headers */}
        <div className="tl-headers">
          <div className="tl-ruler-corner">
            <span>{S.layers} ({project.layers.length})</span>
          </div>
          <div className="tl-headers-scroll">
            {project.layers.map((layer) => {
              const isSel = layer.id === selectedLayerId;
              const kfCount = getAllLayerKeyframeTimes(layer).length;
              return (
                <div
                  key={layer.id}
                  className={`tl-layer-header ${isSel ? 'selected' : ''} ${!layer.visible ? 'hidden-layer' : ''}`}
                  onClick={() => onSelectLayer(layer.id)}
                >
                  <span
                    style={{
                      width: 4,
                      height: 24,
                      borderRadius: 2,
                      background: layer.colorTag,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ color: 'var(--text-secondary)', flexShrink: 0 }}>
                    {LAYER_TYPE_ICONS[layer.type]}
                  </span>
                  <div className="tl-layer-label">
                    <span className="tl-layer-name">{layer.name}</span>
                    <span className="tl-layer-sub">
                      {layer.parentId && <span>↳</span>}
                      {kfCount > 0 && <span style={{ color: 'var(--keyframe)' }}>◆ {kfCount}</span>}
                      {layer.effects.length > 0 && (
                        <span style={{ color: 'var(--accent)' }}>fx {layer.effects.length}</span>
                      )}
                    </span>
                  </div>
                  <button
                    className={`icon-btn sm ${layer.solo ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSolo(layer.id);
                    }}
                    title="Solo"
                    style={{ fontSize: 10, fontWeight: 800, width: 20, height: 20 }}
                  >
                    S
                  </button>
                  <button
                    className="icon-btn sm"
                    style={{ width: 20, height: 20 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleVisible(layer.id);
                    }}
                    title={t(lang, 'Tampil/Sembunyi', 'Visibility')}
                  >
                    {layer.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    className="icon-btn sm"
                    style={{ width: 20, height: 20 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLock(layer.id);
                    }}
                    title={t(lang, 'Kunci', 'Lock')}
                  >
                    {layer.locked ? <Lock size={11} color="var(--warning)" /> : <Unlock size={11} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Scrollable Tracks Area */}
        <div className="tl-tracks-scroll">
          <div className="tl-tracks-inner" style={{ width: totalWidth }}>
            {/* Time Ruler */}
            <div
              className="tl-ruler"
              ref={rulerRef}
              onPointerDown={handleRulerPointerDown}
              onPointerMove={handleRulerPointerMove}
            >
              {ticks.map((tk) => (
                <div
                  key={tk.t}
                  className={`tl-tick ${tk.major ? 'major' : 'minor'}`}
                  style={{ left: tk.t * pxPerSecond }}
                >
                  {tk.major && <span className="tl-tick-label">{tk.t.toFixed(tk.t % 1 === 0 ? 0 : 1)}s</span>}
                </div>
              ))}

              {/* Beat Markers */}
              {project.markers.map((mk) => (
                <div
                  key={mk.id}
                  className="tl-marker-flag"
                  style={{ left: mk.time * pxPerSecond, background: mk.color }}
                  title={`${mk.label} (${mk.time.toFixed(2)}s) — ${t(lang, 'Klik ganda untuk hapus', 'Double-click to remove')}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(mk.time);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onRemoveMarker(mk.id);
                  }}
                />
              ))}
            </div>

            {/* Marker Vertical Guidelines */}
            {project.markers.map((mk) => (
              <div key={`line_${mk.id}`} className="tl-marker-line" style={{ left: mk.time * pxPerSecond }} />
            ))}

            {/* Track Rows */}
            {project.layers.map((layer) => {
              const isSel = layer.id === selectedLayerId;
              const left = layer.startTime * pxPerSecond;
              const width = Math.max(20, (layer.endTime - layer.startTime) * pxPerSecond);
              const kfs = getAllLayerKeyframeTimes(layer);

              return (
                <div
                  key={layer.id}
                  className={`tl-track-row ${isSel ? 'selected' : ''}`}
                  onClick={() => onSelectLayer(layer.id)}
                >
                  <div
                    className={`tl-clip ${isSel ? 'selected' : ''}`}
                    style={{
                      left,
                      width,
                      background: `linear-gradient(180deg, ${layer.colorTag}99 0%, ${layer.colorTag}55 100%)`,
                    }}
                    onPointerDown={(e) => startClipDrag(e, layer, 'move')}
                  >
                    {layer.type === 'audio' && layer.waveformPeaks && (
                      <div className="tl-clip-waveform">
                        {layer.waveformPeaks.map((pk, idx) => (
                          <div
                            key={idx}
                            className="tl-wave-bar"
                            style={{ height: `${Math.round(pk * 85)}%` }}
                          />
                        ))}
                      </div>
                    )}
                    <div
                      className="tl-trim-handle left"
                      onPointerDown={(e) => startClipDrag(e, layer, 'left')}
                    />
                    <span className="tl-clip-title">{layer.name}</span>
                    <div
                      className="tl-trim-handle right"
                      onPointerDown={(e) => startClipDrag(e, layer, 'right')}
                    />
                  </div>

                  {/* Keyframe diamonds */}
                  {kfs.map(({ propKey, keyframe }) => {
                    const isAct =
                      activeKeyframe?.layerId === layer.id &&
                      activeKeyframe?.keyframeId === keyframe.id;
                    return (
                      <div
                        key={keyframe.id}
                        className={`tl-kf-diamond ${isAct ? 'active' : ''}`}
                        style={{ left: keyframe.time * pxPerSecond }}
                        title={`${propKey} • ${keyframe.time.toFixed(2)}s`}
                        onPointerDown={(e) =>
                          startKfDrag(e, layer.id, propKey, keyframe.id, keyframe.time)
                        }
                      />
                    );
                  })}
                </div>
              );
            })}

            {/* Playhead */}
            <div className="tl-playhead" style={{ left: currentTime * pxPerSecond }}>
              <div className="tl-playhead-head" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
