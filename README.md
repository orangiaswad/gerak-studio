# Gerak Studio — Editor Motion Graphics Desktop (Bahasa Indonesia)

**Gerak Studio** adalah perangkat lunak editor *motion graphics*, animasi *keyframe*, kurva Bézier, dan efek visual untuk **PC / Desktop** yang terinspirasi dari alur kerja **Alight Motion**, lengkap dengan antarmuka **Bahasa Indonesia** (dan opsi beralih ke English di pojok kanan atas).

## Fitur Utama

- **Proyek & Preset Rasio**: `16:9` (YouTube), `9:16` (TikTok/Reels), `1:1` (Instagram), `4:5`, `4:3`, `21:9`, FPS 24/30/50/60, latar belakang Hitam/Putih/Hijau/Transparan/Kustom. Dilengkapi **2 proyek demo bawaan** (*Intro Neon Gerak Studio* & *Preset JJ 9:16*).
- **11 Jenis Layer**: Bentuk (11 preset geometris: persegi, persegi bulat, lingkaran, elips, segitiga, poligon, bintang, cincin, panah, garis, hati), Teks Animasi (Fade, Slide Up, Scale Pop, Wave, Typewriter), Gambar, Video, Audio (dengan visualisasi *waveform*!), Gambar Bebas (Kuas), Vektor/Pena, **Objek Null (Parenting)**, **Kamera**, dan **Layer Penyesuaian (Adjustment Layer)**.
- **Transformasi Langsung di Kanvas**: Seret untuk memindahkan, tarik handle sudut untuk Skala, handle atas untuk Rotasi (tahan `Shift` untuk snap 15°), geser titik jangkar/pivot kuning, dan panduan snap tengah otomatis.
- **Keyframe & Editor Kurva Bézier (Graph Editor)**: Titik berlian keyframe langsung di timeline (bisa digeser!), tombol lompat keyframe sebelumnya/berikutnya, **Editor Kurva Bézier interaktif** dengan 12 preset (*Halus Masuk/Keluar, Cepat→Lambat JJ, Lambat→Cepat JJ, Sentak Tengah, Overshoot, Ancang-Ancang, Pantul, Elastis, Hold*), pratinjau bola gerak real-time, serta **Salin/Tempel Kurva**.
- **30 Efek Visual Nyata** (termasuk istilah Alight Motion):
  - *Warna & Cahaya*: Kecerahan & Kontras, Saturasi, Pergeseran Warna (Hue Shift), Eksposur/Gamma, Suhu Warna, Warna Solid/Tint, Hitam Putih, Sepia, Balik Warna, Vignette.
  - *Buram*: Buram Gaussian, Buram Gerak (Motion Blur), Buram Radial (Zoom Blur).
  - *Distorsi / Warp*: **Ayun Otomatis (Oscillate)**, **Ayunan Rotasi (Swing)**, **Getar Kamera (Shake)**, **Ubin (Tiles dengan mode Mirror)**, **Gelombang (Wave Warp)**, Cermin, Denyut/Beat Pulse.
  - *Tepi & Cahaya*: **Cahaya Neon (Glow)**, Bayangan Jatuh, Garis Tepi/Border.
  - *Gaya & Tekstur*: **Pemisahan RGB (Chromatic)**, Glitch Digital, Pikselasi/Mozaik, Posterize, Bintik Film (Noise), Garis TV (Scanlines), Kedip/Flash.
  - Dilengkapi **Salin Efek / Tempel Efek** antar layer.
- **Blending & Masking**: 16 mode campuran (*Multiply, Screen, Overlay, Soft Light, Hard Light, Color Dodge, Difference*, dll.) serta Mode Masker (*Potong / Kecualikan*).
- **Timeline Multi-Layer PC**: Zoom timeline, scrubber playhead presisi, potong (`S`), duplikat (`Ctrl+D`), naik/turun urutan, solo/sembunyi/kunci, **Penanda Beat (`M`)**, Undo/Redo penuh (`Ctrl+Z` / `Ctrl+Y`).
- **Ekspor Nyata**: Render **Video WebM**, ekspor **Gambar PNG**, serta simpan/buka file proyek **`.gerak`** (JSON).

## Cara Menjalankan di Komputer (PC)

### 1. Mode Pengembangan / Web
```bash
npm install
npm run dev
```

### 2. Menjalankan sebagai Aplikasi Desktop (Electron)
```bash
npm install -D electron electron-builder
npm run build
npm run electron
```

### 3. Membangun Installer PC
- **Windows (.exe NSIS / Portable)**: `npm run dist:win`
- **Linux (.AppImage / .deb)**: `npm run dist:linux`
- **macOS (.dmg)**: `npm run dist:mac`
- **File Tunggal HTML Standalone**: `npm run build:single` (hasil di `dist-single/index.html`)

## Pintasan Keyboard

| Tombol | Fungsi |
|---|---|
| `Space` | Putar / Jeda animasi |
| `←` / `→` | Geser 1 bingkai (`Shift`: 10 bingkai) |
| `S` / `Ctrl+B` | Potong layer di playhead |
| `Ctrl+D` | Duplikat layer |
| `Delete` | Hapus layer terpilih |
| `M` | Tambah Penanda Beat |
| `Ctrl+Z` / `Ctrl+Y` | Urungkan / Ulangi |
| `Ctrl+S` | Simpan proyek `.gerak` |
| `Ctrl+E` | Buka dialog Ekspor |
| `V` / `H` / `P` / `B` | Pilih / Geser / Kuas / Pena Vektor |
