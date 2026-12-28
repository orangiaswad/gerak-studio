import React, { useState } from 'react';
import {
  Download,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Keyboard,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  FileJson,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  BackgroundPreset,
  EffectCategory,
  Project,
} from '../types/project';
import { EFFECT_CATEGORIES, EFFECTS_CATALOG } from '../data/effectsCatalog';
import { STRINGS, t } from '../i18n/translations';
import { exportCurrentFramePNG, exportProjectJSON, exportProjectWebM } from '../engine/exporter';

/* ==================== EFFECTS LIBRARY MODAL ==================== */
interface EffectsLibraryModalProps {
  lang: AppLanguage;
  onAddEffect: (defId: string) => void;
  onClose: () => void;
}

export const EffectsLibraryModal: React.FC<EffectsLibraryModalProps> = ({
  lang,
  onAddEffect,
  onClose,
}) => {
  const [cat, setCat] = useState<EffectCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const S = STRINGS[lang];

  const filtered = EFFECTS_CATALOG.filter((fx) => {
    if (cat !== 'all' && fx.category !== cat) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      fx.nameId.toLowerCase().includes(q) ||
      fx.nameEn.toLowerCase().includes(q) ||
      (fx.amAlias?.toLowerCase().includes(q) ?? false) ||
      fx.descId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()} id="modal-effects-lib">
        <div className="modal-header">
          <span className="modal-title">
            <Sparkles size={17} color="var(--accent)" />
            {t(lang, 'Perpustakaan Efek Visual', 'Visual Effects Library')} ({EFFECTS_CATALOG.length})
          </span>
          <button className="icon-btn sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              autoFocus
              className="studio-text-input"
              style={{ paddingLeft: 32 }}
              placeholder={S.searchEffects}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="fx-categories">
            {EFFECT_CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`fx-cat-pill ${cat === c.id ? 'active' : ''}`}
                onClick={() => setCat(c.id)}
              >
                {lang === 'id' ? c.labelId : c.labelEn}
              </button>
            ))}
          </div>

          <div className="fx-grid">
            {filtered.map((fx) => (
              <button
                key={fx.id}
                className="fx-lib-item"
                onClick={() => {
                  onAddEffect(fx.id);
                  onClose();
                }}
              >
                <span className="fx-lib-name">{lang === 'id' ? fx.nameId : fx.nameEn}</span>
                {fx.amAlias && <span className="fx-lib-alias">{fx.amAlias}</span>}
                <span className="fx-lib-desc">{lang === 'id' ? fx.descId : fx.descEn}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== NEW PROJECT MODAL ==================== */
interface NewProjectModalProps {
  lang: AppLanguage;
  onCreate: (cfg: {
    name: string;
    width: number;
    height: number;
    fps: number;
    duration: number;
    backgroundMode: BackgroundPreset;
    backgroundColor: string;
  }) => void;
  onClose: () => void;
}

const RATIOS = [
  { id: '16:9', label: '16:9', sub: 'YouTube / PC', w: 1280, h: 720, bw: 32, bh: 18 },
  { id: '9:16', label: '9:16', sub: 'TikTok / Reels', w: 720, h: 1280, bw: 18, bh: 32 },
  { id: '1:1', label: '1:1', sub: 'Instagram', w: 1080, h: 1080, bw: 24, bh: 24 },
  { id: '4:5', label: '4:5', sub: 'Feed Potret', w: 864, h: 1080, bw: 20, bh: 25 },
  { id: '4:3', label: '4:3', sub: 'Klasik', w: 1024, h: 768, bw: 28, bh: 21 },
  { id: '21:9', label: '21:9', sub: 'Sinematik', w: 1680, h: 720, bw: 34, bh: 14 },
];

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ lang, onCreate, onClose }) => {
  const [name, setName] = useState(t(lang, 'Proyek Motion Baru', 'New Motion Project'));
  const [ratio, setRatio] = useState('16:9');
  const [fps, setFps] = useState(60);
  const [duration, setDuration] = useState(6);
  const [bgMode, setBgMode] = useState<BackgroundPreset>('black');
  const [bgColor, setBgColor] = useState('#0b0e14');

  const chosen = RATIOS.find((r) => r.id === ratio) || RATIOS[0];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">
            <Plus size={17} color="var(--accent)" />
            {t(lang, 'Buat Proyek Baru', 'Create New Project')}
          </span>
          <button className="icon-btn sm" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="modal-body">
          <div>
            <label style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              {t(lang, 'Nama Proyek', 'Project Name')}
            </label>
            <input className="studio-text-input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <label style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              {t(lang, 'Rasio Aspek Kanvas', 'Aspect Ratio')}
            </label>
            <div className="ratio-grid">
              {RATIOS.map((r) => (
                <button
                  key={r.id}
                  className={`ratio-card ${ratio === r.id ? 'active' : ''}`}
                  onClick={() => setRatio(r.id)}
                >
                  <div className="ratio-box" style={{ width: r.bw, height: r.bh }} />
                  <strong style={{ fontSize: 12.5 }}>{r.label}</strong>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{r.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                {t(lang, 'Kecepatan Bingkai (FPS)', 'Frame Rate (FPS)')}
              </label>
              <select className="studio-select" value={fps} onChange={(e) => setFps(Number(e.target.value))}>
                <option value={24}>24 FPS (Film)</option>
                <option value={30}>30 FPS (Standar)</option>
                <option value={50}>50 FPS</option>
                <option value={60}>60 FPS (Mulus JJ)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                {t(lang, 'Durasi (Detik)', 'Duration (Seconds)')}
              </label>
              <input
                type="number"
                className="studio-text-input"
                min={1}
                max={120}
                value={duration}
                onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                {t(lang, 'Latar Belakang', 'Background')}
              </label>
              <select
                className="studio-select"
                value={bgMode}
                onChange={(e) => setBgMode(e.target.value as BackgroundPreset)}
              >
                <option value="black">{t(lang, 'Hitam', 'Black')}</option>
                <option value="white">{t(lang, 'Putih', 'White')}</option>
                <option value="green">{t(lang, 'Hijau (Green Screen)', 'Green Screen')}</option>
                <option value="transparent">{t(lang, 'Transparan (Catur)', 'Transparent')}</option>
                <option value="custom">{t(lang, 'Warna Kustom', 'Custom Color')}</option>
              </select>
            </div>
            {bgMode === 'custom' && (
              <div style={{ paddingTop: 18 }}>
                <input type="color" className="color-input" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            {t(lang, 'Batal', 'Cancel')}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              onCreate({
                name: name.trim() || 'Proyek Baru',
                width: chosen.w,
                height: chosen.h,
                fps,
                duration,
                backgroundMode: bgMode,
                backgroundColor: bgColor,
              });
              onClose();
            }}
          >
            {t(lang, 'Buat Proyek', 'Create Project')}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== PROJECTS LIST MODAL ==================== */
interface ProjectsModalProps {
  lang: AppLanguage;
  projects: Project[];
  currentId: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
  onClose: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  lang,
  projects,
  currentId,
  onSelect,
  onDelete,
  onNew,
  onClose,
}) => (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal-card" onClick={(e) => e.stopPropagation()}>
      <div className="modal-header">
        <span className="modal-title">
          <FolderOpen size={17} color="var(--accent)" />
          {t(lang, 'Daftar Proyek Tersimpan', 'Saved Projects')}
        </span>
        <button className="icon-btn sm" onClick={onClose}><X size={16} /></button>
      </div>
      <div className="modal-body">
        {projects.map((p) => (
          <div
            key={p.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              borderRadius: 8,
              background: p.id === currentId ? 'var(--accent-dim)' : 'var(--bg-surface)',
              border: `1px solid ${p.id === currentId ? 'var(--accent)' : 'var(--border-subtle)'}`,
              cursor: 'pointer',
            }}
            onClick={() => {
              onSelect(p.id);
              onClose();
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{p.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {p.width}×{p.height} • {p.fps} FPS • {p.duration}d • {p.layers.length} layer
              </div>
            </div>
            {projects.length > 1 && (
              <button
                className="icon-btn sm danger"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(p.id);
                }}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="modal-footer">
        <button className="btn btn-primary" onClick={() => { onClose(); onNew(); }}>
          <Plus size={14} /> {t(lang, 'Proyek Baru', 'New Project')}
        </button>
      </div>
    </div>
  </div>
);

/* ==================== EXPORT MODAL ==================== */
interface ExportModalProps {
  lang: AppLanguage;
  project: Project;
  currentTime: number;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  lang,
  project,
  currentTime,
  onNotify,
  onClose,
}) => {
  const [format, setFormat] = useState<'webm' | 'png' | 'json'>('webm');
  const [scale, setScale] = useState(1);
  const [fps, setFps] = useState(Math.min(60, project.fps));
  const [bitrate, setBitrate] = useState(8);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');

  const handleExport = async () => {
    if (format === 'png') {
      exportCurrentFramePNG(project, currentTime);
      onNotify(t(lang, 'Bingkai PNG berhasil diunduh!', 'PNG frame downloaded!'));
      onClose();
      return;
    }
    if (format === 'json') {
      await exportProjectJSON(project);
      onNotify(t(lang, 'File proyek (.gerak) berhasil disimpan!', 'Project file (.gerak) saved!'));
      onClose();
      return;
    }

    try {
      setExporting(true);
      setProgress(0);
      await exportProjectWebM(
        project,
        { fps, bitrateMbps: bitrate, scale },
        (pct, text) => {
          setProgress(pct);
          setStatus(text);
        }
      );
      onNotify(t(lang, 'Video WebM berhasil diekspor!', 'WebM video exported successfully!'));
      onClose();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Gagal mengekspor video.');
      setExporting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !exporting && onClose()}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">
            <Download size={17} color="var(--accent)" />
            {t(lang, 'Ekspor Proyek', 'Export Project')}
          </span>
          {!exporting && (
            <button className="icon-btn sm" onClick={onClose}><X size={16} /></button>
          )}
        </div>

        <div className="modal-body">
          <div className="export-format-grid">
            <button
              className={`export-format-card ${format === 'webm' ? 'active' : ''}`}
              onClick={() => setFormat('webm')}
              disabled={exporting}
            >
              <Film size={18} color="var(--accent)" />
              <strong style={{ fontSize: 13 }}>Video (WebM)</strong>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {t(lang, 'Render animasi lengkap menjadi file video.', 'Render full animation to video file.')}
              </span>
            </button>
            <button
              className={`export-format-card ${format === 'png' ? 'active' : ''}`}
              onClick={() => setFormat('png')}
              disabled={exporting}
            >
              <ImageIcon size={18} color="var(--info)" />
              <strong style={{ fontSize: 13 }}>Gambar (PNG)</strong>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {t(lang, 'Ekspor bingkai aktif resolusi penuh.', 'Export current frame at full resolution.')}
              </span>
            </button>
            <button
              className={`export-format-card ${format === 'json' ? 'active' : ''}`}
              style={{ gridColumn: 'span 2' }}
              onClick={() => setFormat('json')}
              disabled={exporting}
            >
              <FileJson size={18} color="var(--warning)" />
              <strong style={{ fontSize: 13 }}>{t(lang, 'File Proyek / Preset (.gerak)', 'Project / Preset File (.gerak)')}</strong>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {t(lang, 'Simpan semua layer, keyframe, kurva & efek (mirip XML Alight Motion) untuk dibuka kembali di PC lain.', 'Save all layers, keyframes, curves & effects to reopen later.')}
              </span>
            </button>
          </div>

          {format === 'webm' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  {t(lang, 'Resolusi', 'Resolution')}
                </label>
                <select className="studio-select" value={scale} disabled={exporting} onChange={(e) => setScale(Number(e.target.value))}>
                  <option value={0.5}>50% (Cepat)</option>
                  <option value={0.75}>75%</option>
                  <option value={1}>100% (Asli)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  FPS
                </label>
                <select className="studio-select" value={fps} disabled={exporting} onChange={(e) => setFps(Number(e.target.value))}>
                  <option value={24}>24 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Bitrate
                </label>
                <select className="studio-select" value={bitrate} disabled={exporting} onChange={(e) => setBitrate(Number(e.target.value))}>
                  <option value={4}>4 Mbps</option>
                  <option value={8}>8 Mbps (HD)</option>
                  <option value={14}>14 Mbps (Tinggi)</option>
                </select>
              </div>
            </div>
          )}

          {exporting && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                <span>{status}</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{progress}%</strong>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" disabled={exporting} onClick={onClose}>
            {t(lang, 'Batal', 'Cancel')}
          </button>
          <button className="btn btn-primary" disabled={exporting} onClick={handleExport}>
            <Download size={14} />
            {exporting ? t(lang, 'Merender...', 'Rendering...') : t(lang, 'Mulai Ekspor', 'Start Export')}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== SHORTCUTS MODAL ==================== */
export const ShortcutsModal: React.FC<{ lang: AppLanguage; onClose: () => void }> = ({ lang, onClose }) => {
  const rows = [
    ['Space', t(lang, 'Putar / Jeda Animasi', 'Play / Pause Animation')],
    ['← / →', t(lang, 'Geser 1 Bingkai (Shift: 10 bingkai)', 'Step 1 Frame (Shift: 10 frames)')],
    ['Home / End', t(lang, 'Lompat ke Awal / Akhir', 'Jump to Start / End')],
    ['S / Ctrl+B', t(lang, 'Potong Layer di Playhead (Split)', 'Split Layer at Playhead')],
    ['Ctrl+D', t(lang, 'Duplikat Layer Terpilih', 'Duplicate Selected Layer')],
    ['Delete', t(lang, 'Hapus Layer Terpilih', 'Delete Selected Layer')],
    ['M', t(lang, 'Tambah Penanda Beat (Marker)', 'Add Beat Marker')],
    ['Ctrl+Z / Ctrl+Y', t(lang, 'Urungkan (Undo) / Ulangi (Redo)', 'Undo / Redo')],
    ['Ctrl+S', t(lang, 'Simpan Proyek (.gerak)', 'Save Project (.gerak)')],
    ['V / H / P / B', t(lang, 'Alat Pilih / Geser / Kuas / Pena Vektor', 'Select / Pan / Brush / Vector')],
    ['Ctrl + Scroll', t(lang, 'Perbesar / Perkecil Kanvas', 'Zoom Canvas')],
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">
            <Keyboard size={17} color="var(--accent)" />
            {t(lang, 'Pintasan Keyboard Desktop', 'Desktop Keyboard Shortcuts')}
          </span>
          <button className="icon-btn sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <table className="shortcut-table">
            <tbody>
              {rows.map(([k, desc]) => (
                <tr key={k}>
                  <td style={{ width: 140 }}><span className="kbd">{k}</span></td>
                  <td>{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ==================== ABOUT MODAL ==================== */
export const AboutModal: React.FC<{ lang: AppLanguage; onClose: () => void }> = ({ lang, onClose }) => (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal-card" onClick={(e) => e.stopPropagation()}>
      <div className="modal-header">
        <span className="modal-title">
          <Zap size={17} color="var(--accent)" />
          Gerak Studio v1.0.0
        </span>
        <button className="icon-btn sm" onClick={onClose}><X size={16} /></button>
      </div>
      <div className="modal-body" style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
        <p style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 600 }}>
          {t(
            lang,
            'Perangkat lunak editor motion graphics, animasi keyframe, kurva Bézier, dan efek visual untuk PC/Desktop dalam Bahasa Indonesia.',
            'Desktop motion graphics, keyframe animation, Bézier curve, and visual effects editor.'
          )}
        </p>
        <p style={{ margin: 0 }}>
          {t(
            lang,
            'Dilengkapi 30+ efek visual (termasuk Ubin/Tiles dengan mode cermin, Oscillate, Swing, Wave Warp, Glow, RGB Split, Glitch, Buram Gerak, dan Eksposur), Editor Kurva Bézier interaktif, Masking, Parenting Null Object, Kamera, Penanda Beat, Impor Video/Audio dengan Waveform, Ekspor Video WebM, PNG, serta proyek file .gerak.',
            'Includes 30+ real visual effects, interactive Bézier Graph Editor, Masking, Parenting Null Objects, Camera, Beat Markers, Video/Audio import with waveforms, WebM/PNG export, and .gerak project files.'
          )}
        </p>
        <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)' }}>
          {t(
            lang,
            'Dapat dijalankan langsung di browser desktop maupun dibungkus menjadi aplikasi PC Windows (.exe), Linux (.AppImage), atau macOS (.dmg) dengan Electron.',
            'Runs in desktop browsers and ships with Electron packaging configs for Windows, Linux, and macOS.'
          )}
        </p>
      </div>
      <div className="modal-footer">
        <button className="btn btn-primary" onClick={onClose}>{t(lang, 'Mengerti', 'Got It')}</button>
      </div>
    </div>
  </div>
);
