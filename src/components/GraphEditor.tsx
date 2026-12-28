import React, { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Copy, X, Activity } from 'lucide-react';
import type { AppLanguage, EasingCurve } from '../types/project';
import { EASING_PRESETS, evaluateEasing } from '../data/easingPresets';
import { STRINGS, t } from '../i18n/translations';

interface GraphEditorProps {
  lang: AppLanguage;
  curve: EasingCurve;
  label: string;
  hasCopiedCurve: boolean;
  onChangeCurve: (curve: EasingCurve) => void;
  onCopyCurve: () => void;
  onPasteCurve: () => void;
  onClose: () => void;
}

const SIZE = 200;
const PAD = 24;
const INNER = SIZE - PAD * 2;

function toSvgX(v: number) {
  return PAD + v * INNER;
}
function toSvgY(v: number) {
  return PAD + (1 - v) * INNER;
}

export const GraphEditor: React.FC<GraphEditorProps> = ({
  lang,
  curve,
  label,
  hasCopiedCurve,
  onChangeCurve,
  onCopyCurve,
  onPasteCurve,
  onClose,
}) => {
  const S = STRINGS[lang];
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<'p1' | 'p2' | null>(null);
  const [animT, setAnimT] = useState(0);

  // Live animated ball preview
  useEffect(() => {
    let raf = 0;
    let start = performance.now();
    const loop = (now: number) => {
      const elapsed = ((now - start) / 1500) % 1;
      setAnimT(elapsed);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const mx = (e.clientX - rect.left - PAD) / INNER;
    const my = 1 - (e.clientY - rect.top - PAD) / INNER;
    const nx = Math.max(0, Math.min(1, Math.round(mx * 100) / 100));
    const ny = Math.max(-0.6, Math.min(1.6, Math.round(my * 100) / 100));

    if (dragging === 'p1') {
      onChangeCurve({ type: 'bezier', x1: nx, y1: ny, x2: curve.x2, y2: curve.y2 });
    } else {
      onChangeCurve({ type: 'bezier', x1: curve.x1, y1: curve.y1, x2: nx, y2: ny });
    }
  };

  // Sample path for SVG
  const pathPoints: string[] = [];
  const samples = 40;
  for (let i = 0; i <= samples; i++) {
    const tt = i / samples;
    const yy = evaluateEasing(curve, tt);
    pathPoints.push(`${i === 0 ? 'M' : 'L'} ${toSvgX(tt).toFixed(1)} ${toSvgY(yy).toFixed(1)}`);
  }

  const easedBallPos = evaluateEasing(curve, animT);

  const miniPath = (c: EasingCurve) => {
    const pts: string[] = [];
    for (let i = 0; i <= 16; i++) {
      const tt = i / 16;
      const yy = evaluateEasing(c, tt);
      pts.push(`${i === 0 ? 'M' : 'L'} ${(2 + tt * 22).toFixed(1)} ${(22 - yy * 18).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="graph-editor-drawer" id="graph-editor-drawer">
      <div className="graph-editor-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 12.5 }}>
          <Activity size={14} color="var(--accent)" />
          <span>{S.graphEditor}</span>
          <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 500 }}>
            • {label}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button className="btn btn-ghost btn-sm" onClick={onCopyCurve} title={S.copyCurve}>
            <Copy size={12} /> {t(lang, 'Salin', 'Copy')}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            disabled={!hasCopiedCurve}
            onClick={onPasteCurve}
            title={S.pasteCurve}
          >
            <ClipboardPaste size={12} /> {t(lang, 'Tempel', 'Paste')}
          </button>
          <button className="icon-btn sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="graph-editor-body">
        {/* Interactive Bezier Curve SVG */}
        <div>
          <svg
            ref={svgRef}
            width={SIZE}
            height={SIZE}
            style={{
              background: '#0c1016',
              border: '1px solid var(--border-default)',
              borderRadius: 8,
              display: 'block',
              touchAction: 'none',
            }}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
          >
            {/* Grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((g) => (
              <g key={g}>
                <line
                  x1={toSvgX(g)}
                  y1={PAD}
                  x2={toSvgX(g)}
                  y2={SIZE - PAD}
                  stroke="rgba(255,255,255,0.06)"
                />
                <line
                  x1={PAD}
                  y1={toSvgY(g)}
                  x2={SIZE - PAD}
                  y2={toSvgY(g)}
                  stroke="rgba(255,255,255,0.06)"
                />
              </g>
            ))}

            {/* Bounding box */}
            <rect
              x={PAD}
              y={PAD}
              width={INNER}
              height={INNER}
              fill="none"
              stroke="rgba(255,255,255,0.14)"
            />

            {/* Diagonal reference */}
            <line
              x1={toSvgX(0)}
              y1={toSvgY(0)}
              x2={toSvgX(1)}
              y2={toSvgY(1)}
              stroke="rgba(255,255,255,0.12)"
              strokeDasharray="3 3"
            />

            {/* Curve Path */}
            <path d={pathPoints.join(' ')} fill="none" stroke="#00D4A8" strokeWidth={2.5} />

            {/* Handle lines */}
            <line
              x1={toSvgX(0)}
              y1={toSvgY(0)}
              x2={toSvgX(curve.x1)}
              y2={toSvgY(curve.y1)}
              stroke="#fbbf24"
              strokeWidth={1.5}
              opacity={0.8}
            />
            <line
              x1={toSvgX(1)}
              y1={toSvgY(1)}
              x2={toSvgX(curve.x2)}
              y2={toSvgY(curve.y2)}
              stroke="#38bdf8"
              strokeWidth={1.5}
              opacity={0.8}
            />

            {/* Live animated dot on curve */}
            <circle
              cx={toSvgX(animT)}
              cy={toSvgY(easedBallPos)}
              r={4}
              fill="#ffffff"
              opacity={0.9}
            />

            {/* P1 handle */}
            <circle
              cx={toSvgX(curve.x1)}
              cy={toSvgY(curve.y1)}
              r={7}
              fill="#fbbf24"
              stroke="#0c1016"
              strokeWidth={2}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('p1');
              }}
            />

            {/* P2 handle */}
            <circle
              cx={toSvgX(curve.x2)}
              cy={toSvgY(curve.y2)}
              r={7}
              fill="#38bdf8"
              stroke="#0c1016"
              strokeWidth={2}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('p2');
              }}
            />
          </svg>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              color: 'var(--text-muted)',
              marginTop: 5,
            }}
          >
            <span>bezier({curve.x1.toFixed(2)}, {curve.y1.toFixed(2)}, {curve.x2.toFixed(2)}, {curve.y2.toFixed(2)})</span>
          </div>

          {/* Motion Preview Bar */}
          <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 8 }}>
            {S.curvePreview}
          </div>
          <div className="curve-preview-track">
            <div
              className="curve-preview-ball"
              style={{ left: `calc(${Math.max(0, Math.min(1, easedBallPos)) * 90}% + 3px)` }}
            />
          </div>
        </div>

        {/* Presets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
            {S.applyPreset}
          </span>
          <div className="curve-presets-grid">
            {EASING_PRESETS.map((preset) => (
              <button
                key={preset.id}
                className="curve-preset-btn"
                onClick={() => onChangeCurve({ ...preset.curve })}
              >
                <svg width={26} height={26} viewBox="0 0 26 26" style={{ flexShrink: 0 }}>
                  <rect x={1} y={1} width={24} height={24} rx={4} fill="#0c1016" stroke="rgba(255,255,255,0.1)" />
                  <path d={miniPath(preset.curve)} fill="none" stroke="#00D4A8" strokeWidth={1.8} />
                </svg>
                <span>{lang === 'id' ? preset.labelId : preset.labelEn}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
