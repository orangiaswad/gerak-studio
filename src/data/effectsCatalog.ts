import type { EffectCategory, EffectDefinition, EffectInstance } from '../types/project';
import { uid } from '../utils/id';

export const EFFECT_CATEGORIES: { id: EffectCategory | 'all'; labelId: string; labelEn: string }[] = [
  { id: 'all', labelId: 'Semua', labelEn: 'All' },
  { id: 'color', labelId: 'Warna & Cahaya', labelEn: 'Color & Light' },
  { id: 'blur', labelId: 'Buram', labelEn: 'Blur' },
  { id: 'distortion', labelId: 'Distorsi / Warp', labelEn: 'Distortion / Warp' },
  { id: 'edge', labelId: 'Tepi & Cahaya', labelEn: 'Edge & Glow' },
  { id: 'stylize', labelId: 'Gaya & Tekstur', labelEn: 'Stylize' },
  { id: 'drawing', labelId: 'Menggambar', labelEn: 'Drawing' },
];

export const EFFECTS_CATALOG: EffectDefinition[] = [
  // ======================== WARNA & CAHAYA ========================
  {
    id: 'brightnessContrast',
    nameId: 'Kecerahan & Kontras',
    nameEn: 'Brightness / Contrast',
    amAlias: 'Brightness/Contrast',
    descId: 'Sesuaikan kecerahan dan kontras warna layer.',
    descEn: 'Adjust layer brightness and contrast.',
    category: 'color',
    params: [
      { key: 'brightness', labelId: 'Kecerahan', labelEn: 'Brightness', type: 'number', min: -100, max: 100, step: 1, unit: '%', defaultValue: 0, keyframeable: true },
      { key: 'contrast', labelId: 'Kontras', labelEn: 'Contrast', type: 'number', min: -100, max: 100, step: 1, unit: '%', defaultValue: 0, keyframeable: true },
    ],
  },
  {
    id: 'saturation',
    nameId: 'Saturasi & Vibrance',
    nameEn: 'Saturation / Vibrance',
    amAlias: 'Saturation/Vibrance',
    descId: 'Atur kepekatan warna layer dari abu-abu hingga mencolok.',
    descEn: 'Adjust color intensity from monochrome to vivid.',
    category: 'color',
    params: [
      { key: 'saturation', labelId: 'Saturasi', labelEn: 'Saturation', type: 'number', min: -100, max: 200, step: 1, unit: '%', defaultValue: 0, keyframeable: true },
    ],
  },
  {
    id: 'hueShift',
    nameId: 'Pergeseran Warna',
    nameEn: 'Hue Shift',
    amAlias: 'Hue Shift',
    descId: 'Putar spektrum warna layer 0°–360°.',
    descEn: 'Rotate layer color spectrum around the wheel.',
    category: 'color',
    params: [
      { key: 'angle', labelId: 'Sudut', labelEn: 'Angle', type: 'number', min: 0, max: 360, step: 1, unit: '°', defaultValue: 0, keyframeable: true },
    ],
  },
  {
    id: 'exposure',
    nameId: 'Eksposur / Gamma',
    nameEn: 'Exposure / Gamma',
    amAlias: 'Exposure/Gamma',
    descId: 'Kontrol pencahayaan eksposur dan kurva gamma (sering dipakai untuk efek flash/kedip JJ).',
    descEn: 'Control exposure gain and gamma curve.',
    category: 'color',
    params: [
      { key: 'exposure', labelId: 'Eksposur', labelEn: 'Exposure', type: 'number', min: -2, max: 2, step: 0.05, defaultValue: 0, keyframeable: true },
      { key: 'gamma', labelId: 'Gamma', labelEn: 'Gamma', type: 'number', min: 0.2, max: 3, step: 0.05, defaultValue: 1, keyframeable: true },
    ],
  },
  {
    id: 'colorTemp',
    nameId: 'Suhu Warna',
    nameEn: 'Color Temperature',
    amAlias: 'Temperature',
    descId: 'Ubah nuansa hangat (oranye) atau sejuk (biru).',
    descEn: 'Shift image warmer or cooler.',
    category: 'color',
    params: [
      { key: 'amount', labelId: 'Suhu', labelEn: 'Temperature', type: 'number', min: -100, max: 100, step: 1, defaultValue: 0, keyframeable: true },
    ],
  },
  {
    id: 'solidTint',
    nameId: 'Warna Solid / Tint',
    nameEn: 'Color Tint',
    amAlias: 'Colorize / Solid Color',
    descId: 'Lapisi warna tunggal di atas layer dengan intensitas tertentu.',
    descEn: 'Tint layer with a solid color overlay.',
    category: 'color',
    params: [
      { key: 'color', labelId: 'Warna', labelEn: 'Color', type: 'color', defaultValue: '#00D4A8' },
      { key: 'amount', labelId: 'Intensitas', labelEn: 'Amount', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 40, keyframeable: true },
    ],
  },
  {
    id: 'grayscale',
    nameId: 'Hitam Putih',
    nameEn: 'Grayscale',
    amAlias: 'Desaturate',
    descId: 'Ubah layer menjadi monokrom.',
    descEn: 'Convert layer to monochrome.',
    category: 'color',
    params: [
      { key: 'amount', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 100, keyframeable: true },
    ],
  },
  {
    id: 'sepia',
    nameId: 'Sepia Klasik',
    nameEn: 'Sepia',
    amAlias: 'Sepia',
    descId: 'Berikan nuansa foto vintage kecokelatan.',
    descEn: 'Apply a warm vintage sepia tone.',
    category: 'color',
    params: [
      { key: 'amount', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 80, keyframeable: true },
    ],
  },
  {
    id: 'invert',
    nameId: 'Balik Warna',
    nameEn: 'Invert Colors',
    amAlias: 'Invert',
    descId: 'Balikkan semua warna menjadi negatif.',
    descEn: 'Invert colors to negative.',
    category: 'color',
    params: [
      { key: 'amount', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 100, keyframeable: true },
    ],
  },
  {
    id: 'vignette',
    nameId: 'Vignette Sinematik',
    nameEn: 'Vignette',
    amAlias: 'Vignette',
    descId: 'Gelapkan tepi bingkai untuk memusatkan fokus ke tengah.',
    descEn: 'Darken edges to focus attention toward the center.',
    category: 'color',
    params: [
      { key: 'strength', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 55, keyframeable: true },
      { key: 'size', labelId: 'Ukuran', labelEn: 'Size', type: 'number', min: 10, max: 100, step: 1, unit: '%', defaultValue: 60, keyframeable: true },
    ],
  },

  // ======================== BURAM (BLUR) ========================
  {
    id: 'gaussianBlur',
    nameId: 'Buram Gaussian',
    nameEn: 'Gaussian Blur',
    amAlias: 'Gaussian Blur',
    descId: 'Kaburkan layer secara merata dan halus.',
    descEn: 'Smooth uniform blur across the layer.',
    category: 'blur',
    params: [
      { key: 'strength', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 60, step: 0.5, unit: 'px', defaultValue: 8, keyframeable: true },
    ],
  },
  {
    id: 'motionBlur',
    nameId: 'Buram Gerak',
    nameEn: 'Motion Blur',
    amAlias: 'Motion Blur',
    descId: 'Tambahkan jejak kabur searah sudut gerakan.',
    descEn: 'Add directional blur along a motion angle.',
    category: 'blur',
    params: [
      { key: 'strength', labelId: 'Panjang', labelEn: 'Length', type: 'number', min: 0, max: 80, step: 1, unit: 'px', defaultValue: 18, keyframeable: true },
      { key: 'angle', labelId: 'Sudut', labelEn: 'Angle', type: 'number', min: 0, max: 360, step: 1, unit: '°', defaultValue: 0, keyframeable: true },
    ],
  },
  {
    id: 'radialBlur',
    nameId: 'Buram Radial (Zoom)',
    nameEn: 'Radial Zoom Blur',
    amAlias: 'Zoom Blur',
    descId: 'Efek buram melaju ke arah tengah seperti transisi kecepatan tinggi.',
    descEn: 'Dynamic zoom blur radiating from the center.',
    category: 'blur',
    params: [
      { key: 'strength', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 30, keyframeable: true },
    ],
  },

  // ======================== DISTORSI / WARP ========================
  {
    id: 'oscillate',
    nameId: 'Ayun Otomatis (Oscillate)',
    nameEn: 'Oscillate',
    amAlias: 'Oscillate',
    descId: 'Gerakkan layer bolak-balik terus-menerus sesuai sudut, frekuensi, dan besar gerakan.',
    descEn: 'Continuously move layer back and forth along an angle.',
    category: 'distortion',
    params: [
      { key: 'angle', labelId: 'Sudut', labelEn: 'Angle', type: 'number', min: 0, max: 360, step: 1, unit: '°', defaultValue: 45, keyframeable: true },
      { key: 'frequency', labelId: 'Frekuensi', labelEn: 'Frequency', type: 'number', min: 0.1, max: 10, step: 0.1, unit: 'Hz', defaultValue: 1.5, keyframeable: true },
      { key: 'magnitude', labelId: 'Magnitudo', labelEn: 'Magnitude', type: 'number', min: 0, max: 200, step: 1, unit: 'px', defaultValue: 20, keyframeable: true },
    ],
  },
  {
    id: 'swing',
    nameId: 'Ayunan Rotasi (Swing)',
    nameEn: 'Swing',
    amAlias: 'Swing',
    descId: 'Putar layer mengayun ke kiri dan kanan seperti bandul.',
    descEn: 'Rotate layer back and forth like a pendulum.',
    category: 'distortion',
    params: [
      { key: 'frequency', labelId: 'Frekuensi', labelEn: 'Frequency', type: 'number', min: 0.1, max: 8, step: 0.1, unit: 'Hz', defaultValue: 1.0, keyframeable: true },
      { key: 'angle1', labelId: 'Sudut 1', labelEn: 'Angle 1', type: 'number', min: -90, max: 90, step: 1, unit: '°', defaultValue: -6, keyframeable: true },
      { key: 'angle2', labelId: 'Sudut 2', labelEn: 'Angle 2', type: 'number', min: -90, max: 90, step: 1, unit: '°', defaultValue: 6, keyframeable: true },
    ],
  },
  {
    id: 'cameraShake',
    nameId: 'Getar Kamera (Shake)',
    nameEn: 'Camera Shake',
    amAlias: 'Random Displacement / Shake',
    descId: 'Tambahkan guncangan acak sinematik untuk efek beat drop / JJ.',
    descEn: 'Add energetic random camera shake for beat drops.',
    category: 'distortion',
    params: [
      { key: 'magnitude', labelId: 'Kekuatan', labelEn: 'Magnitude', type: 'number', min: 0, max: 80, step: 1, unit: 'px', defaultValue: 12, keyframeable: true },
      { key: 'speed', labelId: 'Kecepatan', labelEn: 'Speed', type: 'number', min: 1, max: 30, step: 1, defaultValue: 12, keyframeable: true },
      { key: 'rotation', labelId: 'Goyang Sudut', labelEn: 'Rotation Shake', type: 'number', min: 0, max: 15, step: 0.5, unit: '°', defaultValue: 2, keyframeable: true },
    ],
  },
  {
    id: 'tiles',
    nameId: 'Ubin (Tiles)',
    nameEn: 'Tiles',
    amAlias: 'Tiles',
    descId: 'Gandakan layer berulang seperti keramik dengan mode Cermin (Mirror) khas Alight Motion.',
    descEn: 'Repeat layer into a grid with Mirror reflection support.',
    category: 'distortion',
    params: [
      { key: 'crop', labelId: 'Skala Ubin', labelEn: 'Crop / Scale', type: 'number', min: 0.5, max: 5, step: 0.05, unit: '×', defaultValue: 2.0, keyframeable: true },
      { key: 'offsetX', labelId: 'Geser X', labelEn: 'Offset X', type: 'number', min: -100, max: 100, step: 1, unit: '%', defaultValue: 0, keyframeable: true },
      { key: 'offsetY', labelId: 'Geser Y', labelEn: 'Offset Y', type: 'number', min: -100, max: 100, step: 1, unit: '%', defaultValue: 0, keyframeable: true },
      { key: 'mirror', labelId: 'Cerminkan (Mirror)', labelEn: 'Mirror', type: 'boolean', defaultValue: true },
    ],
  },
  {
    id: 'waveWarp',
    nameId: 'Gelombang (Wave Warp)',
    nameEn: 'Wave Warp',
    amAlias: 'Wave Warp',
    descId: 'Bentuk efek gelombang air atau kain berkibar pada layer.',
    descEn: 'Distort layer with animated sine waves.',
    category: 'distortion',
    params: [
      { key: 'magnitude', labelId: 'Tinggi', labelEn: 'Magnitude', type: 'number', min: 0, max: 60, step: 1, unit: 'px', defaultValue: 10, keyframeable: true },
      { key: 'spacing', labelId: 'Jarak Gelombang', labelEn: 'Spacing', type: 'number', min: 10, max: 200, step: 2, unit: 'px', defaultValue: 60, keyframeable: true },
      { key: 'speed', labelId: 'Kecepatan', labelEn: 'Speed', type: 'number', min: 0, max: 10, step: 0.1, defaultValue: 2, keyframeable: true },
    ],
  },
  {
    id: 'mirror',
    nameId: 'Cermin (Mirror)',
    nameEn: 'Mirror',
    amAlias: 'Mirror',
    descId: 'Pantulkan separuh layar secara simetris.',
    descEn: 'Reflect one half of the layer symmetrically.',
    category: 'distortion',
    params: [
      {
        key: 'mode',
        labelId: 'Mode',
        labelEn: 'Mode',
        type: 'select',
        defaultValue: 'horizontal',
        options: [
          { value: 'horizontal', labelId: 'Kiri ↔ Kanan', labelEn: 'Horizontal' },
          { value: 'vertical', labelId: 'Atas ↕ Bawah', labelEn: 'Vertical' },
          { value: 'quad', labelId: '4 Kuadran', labelEn: 'Quad' },
        ],
      },
    ],
  },
  {
    id: 'pulseScale',
    nameId: 'Denyut / Beat Pulse',
    nameEn: 'Pulse / Bounce',
    amAlias: 'Pulse',
    descId: 'Perbesar-perkecil layer secara ritmis seperti mengikuti irama bass.',
    descEn: 'Rhythmically pulse layer scale like a bass beat.',
    category: 'distortion',
    params: [
      { key: 'frequency', labelId: 'BPM / Laju', labelEn: 'Rate', type: 'number', min: 0.2, max: 8, step: 0.1, unit: 'Hz', defaultValue: 2.0, keyframeable: true },
      { key: 'amount', labelId: 'Besar Denyut', labelEn: 'Amount', type: 'number', min: 0, max: 50, step: 1, unit: '%', defaultValue: 12, keyframeable: true },
    ],
  },

  // ======================== TEPI & CAHAYA ========================
  {
    id: 'glow',
    nameId: 'Cahaya Neon (Glow)',
    nameEn: 'Outer Glow',
    amAlias: 'Glow',
    descId: 'Pancarkan cahaya lembut di sekeliling layer seperti lampu neon.',
    descEn: 'Emit a soft luminous glow around the layer.',
    category: 'edge',
    params: [
      { key: 'color', labelId: 'Warna Cahaya', labelEn: 'Glow Color', type: 'color', defaultValue: '#00D4A8' },
      { key: 'radius', labelId: 'Radius', labelEn: 'Radius', type: 'number', min: 2, max: 80, step: 1, unit: 'px', defaultValue: 24, keyframeable: true },
      { key: 'intensity', labelId: 'Intensitas', labelEn: 'Intensity', type: 'number', min: 0, max: 3, step: 0.1, defaultValue: 1.4, keyframeable: true },
    ],
  },
  {
    id: 'dropShadow',
    nameId: 'Bayangan Jatuh',
    nameEn: 'Drop Shadow',
    amAlias: 'Drop Shadow',
    descId: 'Tambahkan bayangan lembut untuk memberi kedalaman pada layer.',
    descEn: 'Add a configurable shadow beneath the layer.',
    category: 'edge',
    params: [
      { key: 'color', labelId: 'Warna', labelEn: 'Color', type: 'color', defaultValue: '#000000' },
      { key: 'blur', labelId: 'Blur', labelEn: 'Blur', type: 'number', min: 0, max: 60, step: 1, unit: 'px', defaultValue: 18, keyframeable: true },
      { key: 'offsetX', labelId: 'Geser X', labelEn: 'Offset X', type: 'number', min: -100, max: 100, step: 1, unit: 'px', defaultValue: 0, keyframeable: true },
      { key: 'offsetY', labelId: 'Geser Y', labelEn: 'Offset Y', type: 'number', min: -100, max: 100, step: 1, unit: 'px', defaultValue: 10, keyframeable: true },
    ],
  },
  {
    id: 'borderGlow',
    nameId: 'Garis Tepi / Border',
    nameEn: 'Border / Stroke',
    amAlias: 'Border',
    descId: 'Bingkai luar pada keseluruhan area layer.',
    descEn: 'Draw a solid border frame around layer bounds.',
    category: 'edge',
    params: [
      { key: 'color', labelId: 'Warna', labelEn: 'Color', type: 'color', defaultValue: '#ffffff' },
      { key: 'width', labelId: 'Tebal', labelEn: 'Width', type: 'number', min: 1, max: 30, step: 1, unit: 'px', defaultValue: 4, keyframeable: true },
    ],
  },

  // ======================== GAYA & TEKSTUR ========================
  {
    id: 'rgbSplit',
    nameId: 'Pemisahan RGB (Chromatic)',
    nameEn: 'RGB Split',
    amAlias: 'RGB Split / Chromatic',
    descId: 'Pisahkan saluran warna Merah, Hijau, dan Biru untuk tampilan retro/glitch.',
    descEn: 'Offset Red, Green, and Blue color channels.',
    category: 'stylize',
    params: [
      { key: 'amount', labelId: 'Jarak', labelEn: 'Strength', type: 'number', min: 0, max: 50, step: 1, unit: 'px', defaultValue: 8, keyframeable: true },
      { key: 'angle', labelId: 'Sudut', labelEn: 'Angle', type: 'number', min: 0, max: 360, step: 1, unit: '°', defaultValue: 0, keyframeable: true },
    ],
  },
  {
    id: 'glitch',
    nameId: 'Glitch Digital',
    nameEn: 'Digital Glitch',
    amAlias: 'Glitch',
    descId: 'Potongan garis acak horizontal untuk transisi atau intro bergaya siber.',
    descEn: 'Horizontal slice distortion for cyber transitions.',
    category: 'stylize',
    params: [
      { key: 'strength', labelId: 'Kekuatan', labelEn: 'Strength', type: 'number', min: 0, max: 100, step: 1, unit: '%', defaultValue: 35, keyframeable: true },
      { key: 'slices', labelId: 'Jumlah Potongan', labelEn: 'Slices', type: 'number', min: 2, max: 24, step: 1, defaultValue: 8 },
    ],
  },
  {
    id: 'pixelate',
    nameId: 'Pikselasi (Mozaik)',
    nameEn: 'Pixelate / Mosaic',
    amAlias: 'Mosaic',
    descId: 'Ubah layer menjadi kotak-kotak piksel retro.',
    descEn: 'Stylize layer into retro pixel blocks.',
    category: 'stylize',
    params: [
      { key: 'size', labelId: 'Ukuran Piksel', labelEn: 'Block Size', type: 'number', min: 2, max: 48, step: 1, unit: 'px', defaultValue: 10, keyframeable: true },
    ],
  },
  {
    id: 'posterize',
    nameId: 'Posterize',
    nameEn: 'Posterize',
    amAlias: 'Posterize',
    descId: 'Kurangi tingkat gradasi warna untuk tampilan ilustrasi poster.',
    descEn: 'Reduce tonal color levels for poster art look.',
    category: 'stylize',
    params: [
      { key: 'levels', labelId: 'Tingkat Warna', labelEn: 'Levels', type: 'number', min: 2, max: 16, step: 1, defaultValue: 5, keyframeable: true },
    ],
  },
  {
    id: 'noise',
    nameId: 'Bintik Film (Noise)',
    nameEn: 'Film Grain / Noise',
    amAlias: 'Noise',
    descId: 'Tambahkan tekstur bintik analog agar visual terasa sinematik.',
    descEn: 'Add subtle analog grain texture.',
    category: 'stylize',
    params: [
      { key: 'amount', labelId: 'Intensitas', labelEn: 'Amount', type: 'number', min: 0, max: 80, step: 1, unit: '%', defaultValue: 18, keyframeable: true },
    ],
  },
  {
    id: 'scanlines',
    nameId: 'Garis TV (Scanlines)',
    nameEn: 'CRT Scanlines',
    amAlias: 'Stripes / Scanlines',
    descId: 'Tambahkan garis horizontal layar CRT klasik.',
    descEn: 'Overlay retro CRT horizontal scanlines.',
    category: 'stylize',
    params: [
      { key: 'spacing', labelId: 'Jarak Garis', labelEn: 'Spacing', type: 'number', min: 2, max: 16, step: 1, unit: 'px', defaultValue: 4 },
      { key: 'opacity', labelId: 'Opasitas', labelEn: 'Opacity', type: 'number', min: 0, max: 80, step: 1, unit: '%', defaultValue: 30, keyframeable: true },
    ],
  },

  // ======================== MENGGAMBAR ========================
  {
    id: 'blink',
    nameId: 'Kedip / Flash',
    nameEn: 'Blink / Strobe',
    amAlias: 'Blink',
    descId: 'Buat layer berkedip teratur sesuai frekuensi (cocok untuk jedag-jedug / intro).',
    descEn: 'Periodically flash or blink layer opacity.',
    category: 'drawing',
    params: [
      { key: 'frequency', labelId: 'Frekuensi', labelEn: 'Frequency', type: 'number', min: 0.5, max: 15, step: 0.5, unit: 'Hz', defaultValue: 4, keyframeable: true },
      { key: 'minOpacity', labelId: 'Opasitas Min', labelEn: 'Min Opacity', type: 'number', min: 0, max: 100, step: 5, unit: '%', defaultValue: 15 },
    ],
  },
];

export function getEffectDef(defId: string): EffectDefinition | undefined {
  return EFFECTS_CATALOG.find((e) => e.id === defId);
}

export function createEffectInstance(defId: string): EffectInstance | null {
  const def = getEffectDef(defId);
  if (!def) return null;
  const params: Record<string, number | string | boolean> = {};
  for (const p of def.params) {
    params[p.key] = p.defaultValue;
  }
  return {
    id: uid('fx'),
    defId,
    enabled: true,
    params,
    keyframes: {},
  };
}
