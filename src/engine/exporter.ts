import type { Project } from '../types/project';
import { renderProjectToCanvas } from './renderer';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCurrentFramePNG(project: Project, time: number) {
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  renderProjectToCanvas(canvas, project, time, true);
  canvas.toBlob((blob) => {
    if (blob) {
      const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadBlob(blob, `${safeName}-frame.png`);
    }
  }, 'image/png');
}

export function exportProjectJSON(project: Project) {
  const content = JSON.stringify(project, null, 2);
  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'proyek';
  if (window.gerakDesktop?.isDesktop) {
    return window.gerakDesktop.saveProjectFile(`${safeName}.gerak`, content);
  }
  const blob = new Blob([content], { type: 'application/json' });
  downloadBlob(blob, `${safeName}.gerak`);
  return Promise.resolve({ saved: true });
}

export async function exportProjectWebM(
  project: Project,
  options: { fps: number; bitrateMbps: number; scale: number },
  onProgress: (pct: number, statusText: string) => void
): Promise<boolean> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Browser ini tidak mendukung MediaRecorder untuk ekspor video.');
  }

  const outW = Math.max(160, Math.round(project.width * options.scale));
  const outH = Math.max(160, Math.round(project.height * options.scale));
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const compCanvas = document.createElement('canvas');
  compCanvas.width = project.width;
  compCanvas.height = project.height;
  const ctx = canvas.getContext('2d')!;

  const mimeTypes = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const chosenMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

  const stream = canvas.captureStream(options.fps);
  const recorder = new MediaRecorder(stream, {
    ...(chosenMime ? { mimeType: chosenMime } : {}),
    videoBitsPerSecond: options.bitrateMbps * 1_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = (ev) => reject(ev);
  });

  recorder.start();

  const totalFrames = Math.max(1, Math.ceil(project.duration * options.fps));
  const frameIntervalMs = 1000 / options.fps;

  for (let i = 0; i <= totalFrames; i++) {
    const t = Math.min(project.duration, i / options.fps);
    renderProjectToCanvas(compCanvas, project, t, true);
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(compCanvas, 0, 0, outW, outH);
    const pct = Math.min(100, Math.round((i / totalFrames) * 100));
    onProgress(pct, `Merender bingkai ${i}/${totalFrames} (${t.toFixed(2)} dtk)...`);
    await new Promise((r) => setTimeout(r, Math.max(8, frameIntervalMs * 0.45)));
  }

  recorder.stop();
  await done;

  const blob = new Blob(chunks, { type: chosenMime || 'video/webm' });
  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'video';
  downloadBlob(blob, `${safeName}.webm`);
  return true;
}
