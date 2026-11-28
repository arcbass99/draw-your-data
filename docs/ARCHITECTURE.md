# Technical Architecture Blueprint: Imagine My Data

## 1. Tech Stack (Zero-Server Vercel Optimization)

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Core Framework** | Vite + React + TypeScript | Produces 100% static assets (HTML/CSS/JS) with zero serverless runtime on Vercel. Fast HMR and strict type safety. |
| **Styling & UI** | Tailwind CSS + Radix UI (`shadcn/ui`) + Lucide Icons | Accessible keyboard-friendly primitives (Sliders, Toggles, Tabs, Dialogs) and clean separation of UI Dark/Light mode from Canvas themes. |
| **Chart Engine (SVG)** | React + D3 Modular (`d3-scale`, `d3-shape`, `d3-array`, `d3-time`) | D3 handles math (scales, nice numbers, path generation); React renders clean, predictable `<svg>` and `<tspan>` DOM for scientific typography and lossless vector export. |
| **State & History** | Zustand + Zundo | Lightweight store with `< 700B` undo/redo middleware (`limit`, `partialize`, `pause`/`resume` during slider drags). |
| **Local Storage** | Dexie.js (`IndexedDB`) | Reactive IndexedDB wrapper (`useLiveQuery`) supporting multi-project persistence without backend databases. |
| **Data Parsers** | `papaparse` (CSV/Paste) + `tabularjs` (XLSX/ODS) | Client-side parsing; `tabularjs` (MIT) avoids known CVEs in legacy npm `xlsx` packages. Lazy-load Excel parser on demand. |
| **Stats & Dates** | `simple-statistics` + `date-fns` | Zero-dependency stats (mean, median, SD, quantiles for Box Plot, linear regression, R²) and reliable time-series parsing. |
| **URL Sharing** | `lz-string` | Compresses project JSON into URL-safe hash strings (`#data=...`) without touching server bandwidth. |
| **Vector PDF Export** | `jspdf` + `svg2pdf.js` | Converts pure `<svg>` nodes directly into vector paths inside client-generated PDF files. Lazy-loaded on demand. |

---

## 2. SVG Engine Strategy (React + D3 Primitives)
- **Strict Separation of Math and Rendering:** Never let D3 mutate the DOM directly (`d3.select().append()`). Use D3 strictly for scale domains, tick generation, padding math, and SVG path strings (`d` attributes). Render all `<g>`, `<path>`, `<rect>`, `<circle>`, `<line>`, and `<text>` elements declaratively via React JSX.
- **Unified Exportable Root:** The chart slots, axes, data series, error bars, regression lines, summary box, and `AnnotationLayer` MUST live inside a single root `<svg id="imd-export-root" viewBox="0 0 1600 900">` (dimensions adjusted by aspect ratio). This guarantees 1:1 visual parity across live preview, PNG, SVG, and PDF exports.
- **Scientific Rich Text (`richTextSvg.tsx`):** Parse inline notation such as `CO_{2}` or `m^{2}` into nested `<tspan dy="..." fontSize="0.72em">` elements inside SVG `<text>` nodes, resetting `dy` cleanly on subsequent segments.

---

## 3. Canonical State & Project Schema (`.imd` / `.json`)
Designed with a `charts` array from day one so single charts (`length: 1`) and Multi-Chart layouts (`1x2`, `2x2`) share the exact same data model without refactoring.

```json
{
  "schemaVersion": "1.0.0",
  "meta": {
    "id": "proj_9f8a2c",
    "name": "Pertumbuhan Tanaman Uji",
    "createdAt": "2026-11-28T09:00:00Z",
    "updatedAt": "2026-11-28T09:30:00Z"
  },
  "canvas": {
    "aspectRatio": "16:9",
    "width": 1600,
    "height": 900,
    "layoutMode": "single",
    "background": {
      "type": "solid",
      "color": "#FFFFFF"
    },
    "padding": { "top": 48, "right": 48, "bottom": 48, "left": 48 }
  },
  "dataset": {
    "columns": [
      { "id": "col_x", "name": "Hari", "type": "number", "role": "x" },
      { "id": "col_y1", "name": "Kontrol (cm)", "type": "number", "role": "y" },
      { "id": "col_err1", "name": "SD Kontrol", "type": "number", "role": "error", "linkedTo": "col_y1" }
    ],
    "rows": [
      { "col_x": 1, "col_y1": 2.4, "col_err1": 0.2 },
      { "col_x": 3, "col_y1": 5.1, "col_err1": 0.4 },
      { "col_x": 5, "col_y1": null, "col_err1": null }
    ],
    "options": {
      "decimalSeparator": "auto",
      "missingValuePolicy": "break",
      "replicateMode": false,
      "errorMetric": "sd"
    }
  },
  "charts": [
    {
      "id": "chart_1",
      "slotIndex": 0,
      "type": "line",
      "title": "Laju Pertumbuhan (CO_{2} 400 ppm)",
      "subtitle": "Pengukuran tinggi batang hari ke-1 sampai ke-5",
      "mapping": {
        "xColumnId": "col_x",
        "yColumnIds": ["col_y1"]
      },
      "scales": {
        "x": {
          "mode": "auto-fit",
          "paddingRatio": 0.08,
          "min": null,
          "max": null,
          "step": null,
          "isLog": false,
          "label": "Waktu (Hari)",
          "tickRotation": 0,
          "wrapLabels": true
        },
        "y": {
          "mode": "auto-fit",
          "paddingRatio": 0.08,
          "min": null,
          "max": null,
          "step": null,
          "isLog": false,
          "label": "Tinggi (cm^{2})"
        }
      },
      "style": {
        "preset": "academic",
        "palette": "okabe-ito",
        "fontFamily": "Inter",
        "showGrid": true,
        "showTickMarks": true,
        "cornerRadius": 0,
        "legendPosition": "top-right",
        "dataLabels": {
          "enabled": true,
          "decimals": 1,
          "showPercentage": false
        }
      },
      "analysis": {
        "showErrorBars": true,
        "regression": {
          "enabled": true,
          "type": "linear",
          "showEquation": true,
          "showRSquared": true
        },
        "referenceLines": [
          { "id": "ref_1", "axis": "y", "value": 4.0, "label": "Target", "dashed": true }
        ],
        "summaryBox": {
          "enabled": false,
          "position": "bottom-right"
        }
      }
    }
  ],
  "annotations": [
    {
      "id": "ann_1",
      "type": "callout-arrow",
      "from": { "x": 420, "y": 210 },
      "to": { "x": 510, "y": 320 },
      "text": "Fase eksponensial"
    }
  ]
}
```

- **Theme Template Schema (`.json`):** Exports/imports only `canvas.background`, `canvas.padding`, and `charts[*].style` without overwriting `dataset`, `meta`, or `annotations`.

---

## 4. Directory Structure

```text
docs/
├── PRODUCT_SPEC.md
└── ARCHITECTURE.md
src/
├── app/
│   ├── App.tsx                  # Fixed viewport layout (The Stage + Control Deck)
│   └── shortcuts.ts             # Global keyboard shortcuts (Ctrl+Z/Y, Export, Focus)
├── types/
│   └── project.ts               # Strict TypeScript interfaces for the JSON schema
├── components/
│   ├── stage/
│   │   ├── StageCanvas.tsx      # 16:9 / 4:3 / 1:1 responsive scaler & dot-grid wrapper
│   │   ├── FloatingBar.tsx      # Undo/Redo, Ratio, Fullscreen, Projects, Share, Export
│   │   ├── EmptyState.tsx       # 3 quick-start triggers (Sample, Paste, Scratch)
│   │   └── AnnotationLayer.tsx  # Interactive SVG overlay (arrows, highlight boxes, text)
│   ├── deck/
│   │   ├── ControlDeck.tsx      # 4 horizontal tabs + Expand Table modal
│   │   ├── DataTab.tsx          # Inline table, keyboard nav, Smart Paste, Transpose
│   │   ├── ChartTypeTab.tsx     # Chart selector + Multi-Chart layout switcher
│   │   ├── StyleTab.tsx         # Dual Presets, palettes, Data Labels, axis rotation/wrap
│   │   └── AnalysisTab.tsx      # Error bars, regression, log scale, reference lines, summary
│   └── ui/                      # Radix / shadcn base primitives
├── engine/
│   ├── ChartRoot.tsx            # Single exportable <svg> container managing layout slots
│   ├── charts/                  # React + D3 SVG renderers
│   │   ├── BarChart.tsx         # Vertical, Horizontal, Grouped, Stacked
│   │   ├── LineAreaChart.tsx    # Line, Area, Missing-value handling
│   │   ├── ScatterChart.tsx     # Dot/Scatter + soft-limit performance guard
│   │   ├── PieDonutChart.tsx    # Pie & Donut + negative value validation
│   │   ├── BoxPlotChart.tsx     # Quantile / Whisker plot
│   │   └── ComboChart.tsx       # Bar + Line dual/shared axis
│   ├── scaling/
│   │   └── smartAxis.ts         # Auto-Fit (5-10% padding, nice numbers), Baseline 0, Manual
│   ├── typography/
│   │   └── richTextSvg.tsx      # Scientific notation parser (CO_{2}, m^{2} -> <tspan>)
│   └── stats/
│       ├── sanitizer.ts         # Decimal detection, unit stripping, time-series parser
│       └── calculations.ts      # Mean, Median, SD, SEM, Quantiles, Linear Regression, R²
├── export/
│   ├── fontEmbedder.ts          # Subsetted Base64 @font-face injector for SVG & PDF
│   ├── exportSvg.ts             # Clean serialized SVG downloader
│   ├── exportPng.ts             # SVG -> Offscreen/HTML5 Canvas 2x/3x & Clipboard Copy
│   └── exportPdf.ts             # Lazy-loaded jsPDF + svg2pdf.js pipeline
├── store/
│   ├── useProjectStore.ts       # Zustand + Zundo (tracked project state)
│   ├── useUiStore.ts            # Untracked UI state (App Dark/Light, active tab, modals)
│   ├── db.ts                    # Dexie.js IndexedDB multi-project persistence
│   └── urlShare.ts              # lz-string encode/decode + URL length threshold check
└── presets/
    ├── styles.ts                # Presentation vs. Academic preset definitions
    ├── palettes.ts              # Modern, Okabe-Ito (colorblind-safe), Grayscale palettes
    └── sampleData.ts            # Ready-to-use sample datasets for Empty State
```

---

## 5. Critical Implementation Guardrails
1. **Strict Dynamic Imports (Code Splitting):** Never import `jspdf`, `svg2pdf.js`, or `tabularjs` at top level. Load them via `await import(...)` only when the user clicks **Export PDF** or **Upload Excel** to keep initial bundle size minimal and conserve Vercel bandwidth.
2. **Decoupled Stores:** Keep UI-only state (`appTheme`, `activeTab`, `isTableExpanded`, `isFullscreenPreview`) inside `useUiStore` outside `zundo`. Pause/resume Zundo temporal tracking during continuous slider drags so `Ctrl+Z` reverts one logical action instead of micro-steps.
3. **Font Subsetting for Export:** Bundle lightweight subsetted `.woff2`/`.ttf` fonts (Latin, numerals, basic math symbols, Greek letters such as `μ`, `σ`, `±`, under ~30 KB per weight) for fast Base64 embedding into SVG and PDF exports.
4. **Vercel Static Config (`vercel.json`):** Include SPA fallback rewrites and immutable asset caching in the project root:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

---

## 6. Build Milestones (Incremental Execution Plan)
1. **Milestone 1 - Foundation & Shell:** Vite + React + TS + Tailwind + Zustand/Zundo setup, full TypeScript types from JSON schema, `vercel.json`, Fixed Viewport shell (`The Stage` 16:9 + `Control Deck` 4 tabs), Empty State, decoupled App Dark/Light mode vs. Canvas background.
2. **Milestone 2 - Data Engine:** Inline DataTab grid with keyboard navigation (`Tab`/`Enter`/Arrows), Expand Table modal, Smart Paste (`papaparse`), Smart Data Sanitizer (comma/dot decimals, unit stripping), 1-click Transpose, Time-Series detection, Missing Value policy, and lazy-loaded `.xlsx` upload.
3. **Milestone 3 - Core SVG Engine & Smart Scaling:** `ChartRoot` unified SVG, `smartAxis.ts` (Auto-Fit with 5-10% padding + nice numbers, Baseline 0, Manual Min/Max/Step), `richTextSvg.tsx` (`CO_{2}`, `m^{2}`), plus initial **Bar Chart** and **Line Chart** renderers.
4. **Milestone 4 - Presets & Export Pipeline:** Dual Style Presets (Presentation vs. Academic), colorblind-safe/grayscale palettes, Data Labels, axis rotation/wrap collision handling, Base64 font embedder, 1-click Copy Image, PNG 2x/3x, SVG, and lazy-loaded Vector PDF export.
5. **Milestone 5 - Chart Expansion & Analytics:** Remaining chart types (Area, Pie/Donut, Scatter with soft-limit guard, Grouped/Stacked Bar, Box Plot, Combo), Replicate Auto-Calc, Error Bars (SD/SEM), Linear Regression (`y = mx + c`, `R²`), Log Scale, Reference Lines, and Auto-Summary Box.
6. **Milestone 6 - Multi-Chart, Annotations & Persistence:** Multi-Chart Layout (`1x2`, `2x2`), interactive `AnnotationLayer` (callout arrows, highlight boxes, text), Dexie.js local project manager, `.imd`/`.json` project & theme import/export, and `lz-string` URL Hash sharing with length guard.