import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  ActiveKeyframeRef,
  AnimatableProperty,
  AppLanguage,
  EasingCurve,
  EffectInstance,
  FreehandPoint,
  InspectorTab,
  Layer,
  Project,
  ShapeKind,
  ToolMode,
} from './types/project';
import { createBaseLayerTransform, createBlankProject, createDemoProjects } from './data/demoProjects';
import { createEffectInstance } from './data/effectsCatalog';
import { LINEAR_EASING } from './data/easingPresets';
import {
  findKeyframeAtTime,
  getLayerAnimatedValue,
  getLayerBaseValue,
  sortKeyframes,
  updateLayerPropOrKeyframe,
  upsertKeyframe,
} from './engine/keyframeEngine';
import { syncMediaPlayback } from './engine/renderer';
import { exportProjectJSON } from './engine/exporter';
import { extractWaveformPeaks } from './engine/audioEngine';
import { deepClone, uid } from './utils/id';
import { LAYER_COLORS, t } from './i18n/translations';
import { TopMenuBar } from './components/TopMenuBar';
import { ToolRail } from './components/ToolRail';
import { CanvasViewport } from './components/CanvasViewport';
import { InspectorPanel } from './components/InspectorPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { GraphEditor } from './components/GraphEditor';
import {
  AboutModal,
  EffectsLibraryModal,
  ExportModal,
  NewProjectModal,
  ProjectsModal,
  ShortcutsModal,
} from './components/Modals';

const STORAGE_KEY = 'gerak_studio_projects_v1';

function loadInitialProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Project[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return createDemoProjects();
}

export function App() {
  const [projects, setProjects] = useState<Project[]>(loadInitialProjects);
  const [currentProjectId, setCurrentProjectId] = useState<string>(() => projects[0].id);
  const [lang, setLang] = useState<AppLanguage>('id');
  const [currentTime, setCurrentTime] = useState(1.2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopPlayback, setLoopPlayback] = useState(true);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(() => projects[0].layers[0]?.id ?? null);
  const [activeTool, setActiveTool] = useState<ToolMode>('select');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('transform');
  const [pxPerSecond, setPxPerSecond] = useState(140);
  const [viewZoom, setViewZoom] = useState(1);
  const [viewPanX, setViewPanX] = useState(0);
  const [viewPanY, setViewPanY] = useState(0);
  const [showGuides, setShowGuides] = useState(false);
  const [brushColor, setBrushColor] = useState('#00D4A8');
  const [brushWidth, setBrushWidth] = useState(10);

  // Undo / Redo stacks for current project
  const [undoStack, setUndoStack] = useState<Project[]>([]);
  const [redoStack, setRedoStack] = useState<Project[]>([]);

  // Graph editor & clipboard
  const [showGraphEditor, setShowGraphEditor] = useState(false);
  const [activeKeyframe, setActiveKeyframe] = useState<ActiveKeyframeRef | null>(null);
  const [copiedEffects, setCopiedEffects] = useState<EffectInstance[] | null>(null);
  const [copiedCurve, setCopiedCurve] = useState<EasingCurve | null>(null);

  // Modals & toast
  const [modal, setModal] = useState<null | 'effects' | 'new' | 'projects' | 'export' | 'shortcuts' | 'about'>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [savedLabel, setSavedLabel] = useState('Tersimpan');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const projFileInputRef = useRef<HTMLInputElement>(null);
  const mediaAcceptRef = useRef<string>('image/*,video/*,audio/*');
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const project = useMemo(
    () => projects.find((p) => p.id === currentProjectId) || projects[0],
    [projects, currentProjectId]
  );

  const selectedLayer = useMemo(
    () => project.layers.find((l) => l.id === selectedLayerId) || null,
    [project, selectedLayerId]
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  // Persist projects to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
        setSavedLabel(t(lang, 'Tersimpan', 'Saved'));
      } catch {
        // quota exceeded for large embedded media
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [projects, lang]);

  // Core project updater with optional undo history push
  const updateProject = useCallback(
    (updater: (p: Project) => Project, commitHistory = true) => {
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === currentProjectId);
        if (idx < 0) return prev;
        const current = prev[idx];
        const next = { ...updater(current), updatedAt: Date.now() };
        if (commitHistory) {
          setUndoStack((u) => [...u.slice(-40), deepClone(current)]);
          setRedoStack([]);
        }
        const copy = [...prev];
        copy[idx] = next;
        return copy;
      });
    },
    [currentProjectId]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const last = u[u.length - 1];
      setRedoStack((r) => [...r, deepClone(project)]);
      setProjects((prev) => prev.map((p) => (p.id === project.id ? last : p)));
      notify(t(lang, 'Perubahan diurungkan', 'Undone'));
      return u.slice(0, -1);
    });
  }, [project, lang, notify]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u, deepClone(project)]);
      setProjects((prev) => prev.map((p) => (p.id === project.id ? next : p)));
      notify(t(lang, 'Perubahan diulangi', 'Redone'));
      return r.slice(0, -1);
    });
  }, [project, lang, notify]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      syncMediaPlayback(project, currentTime, false);
      audioElsRef.current.forEach((a) => a.pause());
      return;
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime((prev) => {
        let next = prev + dt;
        if (next >= project.duration) {
          if (loopPlayback) {
            next = 0;
          } else {
            setIsPlaying(false);
            return project.duration;
          }
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, loopPlayback, project.duration]);

  // Sync video & audio elements to current time
  useEffect(() => {
    syncMediaPlayback(project, currentTime, isPlaying);

    for (const layer of project.layers) {
      if (layer.type !== 'audio' || !layer.mediaSrc) continue;
      let el = audioElsRef.current.get(layer.id);
      if (!el) {
        el = new Audio(layer.mediaSrc);
        audioElsRef.current.set(layer.id, el);
      }
      const active = layer.visible && currentTime >= layer.startTime && currentTime <= layer.endTime;
      el.volume = Math.max(0, Math.min(1, (layer.volume ?? 100) / 100));
      el.playbackRate = Math.max(0.25, Math.min(4, layer.speed || 1));
      if (!active || !isPlaying) {
        if (!el.paused) el.pause();
      } else {
        const target = Math.max(0, (currentTime - layer.startTime) * (layer.speed || 1));
        if (Math.abs(el.currentTime - target) > 0.2) el.currentTime = target;
        if (el.paused) el.play().catch(() => {});
      }
    }
  }, [project, currentTime, isPlaying]);

  // Layer actions
  const updateLayer = useCallback(
    (layerId: string, updater: (l: Layer) => Layer, commitHistory = true) => {
      updateProject(
        (p) => ({
          ...p,
          layers: p.layers.map((l) => (l.id === layerId ? updater(l) : l)),
        }),
        commitHistory
      );
    },
    [updateProject]
  );

  const addLayer = useCallback(
    (layer: Layer) => {
      updateProject((p) => ({ ...p, layers: [layer, ...p.layers] }), true);
      setSelectedLayerId(layer.id);
      setActiveTool('select');
    },
    [updateProject]
  );

  const handleAddShape = (kind: ShapeKind) => {
    const color = LAYER_COLORS[project.layers.length % LAYER_COLORS.length];
    const layer: Layer = {
      id: uid('shp'),
      name: t(lang, `Bentuk ${kind}`, `Shape ${kind}`),
      type: 'shape',
      shapeKind: kind,
      visible: true,
      locked: false,
      colorTag: color,
      startTime: 0,
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: kind === 'line' ? 360 : 240,
      height: kind === 'line' ? 12 : 240,
      cornerRadius: kind === 'roundedRect' ? 28 : 0,
      sides: kind === 'star' ? 5 : 6,
      innerRadius: 0.45,
      drawProgress: 100,
      transform: createBaseLayerTransform(0, 0),
      keyframes: {},
      effects: [],
      fill: {
        enabled: kind !== 'line' && kind !== 'ring',
        mode: 'solid',
        color,
        gradientColor2: '#38bdf8',
        gradientAngle: 45,
      },
      stroke: {
        enabled: kind === 'line' || kind === 'ring',
        color,
        width: kind === 'ring' ? 10 : 6,
        dashed: false,
      },
      shadow: { enabled: false, color: '#000000', blur: 18, offsetX: 0, offsetY: 8 },
    };
    addLayer(layer);
    setInspectorTab('style');
  };

  const handleAddText = () => {
    const layer: Layer = {
      id: uid('txt'),
      name: t(lang, 'Teks Baru', 'New Text'),
      type: 'text',
      visible: true,
      locked: false,
      colorTag: '#00D4A8',
      startTime: Math.max(0, Math.min(currentTime, project.duration - 0.5)),
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: 640,
      height: 120,
      text: t(lang, 'TEKS KEREN', 'HELLO WORLD'),
      fontFamily: 'Poppins',
      fontSize: 80,
      fontWeight: '700',
      fontStyle: 'normal',
      textAlign: 'center',
      letterSpacing: 3,
      lineHeight: 1.15,
      textAnim: { type: 'none', progress: 100, spread: 0.35, speed: 1 },
      transform: createBaseLayerTransform(0, 0),
      keyframes: {},
      effects: [],
      fill: { enabled: true, mode: 'solid', color: '#FFFFFF', gradientColor2: '#00D4A8', gradientAngle: 90 },
      stroke: { enabled: false, color: '#00D4A8', width: 3, dashed: false },
      shadow: { enabled: true, color: '#000000', blur: 18, offsetX: 0, offsetY: 6 },
    };
    addLayer(layer);
    setInspectorTab('style');
  };

  const handleAddNull = () => {
    addLayer({
      id: uid('null'),
      name: t(lang, 'Objek Null (Induk)', 'Null Object'),
      type: 'null',
      visible: true,
      locked: false,
      colorTag: '#94A3B8',
      startTime: 0,
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: 120,
      height: 120,
      transform: createBaseLayerTransform(0, 0),
      keyframes: {},
      effects: [],
      fill: { enabled: false, mode: 'solid', color: '#fff', gradientColor2: '#fff', gradientAngle: 0 },
      stroke: { enabled: false, color: '#fff', width: 1, dashed: false },
      shadow: { enabled: false, color: '#000', blur: 0, offsetX: 0, offsetY: 0 },
    });
    notify(t(lang, 'Objek Null ditambahkan — pilih sebagai Parent layer lain!', 'Null Object added!'));
  };

  const handleAddCamera = () => {
    addLayer({
      id: uid('cam'),
      name: t(lang, 'Kamera Utama', 'Main Camera'),
      type: 'camera',
      visible: true,
      locked: false,
      colorTag: '#38BDF8',
      startTime: 0,
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: project.width,
      height: project.height,
      transform: createBaseLayerTransform(0, 0),
      keyframes: {},
      effects: [],
      fill: { enabled: false, mode: 'solid', color: '#fff', gradientColor2: '#fff', gradientAngle: 0 },
      stroke: { enabled: false, color: '#fff', width: 1, dashed: false },
      shadow: { enabled: false, color: '#000', blur: 0, offsetX: 0, offsetY: 0 },
    });
    notify(t(lang, 'Layer Kamera aktif — geser/skala untuk menggerakkan kamera!', 'Camera layer added!'));
  };

  const handleAddAdjustment = () => {
    addLayer({
      id: uid('adj'),
      name: t(lang, 'Layer Penyesuaian', 'Adjustment Layer'),
      type: 'adjustment',
      visible: true,
      locked: false,
      colorTag: '#F59E0B',
      startTime: 0,
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: project.width,
      height: project.height,
      transform: createBaseLayerTransform(0, 0),
      keyframes: {},
      effects: [createEffectInstance('vignette')!],
      fill: { enabled: false, mode: 'solid', color: '#fff', gradientColor2: '#fff', gradientAngle: 0 },
      stroke: { enabled: false, color: '#fff', width: 1, dashed: false },
      shadow: { enabled: false, color: '#000', blur: 0, offsetX: 0, offsetY: 0 },
    });
    setInspectorTab('effects');
    notify(t(lang, 'Layer Penyesuaian ditambahkan — tambahkan efek untuk mempengaruhi layer di bawahnya.', 'Adjustment layer added!'));
  };

  const handleFinishFreehand = (points: FreehandPoint[]) => {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const relPoints = points.map((p) => ({ x: p.x - cx, y: p.y - cy }));

    addLayer({
      id: uid('drw'),
      name: t(lang, 'Gambar Kuas', 'Brush Stroke'),
      type: 'freehand',
      visible: true,
      locked: false,
      colorTag: brushColor,
      startTime: 0,
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: Math.max(40, maxX - minX + brushWidth * 2),
      height: Math.max(40, maxY - minY + brushWidth * 2),
      drawProgress: 100,
      points: relPoints,
      brushWidth,
      transform: createBaseLayerTransform(Math.round(cx), Math.round(cy)),
      keyframes: {},
      effects: [],
      fill: { enabled: false, mode: 'solid', color: brushColor, gradientColor2: brushColor, gradientAngle: 0 },
      stroke: { enabled: true, color: brushColor, width: brushWidth, dashed: false },
      shadow: { enabled: false, color: '#000', blur: 0, offsetX: 0, offsetY: 0 },
    });
  };

  const handleFinishVector = (points: FreehandPoint[], closed: boolean) => {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    addLayer({
      id: uid('vec'),
      name: t(lang, 'Bentuk Vektor', 'Vector Shape'),
      type: 'vector',
      visible: true,
      locked: false,
      colorTag: '#2DD4BF',
      startTime: 0,
      endTime: project.duration,
      speed: 1,
      flipX: false,
      flipY: false,
      parentId: null,
      blendMode: 'source-over',
      maskMode: 'none',
      width: Math.max(60, Math.max(...xs) - Math.min(...xs)),
      height: Math.max(60, Math.max(...ys) - Math.min(...ys)),
      vectorNodes: points.map((p) => ({ x: p.x - cx, y: p.y - cy })),
      vectorClosed: closed,
      transform: createBaseLayerTransform(Math.round(cx), Math.round(cy)),
      keyframes: {},
      effects: [],
      fill: { enabled: closed, mode: 'solid', color: '#00D4A8', gradientColor2: '#38bdf8', gradientAngle: 45 },
      stroke: { enabled: true, color: '#ffffff', width: 4, dashed: false },
      shadow: { enabled: false, color: '#000', blur: 0, offsetX: 0, offsetY: 0 },
    });
  };

  const handleSplit = useCallback(() => {
    if (!selectedLayer) return;
    if (currentTime <= selectedLayer.startTime + 0.1 || currentTime >= selectedLayer.endTime - 0.1) {
      notify(t(lang, 'Pindahkan playhead ke tengah klip untuk memotong.', 'Move playhead inside the clip to split.'));
      return;
    }
    const second: Layer = {
      ...deepClone(selectedLayer),
      id: uid('lyr'),
      name: `${selectedLayer.name} (2)`,
      startTime: Math.round(currentTime * 100) / 100,
    };
    updateProject((p) => {
      const idx = p.layers.findIndex((l) => l.id === selectedLayer.id);
      const next = [...p.layers];
      next[idx] = { ...next[idx], endTime: Math.round(currentTime * 100) / 100 };
      next.splice(idx, 0, second);
      return { ...p, layers: next };
    });
    setSelectedLayerId(second.id);
    notify(t(lang, 'Layer berhasil dipotong!', 'Layer split!'));
  }, [selectedLayer, currentTime, updateProject, lang, notify]);

  const handleDuplicate = useCallback(() => {
    if (!selectedLayer) return;
    const copy: Layer = {
      ...deepClone(selectedLayer),
      id: uid('dup'),
      name: `${selectedLayer.name} (${t(lang, 'Salinan', 'Copy')})`,
      transform: { ...selectedLayer.transform, x: selectedLayer.transform.x + 24, y: selectedLayer.transform.y + 24 },
    };
    updateProject((p) => {
      const idx = p.layers.findIndex((l) => l.id === selectedLayer.id);
      const next = [...p.layers];
      next.splice(idx, 0, copy);
      return { ...p, layers: next };
    });
    setSelectedLayerId(copy.id);
    notify(t(lang, 'Layer diduplikat!', 'Layer duplicated!'));
  }, [selectedLayer, updateProject, lang, notify]);

  const handleDelete = useCallback(() => {
    if (!selectedLayer) return;
    updateProject((p) => ({
      ...p,
      layers: p.layers.filter((l) => l.id !== selectedLayer.id),
    }));
    setSelectedLayerId(null);
    notify(t(lang, 'Layer dihapus', 'Layer deleted'));
  }, [selectedLayer, updateProject, lang, notify]);

  const handleAddMarker = useCallback(() => {
    const id = uid('mk');
    updateProject((p) => ({
      ...p,
      markers: [
        ...p.markers,
        { id, time: Math.round(currentTime * 100) / 100, label: `Beat ${p.markers.length + 1}`, color: '#f97316' },
      ],
    }));
    notify(t(lang, `Penanda Beat ditambahkan pada ${currentTime.toFixed(2)}d`, `Marker added at ${currentTime.toFixed(2)}s`));
  }, [currentTime, updateProject, lang, notify]);

  const handleMoveLayerOrder = (id: string, dir: 'up' | 'down') => {
    updateProject((p) => {
      const idx = p.layers.findIndex((l) => l.id === id);
      if (idx < 0) return p;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= p.layers.length) return p;
      const next = [...p.layers];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...p, layers: next };
    });
  };

  // Property & Keyframe updates
  const handlePropChange = (layerId: string, prop: AnimatableProperty, value: number) => {
    updateLayer(layerId, (l) => updateLayerPropOrKeyframe(l, prop, value, currentTime), false);
  };

  const handleToggleKeyframe = (layerId: string, prop: AnimatableProperty) => {
    updateLayer(layerId, (l) => {
      const list = l.keyframes[prop] || [];
      const at = findKeyframeAtTime(list, currentTime);
      let nextList;
      if (at) {
        nextList = list.filter((k) => k.id !== at.id);
      } else {
        const val = list.length > 0 ? getLayerAnimatedValue(l, prop, currentTime) : getLayerBaseValue(l, prop);
        nextList = upsertKeyframe(list, currentTime, val);
        const created = findKeyframeAtTime(nextList, currentTime);
        if (created) setActiveKeyframe({ layerId, propKey: prop, keyframeId: created.id });
      }
      return { ...l, keyframes: { ...l.keyframes, [prop]: nextList } };
    });
  };

  const handleToggleEffectKeyframe = (layerId: string, fxId: string, paramKey: string) => {
    updateLayer(layerId, (l) => ({
      ...l,
      effects: l.effects.map((fx) => {
        if (fx.id !== fxId) return fx;
        const list = fx.keyframes[paramKey] || [];
        const at = findKeyframeAtTime(list, currentTime);
        if (at) {
          return { ...fx, keyframes: { ...fx.keyframes, [paramKey]: list.filter((k) => k.id !== at.id) } };
        }
        const val = Number(fx.params[paramKey] ?? 0);
        const nextList = upsertKeyframe(list, currentTime, val);
        const created = findKeyframeAtTime(nextList, currentTime);
        if (created) setActiveKeyframe({ layerId, propKey: `fx:${fxId}:${paramKey}`, keyframeId: created.id });
        return { ...fx, keyframes: { ...fx.keyframes, [paramKey]: nextList } };
      }),
    }));
  };

  const handleUpdateEffectParam = (
    layerId: string,
    fxId: string,
    paramKey: string,
    value: number | string | boolean
  ) => {
    updateLayer(
      layerId,
      (l) => ({
        ...l,
        effects: l.effects.map((fx) => {
          if (fx.id !== fxId) return fx;
          const nextParams = { ...fx.params, [paramKey]: value };
          const existingKfs = fx.keyframes[paramKey];
          let nextKfs = fx.keyframes;
          if (typeof value === 'number' && existingKfs && existingKfs.length > 0) {
            nextKfs = { ...fx.keyframes, [paramKey]: upsertKeyframe(existingKfs, currentTime, value) };
          }
          return { ...fx, params: nextParams, keyframes: nextKfs };
        }),
      }),
      false
    );
  };

  const handleCanvasTransform = (
    layerId: string,
    patch: Partial<Record<'x' | 'y' | 'rotation' | 'scaleX' | 'scaleY' | 'anchorX' | 'anchorY', number>>,
    commitHistory: boolean
  ) => {
    if (Object.keys(patch).length === 0 && commitHistory) {
      updateProject((p) => p, true);
      return;
    }
    updateLayer(
      layerId,
      (l) => {
        let next = l;
        for (const [k, v] of Object.entries(patch)) {
          if (typeof v === 'number') {
            next = updateLayerPropOrKeyframe(next, k as AnimatableProperty, v, currentTime);
          }
        }
        return next;
      },
      commitHistory
    );
  };

  const handleMoveKeyframe = (layerId: string, propKey: string, kfId: string, newTime: number) => {
    updateLayer(
      layerId,
      (l) => {
        if (propKey.startsWith('fx:')) {
          const [, fxId, paramKey] = propKey.split(':');
          return {
            ...l,
            effects: l.effects.map((fx) =>
              fx.id !== fxId
                ? fx
                : {
                    ...fx,
                    keyframes: {
                      ...fx.keyframes,
                      [paramKey]: sortKeyframes(
                        (fx.keyframes[paramKey] || []).map((k) =>
                          k.id === kfId ? { ...k, time: newTime } : k
                        )
                      ),
                    },
                  }
            ),
          };
        }
        const prop = propKey as AnimatableProperty;
        return {
          ...l,
          keyframes: {
            ...l.keyframes,
            [prop]: sortKeyframes(
              (l.keyframes[prop] || []).map((k) => (k.id === kfId ? { ...k, time: newTime } : k))
            ),
          },
        };
      },
      false
    );
  };

  // Resolve active curve for Graph Editor
  const activeCurveInfo = useMemo<{
    curve: EasingCurve;
    label: string;
    layerId: string;
    propKey: string;
    kfId: string;
  } | null>(() => {
    const tryLayer = selectedLayer;
    if (activeKeyframe) {
      const l = project.layers.find((ly) => ly.id === activeKeyframe.layerId);
      if (l) {
        if (activeKeyframe.propKey.startsWith('fx:')) {
          const [, fxId, paramKey] = activeKeyframe.propKey.split(':');
          const fx = l.effects.find((f) => f.id === fxId);
          const kf = fx?.keyframes[paramKey]?.find((k) => k.id === activeKeyframe.keyframeId);
          if (kf) return { curve: kf.easing || LINEAR_EASING, label: `${l.name} • ${paramKey}`, layerId: l.id, propKey: activeKeyframe.propKey, kfId: kf.id };
        } else {
          const prop = activeKeyframe.propKey as AnimatableProperty;
          const kf = l.keyframes[prop]?.find((k) => k.id === activeKeyframe.keyframeId);
          if (kf) return { curve: kf.easing || LINEAR_EASING, label: `${l.name} • ${prop}`, layerId: l.id, propKey: activeKeyframe.propKey, kfId: kf.id };
        }
      }
    }
    if (tryLayer) {
      for (const [prop, list] of Object.entries(tryLayer.keyframes)) {
        if (list && list.length > 0) {
          return {
            curve: list[0].easing || LINEAR_EASING,
            label: `${tryLayer.name} • ${prop}`,
            layerId: tryLayer.id,
            propKey: prop,
            kfId: list[0].id,
          };
        }
      }
    }
    return null;
  }, [activeKeyframe, selectedLayer, project.layers]);

  const applyCurveToActive = (curve: EasingCurve) => {
    if (!activeCurveInfo) return;
    const { layerId, propKey, kfId } = activeCurveInfo;
    updateLayer(layerId, (l) => {
      if (propKey.startsWith('fx:')) {
        const [, fxId, paramKey] = propKey.split(':');
        return {
          ...l,
          effects: l.effects.map((fx) =>
            fx.id !== fxId
              ? fx
              : {
                  ...fx,
                  keyframes: {
                    ...fx.keyframes,
                    [paramKey]: (fx.keyframes[paramKey] || []).map((k) =>
                      k.id === kfId ? { ...k, easing: curve } : k
                    ),
                  },
                }
          ),
        };
      }
      const prop = propKey as AnimatableProperty;
      return {
        ...l,
        keyframes: {
          ...l.keyframes,
          [prop]: (l.keyframes[prop] || []).map((k) => (k.id === kfId ? { ...k, easing: curve } : k)),
        },
      };
    });
  };

  // File import (Media: image, video, audio)
  const triggerMediaImport = (accept = 'image/*,video/*,audio/*') => {
    mediaAcceptRef.current = accept;
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };

  const handleMediaFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const url = URL.createObjectURL(file);
    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, (project.width * 0.7) / img.naturalWidth, (project.height * 0.7) / img.naturalHeight);
        addLayer({
          id: uid('img'),
          name: file.name.replace(/\.[^.]+$/, ''),
          type: 'image',
          visible: true,
          locked: false,
          colorTag: '#38BDF8',
          startTime: 0,
          endTime: project.duration,
          speed: 1,
          flipX: false,
          flipY: false,
          parentId: null,
          blendMode: 'source-over',
          maskMode: 'none',
          width: Math.round(img.naturalWidth * scale),
          height: Math.round(img.naturalHeight * scale),
          mediaSrc: url,
          mediaName: file.name,
          transform: createBaseLayerTransform(0, 0),
          keyframes: {},
          effects: [],
          fill: { enabled: false, mode: 'solid', color: '#fff', gradientColor2: '#fff', gradientAngle: 0 },
          stroke: { enabled: false, color: '#fff', width: 2, dashed: false },
          shadow: { enabled: false, color: '#000', blur: 10, offsetX: 0, offsetY: 4 },
        });
        notify(t(lang, `Gambar "${file.name}" ditambahkan!`, `Image "${file.name}" added!`));
      };
      img.src = url;
    } else if (file.type.startsWith('video/')) {
      const vid = document.createElement('video');
      vid.onloadedmetadata = () => {
        const scale = Math.min(1, project.width / vid.videoWidth, project.height / vid.videoHeight);
        addLayer({
          id: uid('vid'),
          name: file.name.replace(/\.[^.]+$/, ''),
          type: 'video',
          visible: true,
          locked: false,
          colorTag: '#FB7185',
          startTime: 0,
          endTime: Math.min(project.duration, vid.duration || project.duration),
          speed: 1,
          flipX: false,
          flipY: false,
          parentId: null,
          blendMode: 'source-over',
          maskMode: 'none',
          width: Math.round(vid.videoWidth * scale),
          height: Math.round(vid.videoHeight * scale),
          mediaSrc: url,
          mediaName: file.name,
          mediaDuration: vid.duration,
          volume: 100,
          transform: createBaseLayerTransform(0, 0),
          keyframes: {},
          effects: [],
          fill: { enabled: false, mode: 'solid', color: '#fff', gradientColor2: '#fff', gradientAngle: 0 },
          stroke: { enabled: false, color: '#fff', width: 2, dashed: false },
          shadow: { enabled: false, color: '#000', blur: 10, offsetX: 0, offsetY: 4 },
        });
        notify(t(lang, `Video "${file.name}" ditambahkan!`, `Video "${file.name}" added!`));
      };
      vid.src = url;
    } else if (file.type.startsWith('audio/')) {
      const buf = await file.arrayBuffer();
      const { peaks, duration } = await extractWaveformPeaks(buf, 110);
      addLayer({
        id: uid('aud'),
        name: file.name.replace(/\.[^.]+$/, ''),
        type: 'audio',
        visible: true,
        locked: false,
        colorTag: '#A3E635',
        startTime: 0,
        endTime: Math.min(project.duration, duration || project.duration),
        speed: 1,
        flipX: false,
        flipY: false,
        parentId: null,
        blendMode: 'source-over',
        maskMode: 'none',
        width: 100,
        height: 40,
        mediaSrc: url,
        mediaName: file.name,
        mediaDuration: duration,
        volume: 100,
        waveformPeaks: peaks,
        transform: createBaseLayerTransform(0, 0),
        keyframes: {},
        effects: [],
        fill: { enabled: false, mode: 'solid', color: '#fff', gradientColor2: '#fff', gradientAngle: 0 },
        stroke: { enabled: false, color: '#fff', width: 1, dashed: false },
        shadow: { enabled: false, color: '#000', blur: 0, offsetX: 0, offsetY: 0 },
      });
      notify(t(lang, `Audio "${file.name}" ditambahkan dengan waveform!`, `Audio "${file.name}" added!`));
    }
  };

  const handleImportProjectFile = async () => {
    if (window.gerakDesktop?.isDesktop) {
      const res = await window.gerakDesktop.openProjectFile();
      if (!res) return;
      try {
        const parsed = JSON.parse(res.content) as Project;
        const imported = { ...parsed, id: uid('proj') };
        setProjects((prev) => [imported, ...prev]);
        setCurrentProjectId(imported.id);
        setSelectedLayerId(imported.layers[0]?.id ?? null);
        notify(t(lang, `Proyek "${imported.name}" dibuka!`, `Opened "${imported.name}"`));
      } catch {
        notify(t(lang, 'Format file proyek tidak valid.', 'Invalid project file.'));
      }
      return;
    }
    projFileInputRef.current?.click();
  };

  const handleProjFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Project;
      const imported = { ...parsed, id: uid('proj') };
      setProjects((prev) => [imported, ...prev]);
      setCurrentProjectId(imported.id);
      setSelectedLayerId(imported.layers[0]?.id ?? null);
      notify(t(lang, `Proyek "${imported.name}" dimuat!`, `Loaded "${imported.name}"`));
    } catch {
      notify(t(lang, 'Gagal membaca file proyek (.gerak).', 'Failed to read project file.'));
    }
  };

  const handleSaveProjectFile = useCallback(async () => {
    await exportProjectJSON(project);
    notify(t(lang, 'File proyek (.gerak) tersimpan!', 'Project saved!'));
  }, [project, lang, notify]);

  const handleAddEffect = (defId: string) => {
    if (!selectedLayer) {
      notify(t(lang, 'Pilih layer terlebih dahulu!', 'Select a layer first!'));
      return;
    }
    const inst = createEffectInstance(defId);
    if (!inst) return;
    updateLayer(selectedLayer.id, (l) => ({ ...l, effects: [...l.effects, inst] }));
    setInspectorTab('effects');
    notify(t(lang, 'Efek ditambahkan!', 'Effect added!'));
  };

  const stepFrame = useCallback(
    (deltaFrames: number) => {
      const step = 1 / project.fps;
      setCurrentTime((prev) => Math.max(0, Math.min(project.duration, prev + deltaFrames * step)));
    },
    [project.fps, project.duration]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const mod = e.ctrlKey || e.metaKey;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProjectFile();
      } else if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setModal('export');
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicate();
      } else if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setModal('new');
      } else if ((mod && e.key.toLowerCase() === 'b') || (!mod && e.key.toLowerCase() === 's')) {
        e.preventDefault();
        handleSplit();
      } else if (mod && e.key === '0') {
        e.preventDefault();
        setViewZoom(1);
        setViewPanX(0);
        setViewPanY(0);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedLayerId) handleDelete();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepFrame(e.shiftKey ? -10 : -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepFrame(e.shiftKey ? 10 : 1);
      } else if (e.key === 'Home') {
        setCurrentTime(0);
      } else if (e.key === 'End') {
        setCurrentTime(project.duration);
      } else if (!mod && e.key.toLowerCase() === 'm') {
        handleAddMarker();
      } else if (!mod && e.key.toLowerCase() === 'v') {
        setActiveTool('select');
      } else if (!mod && e.key.toLowerCase() === 'h') {
        setActiveTool('pan');
      } else if (!mod && e.key.toLowerCase() === 'p') {
        setActiveTool('freehand');
      } else if (!mod && e.key.toLowerCase() === 'b') {
        setActiveTool('vector');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleSaveProjectFile,
    handleDuplicate,
    handleSplit,
    handleDelete,
    handleAddMarker,
    stepFrame,
    selectedLayerId,
    project.duration,
  ]);

  // Native Electron menu bar actions
  useEffect(() => {
    if (!window.gerakDesktop?.onMenuAction) return;
    return window.gerakDesktop.onMenuAction((action) => {
      switch (action) {
        case 'new-project': setModal('new'); break;
        case 'open-project': handleImportProjectFile(); break;
        case 'save-project': handleSaveProjectFile(); break;
        case 'import-media': triggerMediaImport(); break;
        case 'export': setModal('export'); break;
        case 'undo': handleUndo(); break;
        case 'redo': handleRedo(); break;
        case 'duplicate': handleDuplicate(); break;
        case 'split': handleSplit(); break;
        case 'delete': handleDelete(); break;
        case 'shortcuts': setModal('shortcuts'); break;
      }
    });
  }, [handleSaveProjectFile, handleUndo, handleRedo, handleDuplicate, handleSplit, handleDelete]);

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={handleMediaFileChange}
      />
      <input
        ref={projFileInputRef}
        type="file"
        accept=".gerak,.json"
        style={{ display: 'none' }}
        onChange={handleProjFileChange}
      />

      <TopMenuBar
        project={project}
        lang={lang}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        hasSelection={!!selectedLayer}
        savedLabel={savedLabel}
        onRename={(name) => updateProject((p) => ({ ...p, name }), false)}
        onToggleLang={() => setLang((l) => (l === 'id' ? 'en' : 'id'))}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNewProject={() => setModal('new')}
        onOpenProjects={() => setModal('projects')}
        onSaveProject={handleSaveProjectFile}
        onImportProjectFile={handleImportProjectFile}
        onImportMedia={() => triggerMediaImport()}
        onExport={() => setModal('export')}
        onSplit={handleSplit}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onOpenEffects={() => {
          if (!selectedLayer) {
            notify(t(lang, 'Pilih layer terlebih dahulu untuk menambah efek.', 'Select a layer first.'));
          } else {
            setModal('effects');
          }
        }}
        onToggleGuides={() => setShowGuides((g) => !g)}
        onResetView={() => {
          setViewZoom(1);
          setViewPanX(0);
          setViewPanY(0);
        }}
        onOpenShortcuts={() => setModal('shortcuts')}
        onOpenAbout={() => setModal('about')}
      />

      <div className="workspace-row">
        <ToolRail
          lang={lang}
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          onAddShape={handleAddShape}
          onAddText={handleAddText}
          onAddNull={handleAddNull}
          onAddCamera={handleAddCamera}
          onAddAdjustment={handleAddAdjustment}
          onImportMedia={triggerMediaImport}
        />

        <CanvasViewport
          project={project}
          lang={lang}
          currentTime={currentTime}
          isPlaying={isPlaying}
          loopPlayback={loopPlayback}
          selectedLayerId={selectedLayerId}
          activeTool={activeTool}
          viewZoom={viewZoom}
          viewPanX={viewPanX}
          viewPanY={viewPanY}
          showGuides={showGuides}
          brushColor={brushColor}
          brushWidth={brushWidth}
          onChangeBrushColor={setBrushColor}
          onChangeBrushWidth={setBrushWidth}
          onSelectLayer={setSelectedLayerId}
          onChangeView={(z, px, py) => {
            setViewZoom(z);
            setViewPanX(px);
            setViewPanY(py);
          }}
          onResetView={() => {
            setViewZoom(1);
            setViewPanX(0);
            setViewPanY(0);
          }}
          onToggleGuides={() => setShowGuides((g) => !g)}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onToggleLoop={() => setLoopPlayback((l) => !l)}
          onSeek={(tm) => setCurrentTime(Math.max(0, Math.min(project.duration, tm)))}
          onStepFrame={stepFrame}
          onTransformChange={handleCanvasTransform}
          onFinishFreehand={handleFinishFreehand}
          onFinishVector={handleFinishVector}
        />

        <InspectorPanel
          project={project}
          layer={selectedLayer}
          lang={lang}
          tab={inspectorTab}
          currentTime={currentTime}
          hasCopiedEffects={!!copiedEffects && copiedEffects.length > 0}
          onChangeTab={setInspectorTab}
          onUpdateLayer={updateLayer}
          onPropChange={handlePropChange}
          onToggleKeyframe={handleToggleKeyframe}
          onToggleEffectKeyframe={handleToggleEffectKeyframe}
          onUpdateEffectParam={handleUpdateEffectParam}
          onOpenEffectsLibrary={() => setModal('effects')}
          onCopyEffects={() => {
            if (!selectedLayer) return;
            setCopiedEffects(deepClone(selectedLayer.effects));
            notify(t(lang, 'Semua efek layer disalin!', 'Effects copied!'));
          }}
          onPasteEffects={() => {
            if (!selectedLayer || !copiedEffects) return;
            const cloned = copiedEffects.map((fx) => ({ ...deepClone(fx), id: uid('fx') }));
            updateLayer(selectedLayer.id, (l) => ({ ...l, effects: [...l.effects, ...cloned] }));
            notify(t(lang, 'Efek berhasil ditempel!', 'Effects pasted!'));
          }}
          onOpenGraphEditor={() => setShowGraphEditor(true)}
          onSeek={(tm) => setCurrentTime(tm)}
        />
      </div>

      <TimelinePanel
        project={project}
        lang={lang}
        currentTime={currentTime}
        selectedLayerId={selectedLayerId}
        activeKeyframe={activeKeyframe}
        pxPerSecond={pxPerSecond}
        onChangeZoom={setPxPerSecond}
        onSeek={(tm) => setCurrentTime(Math.max(0, Math.min(project.duration, tm)))}
        onSelectLayer={setSelectedLayerId}
        onToggleVisible={(id) => updateLayer(id, (l) => ({ ...l, visible: !l.visible }))}
        onToggleLock={(id) => updateLayer(id, (l) => ({ ...l, locked: !l.locked }))}
        onToggleSolo={(id) => updateLayer(id, (l) => ({ ...l, solo: !l.solo }))}
        onMoveLayerOrder={handleMoveLayerOrder}
        onSplit={handleSplit}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onAddMarker={handleAddMarker}
        onRemoveMarker={(id) =>
          updateProject((p) => ({ ...p, markers: p.markers.filter((m) => m.id !== id) }))
        }
        onOpenGraphEditor={() => setShowGraphEditor((s) => !s)}
        onUpdateClipTiming={(id, start, end, commit) =>
          updateLayer(id, (l) => ({ ...l, startTime: start, endTime: end }), commit)
        }
        onSelectKeyframe={(ref) => setActiveKeyframe(ref)}
        onMoveKeyframe={handleMoveKeyframe}
        onChangeDuration={(dur) => updateProject((p) => ({ ...p, duration: dur }), false)}
      />

      {/* Graph Editor Floating Drawer */}
      {showGraphEditor && (
        <GraphEditor
          lang={lang}
          curve={activeCurveInfo?.curve || LINEAR_EASING}
          label={
            activeCurveInfo?.label ||
            t(lang, 'Pilih keyframe terlebih dahulu', 'Select a keyframe first')
          }
          hasCopiedCurve={!!copiedCurve}
          onChangeCurve={(c) => {
            if (activeCurveInfo) applyCurveToActive(c);
            else notify(t(lang, 'Tambahkan keyframe lalu pilih titik berlian di timeline.', 'Add & select a keyframe first.'));
          }}
          onCopyCurve={() => {
            if (!activeCurveInfo) return;
            setCopiedCurve(deepClone(activeCurveInfo.curve));
            notify(t(lang, 'Kurva easing disalin!', 'Curve copied!'));
          }}
          onPasteCurve={() => {
            if (!activeCurveInfo || !copiedCurve) return;
            applyCurveToActive(deepClone(copiedCurve));
            notify(t(lang, 'Kurva easing ditempel!', 'Curve pasted!'));
          }}
          onClose={() => setShowGraphEditor(false)}
        />
      )}

      {/* Modals */}
      {modal === 'effects' && (
        <EffectsLibraryModal
          lang={lang}
          onAddEffect={handleAddEffect}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'new' && (
        <NewProjectModal
          lang={lang}
          onCreate={(cfg) => {
            const p = createBlankProject(
              cfg.name,
              cfg.width,
              cfg.height,
              cfg.fps,
              cfg.duration,
              cfg.backgroundMode,
              cfg.backgroundColor
            );
            setProjects((prev) => [p, ...prev]);
            setCurrentProjectId(p.id);
            setSelectedLayerId(null);
            setCurrentTime(0);
            setUndoStack([]);
            setRedoStack([]);
            notify(t(lang, `Proyek "${p.name}" dibuat!`, `Project "${p.name}" created!`));
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'projects' && (
        <ProjectsModal
          lang={lang}
          projects={projects}
          currentId={project.id}
          onSelect={(id) => {
            setCurrentProjectId(id);
            const target = projects.find((p) => p.id === id);
            setSelectedLayerId(target?.layers[0]?.id ?? null);
            setCurrentTime(0);
            setIsPlaying(false);
          }}
          onDelete={(id) => {
            setProjects((prev) => {
              const filtered = prev.filter((p) => p.id !== id);
              if (id === currentProjectId && filtered[0]) {
                setCurrentProjectId(filtered[0].id);
              }
              return filtered;
            });
          }}
          onNew={() => setModal('new')}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'export' && (
        <ExportModal
          lang={lang}
          project={project}
          currentTime={currentTime}
          onNotify={notify}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'shortcuts' && (
        <ShortcutsModal lang={lang} onClose={() => setModal(null)} />
      )}
      {modal === 'about' && (
        <AboutModal lang={lang} onClose={() => setModal(null)} />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="toast-banner">
          <CheckCircle2 size={15} color="var(--accent)" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
