import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  Maximize2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
  Check,
  X,
} from 'lucide-react';
import type { AppLanguage, FreehandPoint, Layer, Project, ToolMode } from '../types/project';
import {
  getArtboardTransform,
  hitTestCanvas,
  renderViewportCanvas,
} from '../engine/renderer';
import { getLayerAnimatedValue } from '../engine/keyframeEngine';
import { formatTimecode } from '../utils/time';
import { t } from '../i18n/translations';

interface CanvasViewportProps {
  project: Project;
  lang: AppLanguage;
  currentTime: number;
  isPlaying: boolean;
  loopPlayback: boolean;
  selectedLayerId: string | null;
  activeTool: ToolMode;
  viewZoom: number;
  viewPanX: number;
  viewPanY: number;
  showGuides: boolean;
  brushColor: string;
  brushWidth: number;
  onChangeBrushColor: (c: string) => void;
  onChangeBrushWidth: (w: number) => void;
  onSelectLayer: (id: string | null) => void;
  onChangeView: (zoom: number, panX: number, panY: number) => void;
  onResetView: () => void;
  onToggleGuides: () => void;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onSeek: (time: number) => void;
  onStepFrame: (delta: number) => void;
  onTransformChange: (layerId: string, patch: Partial<Record<'x' | 'y' | 'rotation' | 'scaleX' | 'scaleY' | 'anchorX' | 'anchorY', number>>, commitHistory: boolean) => void;
  onFinishFreehand: (points: FreehandPoint[]) => void;
  onFinishVector: (points: FreehandPoint[], closed: boolean) => void;
}

type DragState =
  | {
      mode: 'pan';
      startX: number;
      startY: number;
      origPanX: number;
      origPanY: number;
    }
  | {
      mode: 'move';
      layerId: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      zoom: number;
    }
  | {
      mode: 'rotate';
      layerId: string;
      centerX: number;
      centerY: number;
      startAngle: number;
      origRot: number;
    }
  | {
      mode: 'scale';
      layerId: string;
      centerX: number;
      centerY: number;
      startDist: number;
      origSX: number;
      origSY: number;
    }
  | {
      mode: 'anchor';
      layerId: string;
      startX: number;
      startY: number;
      origAX: number;
      origAY: number;
      zoom: number;
    }
  | {
      mode: 'freehand';
    };

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  project,
  lang,
  currentTime,
  isPlaying,
  loopPlayback,
  selectedLayerId,
  activeTool,
  viewZoom,
  viewPanX,
  viewPanY,
  showGuides,
  brushColor,
  brushWidth,
  onChangeBrushColor,
  onChangeBrushWidth,
  onSelectLayer,
  onChangeView,
  onResetView,
  onToggleGuides,
  onTogglePlay,
  onToggleLoop,
  onSeek,
  onStepFrame,
  onTransformChange,
  onFinishFreehand,
  onFinishVector,
}) => {
  const displayRef = useRef<HTMLCanvasElement>(null);
  const compRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [freehandDraft, setFreehandDraft] = useState<FreehandPoint[]>([]);
  const [vectorDraft, setVectorDraft] = useState<FreehandPoint[]>([]);
  const [snapLines, setSnapLines] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [tick, setTick] = useState(0);

  if (!compRef.current && typeof document !== 'undefined') {
    compRef.current = document.createElement('canvas');
  }

  // Re-render canvas whenever state changes or container resizes
  useEffect(() => {
    const canvas = displayRef.current;
    const comp = compRef.current;
    if (!canvas || !comp) return;
    renderViewportCanvas(canvas, comp, project, currentTime, {
      selectedLayerId,
      showOverlays: !isPlaying,
      showGuides,
      viewZoom,
      viewPanX,
      viewPanY,
      freehandDraft,
      vectorDraft,
      snapLines,
    });
  }, [
    project,
    currentTime,
    isPlaying,
    selectedLayerId,
    showGuides,
    viewZoom,
    viewPanX,
    viewPanY,
    freehandDraft,
    vectorDraft,
    snapLines,
    tick,
  ]);

  useEffect(() => {
    const canvas = displayRef.current;
    if (!canvas) return;
    const obs = new ResizeObserver(() => setTick((n) => n + 1));
    obs.observe(canvas);
    return () => obs.disconnect();
  }, []);

  const toProjectCoords = (clientX: number, clientY: number): FreehandPoint => {
    const canvas = displayRef.current!;
    const rect = canvas.getBoundingClientRect();
    const { ox, oy, zoom } = getArtboardTransform(canvas, project, viewZoom, viewPanX, viewPanY);
    return {
      x: (clientX - rect.left - ox) / zoom - project.width / 2,
      y: (clientY - rect.top - oy) / zoom - project.height / 2,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    if (activeTool === 'pan' || e.button === 1) {
      dragRef.current = {
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: viewPanX,
        origPanY: viewPanY,
      };
      return;
    }

    if (activeTool === 'freehand') {
      const p = toProjectCoords(e.clientX, e.clientY);
      setFreehandDraft([p]);
      dragRef.current = { mode: 'freehand' };
      return;
    }

    if (activeTool === 'vector') {
      const p = toProjectCoords(e.clientX, e.clientY);
      setVectorDraft((prev) => [...prev, p]);
      return;
    }

    const hit = hitTestCanvas(
      canvas,
      project,
      currentTime,
      e.clientX,
      e.clientY,
      selectedLayerId,
      viewZoom,
      viewPanX,
      viewPanY
    );

    if (!hit) {
      onSelectLayer(null);
      return;
    }

    const layer: Layer | undefined = project.layers.find((l) => l.id === hit.layerId);
    if (!layer) return;

    onSelectLayer(layer.id);
    const { ox, oy, zoom } = getArtboardTransform(canvas, project, viewZoom, viewPanX, viewPanY);
    const rect = canvas.getBoundingClientRect();

    if (hit.type === 'body') {
      dragRef.current = {
        mode: 'move',
        layerId: layer.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: getLayerAnimatedValue(layer, 'x', currentTime),
        origY: getLayerAnimatedValue(layer, 'y', currentTime),
        zoom,
      };
    } else if (hit.type === 'rotate') {
      const lx = getLayerAnimatedValue(layer, 'x', currentTime);
      const ly = getLayerAnimatedValue(layer, 'y', currentTime);
      const cx = rect.left + ox + (project.width / 2 + lx) * zoom;
      const cy = rect.top + oy + (project.height / 2 + ly) * zoom;
      dragRef.current = {
        mode: 'rotate',
        layerId: layer.id,
        centerX: cx,
        centerY: cy,
        startAngle: Math.atan2(e.clientY - cy, e.clientX - cx),
        origRot: getLayerAnimatedValue(layer, 'rotation', currentTime),
      };
    } else if (hit.type.startsWith('scale-')) {
      const lx = getLayerAnimatedValue(layer, 'x', currentTime);
      const ly = getLayerAnimatedValue(layer, 'y', currentTime);
      const cx = rect.left + ox + (project.width / 2 + lx) * zoom;
      const cy = rect.top + oy + (project.height / 2 + ly) * zoom;
      dragRef.current = {
        mode: 'scale',
        layerId: layer.id,
        centerX: cx,
        centerY: cy,
        startDist: Math.max(10, Math.hypot(e.clientX - cx, e.clientY - cy)),
        origSX: getLayerAnimatedValue(layer, 'scaleX', currentTime),
        origSY: getLayerAnimatedValue(layer, 'scaleY', currentTime),
      };
    } else if (hit.type === 'anchor') {
      dragRef.current = {
        mode: 'anchor',
        layerId: layer.id,
        startX: e.clientX,
        startY: e.clientY,
        origAX: getLayerAnimatedValue(layer, 'anchorX', currentTime),
        origAY: getLayerAnimatedValue(layer, 'anchorY', currentTime),
        zoom,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    if (drag.mode === 'pan') {
      onChangeView(
        viewZoom,
        drag.origPanX + (e.clientX - drag.startX),
        drag.origPanY + (e.clientY - drag.startY)
      );
    } else if (drag.mode === 'freehand') {
      const p = toProjectCoords(e.clientX, e.clientY);
      setFreehandDraft((prev) => [...prev, p]);
    } else if (drag.mode === 'move') {
      let nx = drag.origX + (e.clientX - drag.startX) / drag.zoom;
      let ny = drag.origY + (e.clientY - drag.startY) / drag.zoom;
      let sx = false;
      let sy = false;
      if (Math.abs(nx) < 8) {
        nx = 0;
        sx = true;
      }
      if (Math.abs(ny) < 8) {
        ny = 0;
        sy = true;
      }
      setSnapLines({ x: sx, y: sy });
      onTransformChange(drag.layerId, { x: Math.round(nx), y: Math.round(ny) }, false);
    } else if (drag.mode === 'rotate') {
      const ang = Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX);
      let deg = drag.origRot + ((ang - drag.startAngle) * 180) / Math.PI;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      onTransformChange(drag.layerId, { rotation: Math.round(deg * 10) / 10 }, false);
    } else if (drag.mode === 'scale') {
      const dist = Math.max(8, Math.hypot(e.clientX - drag.centerX, e.clientY - drag.centerY));
      const ratio = dist / drag.startDist;
      const sx = Math.max(5, Math.min(800, Math.round(drag.origSX * ratio)));
      const sy = Math.max(5, Math.min(800, Math.round(drag.origSY * ratio)));
      onTransformChange(drag.layerId, { scaleX: sx, scaleY: sy }, false);
    } else if (drag.mode === 'anchor') {
      const nax = drag.origAX + (e.clientX - drag.startX) / drag.zoom;
      const nay = drag.origAY + (e.clientY - drag.startY) / drag.zoom;
      onTransformChange(drag.layerId, { anchorX: Math.round(nax), anchorY: Math.round(nay) }, false);
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.mode === 'freehand' && freehandDraft.length > 1) {
      onFinishFreehand(freehandDraft);
      setFreehandDraft([]);
    } else if (drag.mode === 'move' || drag.mode === 'rotate' || drag.mode === 'scale' || drag.mode === 'anchor') {
      onTransformChange(drag.layerId, {}, true);
    }
    setSnapLines({ x: false, y: false });
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      onChangeView(Math.max(0.25, Math.min(4, viewZoom * factor)), viewPanX, viewPanY);
    }
  };

  return (
    <section className="viewport-column">
      <div className={`canvas-stage tool-${activeTool}`}>
        <canvas
          ref={displayRef}
          className="stage-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
        />

        <div className="stage-hud-top">
          <div className="hud-pill">
            {project.width}×{project.height}
          </div>
          <div className="hud-pill">
            {Math.round(viewZoom * 100)}%
          </div>
        </div>

        {activeTool === 'freehand' && (
          <div className="brush-toolbar">
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
              {t(lang, 'Kuas:', 'Brush:')}
            </span>
            <input
              type="color"
              className="color-input"
              value={brushColor}
              onChange={(e) => onChangeBrushColor(e.target.value)}
            />
            <input
              type="range"
              className="range-slider"
              style={{ width: 80 }}
              min={2}
              max={48}
              value={brushWidth}
              onChange={(e) => onChangeBrushWidth(Number(e.target.value))}
            />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{brushWidth}px</span>
          </div>
        )}

        {activeTool === 'vector' && (
          <div className="brush-toolbar">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {t(lang, `Klik titik (${vectorDraft.length})`, `Click nodes (${vectorDraft.length})`)}
            </span>
            <button
              className="btn btn-primary btn-sm"
              disabled={vectorDraft.length < 2}
              onClick={() => {
                onFinishVector(vectorDraft, vectorDraft.length >= 3);
                setVectorDraft([]);
              }}
            >
              <Check size={12} /> {t(lang, 'Selesai', 'Finish')}
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setVectorDraft([])}
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Transport Bar */}
      <div className="transport-bar">
        <div className="transport-group">
          <button
            className="icon-btn sm"
            onClick={() => onSeek(0)}
            title={t(lang, 'Ke Awal (Home)', 'To Start (Home)')}
          >
            <SkipBack size={14} />
          </button>
          <button
            className="icon-btn sm"
            onClick={() => onStepFrame(-1)}
            title={t(lang, 'Mundur 1 Bingkai (←)', 'Prev Frame (←)')}
          >
            <ChevronLeft size={15} />
          </button>
          <button
            className="play-btn"
            onClick={onTogglePlay}
            title={t(lang, 'Putar / Jeda (Space)', 'Play / Pause (Space)')}
            id="btn-play-toggle"
          >
            {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
          </button>
          <button
            className="icon-btn sm"
            onClick={() => onStepFrame(1)}
            title={t(lang, 'Maju 1 Bingkai (→)', 'Next Frame (→)')}
          >
            <ChevronRight size={15} />
          </button>
          <button
            className="icon-btn sm"
            onClick={() => onSeek(project.duration)}
            title={t(lang, 'Ke Akhir (End)', 'To End (End)')}
          >
            <SkipForward size={14} />
          </button>
          <button
            className={`icon-btn sm ${loopPlayback ? 'active' : ''}`}
            onClick={onToggleLoop}
            title={t(lang, 'Ulang Otomatis (Loop)', 'Loop Playback')}
          >
            <Repeat size={13} />
          </button>
        </div>

        <div className="transport-group">
          <span className="timecode-display">{formatTimecode(currentTime, project.fps)}</span>
          <span className="timecode-total">/ {formatTimecode(project.duration, project.fps)}</span>
        </div>

        <div className="transport-group">
          <button
            className={`icon-btn sm ${showGuides ? 'active' : ''}`}
            onClick={onToggleGuides}
            title={t(lang, 'Panduan Tengah', 'Safe Center Guides')}
          >
            <Grid3x3 size={14} />
          </button>
          <button
            className="icon-btn sm"
            onClick={() => onChangeView(Math.max(0.25, viewZoom - 0.15), viewPanX, viewPanY)}
            title={t(lang, 'Perkecil Kanvas', 'Zoom Out')}
          >
            <ZoomOut size={14} />
          </button>
          <button
            className="icon-btn sm"
            onClick={() => onChangeView(Math.min(4, viewZoom + 0.15), viewPanX, viewPanY)}
            title={t(lang, 'Perbesar Kanvas', 'Zoom In')}
          >
            <ZoomIn size={14} />
          </button>
          <button
            className="icon-btn sm"
            onClick={onResetView}
            title={t(lang, 'Pas Layar (Ctrl+0)', 'Fit to Screen (Ctrl+0)')}
          >
            <Maximize2 size={13} />
          </button>
        </div>
      </div>
    </section>
  );
};
