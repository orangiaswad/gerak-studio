import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FolderOpen,
  Globe,
  HelpCircle,
  Keyboard,
  Layers,
  Plus,
  Redo2,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Copy,
  Zap,
} from 'lucide-react';
import type { AppLanguage, Project } from '../types/project';
import { STRINGS, t } from '../i18n/translations';

interface TopMenuBarProps {
  project: Project;
  lang: AppLanguage;
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  savedLabel: string;
  onRename: (name: string) => void;
  onToggleLang: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewProject: () => void;
  onOpenProjects: () => void;
  onSaveProject: () => void;
  onImportProjectFile: () => void;
  onImportMedia: () => void;
  onExport: () => void;
  onSplit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOpenEffects: () => void;
  onToggleGuides: () => void;
  onResetView: () => void;
  onOpenShortcuts: () => void;
  onOpenAbout: () => void;
}

export const TopMenuBar: React.FC<TopMenuBarProps> = ({
  project,
  lang,
  canUndo,
  canRedo,
  hasSelection,
  savedLabel,
  onRename,
  onToggleLang,
  onUndo,
  onRedo,
  onNewProject,
  onOpenProjects,
  onSaveProject,
  onImportProjectFile,
  onImportMedia,
  onExport,
  onSplit,
  onDuplicate,
  onDelete,
  onOpenEffects,
  onToggleGuides,
  onResetView,
  onOpenShortcuts,
  onOpenAbout,
}) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const S = STRINGS[lang];

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  const run = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <header className="topbar" ref={barRef}>
      <div className="topbar-left">
        <div className="brand-mark">
          <div className="brand-logo" aria-hidden="true">
            <Zap size={15} strokeWidth={2.6} />
          </div>
          <span className="brand-name">{S.appTitle}</span>
        </div>

        {/* File Menu */}
        <div className="menu-dropdown-wrap">
          <button
            className={`menu-btn ${openMenu === 'file' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
          >
            {S.menuFile}
          </button>
          {openMenu === 'file' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={() => run(onNewProject)}>
                <span className="dropdown-item-left"><Plus size={14} /> {S.newProject}</span>
                <span className="dropdown-shortcut">Ctrl+N</span>
              </button>
              <button className="dropdown-item" onClick={() => run(onOpenProjects)}>
                <span className="dropdown-item-left"><Layers size={14} /> {S.projects}</span>
              </button>
              <button className="dropdown-item" onClick={() => run(onImportProjectFile)}>
                <span className="dropdown-item-left"><FolderOpen size={14} /> {S.openProject}</span>
              </button>
              <div className="dropdown-sep" />
              <button className="dropdown-item" onClick={() => run(onSaveProject)}>
                <span className="dropdown-item-left"><Save size={14} /> {S.saveProject}</span>
                <span className="dropdown-shortcut">Ctrl+S</span>
              </button>
              <button className="dropdown-item" onClick={() => run(onImportMedia)}>
                <span className="dropdown-item-left"><Upload size={14} /> {S.importMedia}</span>
              </button>
              <div className="dropdown-sep" />
              <button className="dropdown-item" onClick={() => run(onExport)}>
                <span className="dropdown-item-left"><Download size={14} /> {S.exportBtn} Video / PNG...</span>
                <span className="dropdown-shortcut">Ctrl+E</span>
              </button>
            </div>
          )}
        </div>

        {/* Edit Menu */}
        <div className="menu-dropdown-wrap">
          <button
            className={`menu-btn ${openMenu === 'edit' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
          >
            {S.menuEdit}
          </button>
          {openMenu === 'edit' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" disabled={!canUndo} onClick={() => run(onUndo)}>
                <span className="dropdown-item-left"><Undo2 size={14} /> {S.undo}</span>
                <span className="dropdown-shortcut">Ctrl+Z</span>
              </button>
              <button className="dropdown-item" disabled={!canRedo} onClick={() => run(onRedo)}>
                <span className="dropdown-item-left"><Redo2 size={14} /> {S.redo}</span>
                <span className="dropdown-shortcut">Ctrl+Y</span>
              </button>
              <div className="dropdown-sep" />
              <button className="dropdown-item" disabled={!hasSelection} onClick={() => run(onSplit)}>
                <span className="dropdown-item-left"><Scissors size={14} /> {S.split} di Playhead</span>
                <span className="dropdown-shortcut">S</span>
              </button>
              <button className="dropdown-item" disabled={!hasSelection} onClick={() => run(onDuplicate)}>
                <span className="dropdown-item-left"><Copy size={14} /> {S.duplicate}</span>
                <span className="dropdown-shortcut">Ctrl+D</span>
              </button>
              <button className="dropdown-item" disabled={!hasSelection} onClick={() => run(onDelete)}>
                <span className="dropdown-item-left"><Trash2 size={14} /> {S.delete} Layer</span>
                <span className="dropdown-shortcut">Del</span>
              </button>
            </div>
          )}
        </div>

        {/* Effect Menu */}
        <button className="menu-btn" onClick={onOpenEffects}>
          {S.menuEffect}
        </button>

        {/* View Menu */}
        <div className="menu-dropdown-wrap">
          <button
            className={`menu-btn ${openMenu === 'view' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
          >
            {S.menuView}
          </button>
          {openMenu === 'view' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={() => run(onResetView)}>
                <span className="dropdown-item-left">{S.resetView}</span>
                <span className="dropdown-shortcut">Ctrl+0</span>
              </button>
              <button className="dropdown-item" onClick={() => run(onToggleGuides)}>
                <span className="dropdown-item-left">{S.safeGuides}</span>
              </button>
            </div>
          )}
        </div>

        {/* Help Menu */}
        <div className="menu-dropdown-wrap">
          <button
            className={`menu-btn ${openMenu === 'help' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
          >
            {S.menuHelp}
          </button>
          {openMenu === 'help' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={() => run(onOpenShortcuts)}>
                <span className="dropdown-item-left"><Keyboard size={14} /> {S.shortcuts}</span>
              </button>
              <button className="dropdown-item" onClick={() => run(onOpenAbout)}>
                <span className="dropdown-item-left"><HelpCircle size={14} /> {t(lang, 'Tentang Gerak Studio', 'About Gerak Studio')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center Project Info */}
      <div className="topbar-center">
        <input
          className="project-name-input"
          value={project.name}
          onChange={(e) => onRename(e.target.value)}
          aria-label={t(lang, 'Nama proyek', 'Project name')}
        />
        <span className="project-meta-badge">
          {project.width}×{project.height} • {project.fps} FPS
        </span>
      </div>

      {/* Right Actions */}
      <div className="topbar-right">
        <span className="saved-indicator">
          <Check size={12} /> {savedLabel}
        </span>

        <button className="icon-btn" disabled={!canUndo} onClick={onUndo} title={`${S.undo} (Ctrl+Z)`}>
          <Undo2 size={15} />
        </button>
        <button className="icon-btn" disabled={!canRedo} onClick={onRedo} title={`${S.redo} (Ctrl+Y)`}>
          <Redo2 size={15} />
        </button>

        <button
          className="lang-toggle"
          onClick={onToggleLang}
          title={t(lang, 'Ganti Bahasa (ID / EN)', 'Switch Language (ID / EN)')}
        >
          <Globe size={12} />
          {lang === 'id' ? 'ID' : 'EN'}
        </button>

        <button className="btn btn-secondary btn-sm" onClick={onOpenEffects}>
          <Sparkles size={13} />
          {S.menuEffect}
        </button>

        <button className="btn btn-primary btn-sm" onClick={onExport} id="btn-export-top">
          <Download size={13} />
          {S.exportBtn}
        </button>
      </div>
    </header>
  );
};
