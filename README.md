# Draw Your Data

Aplikasi web **100% client-side** untuk membuat grafik presentasi & publikasi ilmiah berkualitas tinggi (vektor SVG, PNG HD 2x/3x, dan Vector PDF) langsung di browser tanpa unggah data ke server.

Dibuat oleh [Nafis](https://im-nafis.vercel.app/).

## Fitur Utama

- **100% Client-Side & Privasi Penuh** — Seluruh olah data, kalkulasi statistik, dan ekspor berjalan lokal di browser (mendukung mode offline PWA).
- **Engine Grafik SVG Murni (React + D3 Modular)** — Bar Vertikal, Bar Horizontal, Grouped Bar, Stacked Bar, Line, Area, Pie, Donut, Scatter/Dot, Box Plot, serta Combo (Bar + Line) dengan dukungan **Dual Y-Axis** dan layout **Multi-Chart (`1×1`, `1×2`, `2×2`)**.
- **Data Engine Cerdas** — Smart Paste (Excel/Google Sheets/TSV/CSV), unggah `.csv`/`.xlsx`/`.xls`/`.ods`, pembersih satuan 1-klik (`mg`, `%`, `Rp`), deteksi desimal regional & Time-Series, 1-klik Transpose, serta kebijakan sel kosong.
- **Analitik & Tipografi Ilmiah** — Notasi subscript/superscript (`CO_{2}`, `m^{2}`), Error Bars (SD/SEM) & Auto-Hitung Replikasi, Regresi Linear (`y = mx + c`, `R²`), Garis Referensi (`X`/`Y`), Skala Log10, dan Kotak Ringkasan Statistik.
- **Anotasi & Persistensi Lokal** — Panah callout, kotak sorotan, teks bebas langsung di kanvas, auto-save IndexedDB, berkas proyek portabel `.imd`, template tema `.json`, dan tautan berbagi URL terkompresi (`#data=...`).
- **Ekspor Siap Publikasi** — PNG HD 2x/3x (~300 DPI) + 1-Klik Salin Clipboard, Vector SVG (dengan font Inter tertanam), dan Vector PDF (lazy-loaded TTF Inter).

## Pengembangan Lokal

```bash
npm install
npm run dev
```

### Skrip Tersedia

| Perintah | Keterangan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run typecheck` | Pengecekan tipe TypeScript (`tsc -b --noEmit`) |
| `npm test` | Menjalankan seluruh unit & UI test Vitest |
| `npm run build` | Build produksi statis ke folder `dist/` |
| `npm run preview` | Pratinjau lokal hasil build `dist/` |

## Deploy ke Vercel

Proyek ini adalah static SPA (`vite`) yang sudah dikonfigurasi melalui `vercel.json`:

- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Node.js Version:** `>= 20.19` (direkomendasikan `22.x` / `24.x`)
- **Environment Variables:** Tidak diperlukan (100% client-side)
