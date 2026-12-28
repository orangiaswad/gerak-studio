import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Circle,
  Crosshair,
  Hand,
  Heart,
  Hexagon,
  ImagePlus,
  Minus,
  MousePointer2,
  MoveRight,
  Music,
  PenTool,
  Plus,
  Shapes,
  Sliders,
  Square,
  Star,
  Triangle,
  Type,
  Video,
  Brush,
} from 'lucide-react';
import type { AppLanguage, ShapeKind, ToolMode } from '../types/project';
import { SHAPE_LIST, t } from '../i18n/translations';

interface ToolRailProps {
  lang: AppLanguage;
  activeTool: ToolMode;
  onSelectTool: (tool: ToolMode) => void;
  onAddShape: (kind: ShapeKind) => void;
  onAddText: () => void;
  onAddNull: () => void;
  onAddCamera: () => void;
  onAddAdjustment: () => void;
  onImportMedia: (accept: string) => void;
}

const SHAPE_ICONS: Record<ShapeKind, React.ReactNode> = {
  rect: <Square size={15} />,
  roundedRect: <Square size={15} style={{ borderRadius: 4 }} />,
  circle: <Circle size={15} />,
  ellipse: <Circle size={15} style={{ transform: 'scaleX(1.25)' }} />,
  triangle: <Triangle size={15} />,
  polygon: <Hexagon size={15} />,
  star: <Star size={15} />,
  ring: <Circle size={15} strokeWidth={3} />,
  arrow: <MoveRight size={15} />,
  line: <Minus size={15} />,
  heart: <Heart size={15} />,
};

export const ToolRail: React.FC<ToolRailProps> = ({
  lang,
  activeTool,
  onSelectTool,
  onAddShape,
  onAddText,
  onAddNull,
  onAddCamera,
  onAddAdjustment,
  onImportMedia,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const railRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (railRef.current && !railRef.current.contains(e.target as Node)) {
        setShowAdd(false);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  return (
    <aside className="toolrail" ref={railRef}>
      <button
        className={`tool-btn accent-add ${showAdd ? 'active' : ''}`}
        onClick={() => setShowAdd(!showAdd)}
        title={t(lang, 'Tambah Layer Baru (+)', 'Add New Layer (+)')}
        id="btn-quick-add"
      >
        <Plus size={19} strokeWidth={2.6} />
      </button>

      <div className="tool-sep" />

      <button
        className={`tool-btn ${activeTool === 'select' ? 'active' : ''}`}
        onClick={() => onSelectTool('select')}
        title={t(lang, 'Alat Pilih & Transformasi (V)', 'Select & Transform (V)')}
      >
        <MousePointer2 size={17} />
      </button>

      <button
        className={`tool-btn ${activeTool === 'pan' ? 'active' : ''}`}
        onClick={() => onSelectTool('pan')}
        title={t(lang, 'Geser Kanvas (H)', 'Pan Canvas (H)')}
      >
        <Hand size={17} />
      </button>

      <button
        className={`tool-btn ${activeTool === 'shape' ? 'active' : ''}`}
        onClick={() => setShowAdd(true)}
        title={t(lang, 'Bentuk Geometris (R)', 'Shapes (R)')}
      >
        <Shapes size={17} />
      </button>

      <button
        className={`tool-btn ${activeTool === 'text' ? 'active' : ''}`}
        onClick={onAddText}
        title={t(lang, 'Tambah Teks (T)', 'Add Text (T)')}
      >
        <Type size={17} />
      </button>

      <button
        className={`tool-btn ${activeTool === 'freehand' ? 'active' : ''}`}
        onClick={() => onSelectTool('freehand')}
        title={t(lang, 'Kuas Gambar Bebas (P)', 'Freehand Brush (P)')}
      >
        <Brush size={17} />
      </button>

      <button
        className={`tool-btn ${activeTool === 'vector' ? 'active' : ''}`}
        onClick={() => onSelectTool('vector')}
        title={t(lang, 'Gambar Vektor / Pena (B)', 'Vector Pen Tool (B)')}
      >
        <PenTool size={17} />
      </button>

      <div className="tool-sep" />

      <button
        className="tool-btn"
        onClick={() => onImportMedia('image/*')}
        title={t(lang, 'Impor Gambar', 'Import Image')}
      >
        <ImagePlus size={17} />
      </button>

      <button
        className="tool-btn"
        onClick={() => onImportMedia('video/*')}
        title={t(lang, 'Impor Video', 'Import Video')}
      >
        <Video size={17} />
      </button>

      <button
        className="tool-btn"
        onClick={() => onImportMedia('audio/*')}
        title={t(lang, 'Impor Audio / Musik', 'Import Audio / Music')}
      >
        <Music size={17} />
      </button>

      {showAdd && (
        <div className="quick-add-popover">
          <div className="popover-section-title">{t(lang, 'Bentuk (Shape)', 'Shapes')}</div>
          <div className="shape-picker-grid">
            {SHAPE_LIST.map((sh) => (
              <button
                key={sh.kind}
                className="shape-chip"
                onClick={() => {
                  onAddShape(sh.kind);
                  setShowAdd(false);
                }}
              >
                {SHAPE_ICONS[sh.kind]}
                <span>{lang === 'id' ? sh.labelId : sh.labelEn}</span>
              </button>
            ))}
          </div>

          <div className="popover-section-title" style={{ marginTop: 10 }}>
            {t(lang, 'Layer Lanjutan', 'Advanced Layers')}
          </div>
          <button
            className="add-list-btn"
            onClick={() => {
              onAddText();
              setShowAdd(false);
            }}
          >
            <Type size={14} /> {t(lang, 'Teks Animasi', 'Animated Text')}
          </button>
          <button
            className="add-list-btn"
            onClick={() => {
              onAddNull();
              setShowAdd(false);
            }}
          >
            <Crosshair size={14} /> {t(lang, 'Objek Null (Induk/Parent)', 'Null Object (Parent)')}
          </button>
          <button
            className="add-list-btn"
            onClick={() => {
              onAddCamera();
              setShowAdd(false);
            }}
          >
            <Camera size={14} /> {t(lang, 'Kamera 3D / Zoom', 'Camera Layer')}
          </button>
          <button
            className="add-list-btn"
            onClick={() => {
              onAddAdjustment();
              setShowAdd(false);
            }}
          >
            <Sliders size={14} /> {t(lang, 'Layer Penyesuaian (Adjustment)', 'Adjustment Layer')}
          </button>
          <div className="dropdown-sep" />
          <button
            className="add-list-btn"
            onClick={() => {
              onImportMedia('image/*,video/*,audio/*');
              setShowAdd(false);
            }}
          >
            <ImagePlus size={14} /> {t(lang, 'Impor Gambar / Video / Audio', 'Import Media File')}
          </button>
        </div>
      )}
    </aside>
  );
};
