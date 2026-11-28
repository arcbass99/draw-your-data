# Product Specification: Imagine My Data

## 1. Identity, Vision, and Scope
- **Product Name:** Imagine My Data
- **Format:** Online browser-based web studio (zero-install, no `.exe` or `.apk`).
- **Product Positioning:** Unified data visualization studio that transforms raw numbers into presentation-ready and publication-ready chart images in a single workflow. Bridges the gap between aesthetic presentation tools (weak technical features) and scientific plotting software (rigid and complex UX).
- **Strict Scope Boundaries:**
  - Focus exclusively on the pipeline: Raw Numbers -> Light Sanitization/Summary -> Visualization -> Annotation -> Ready-to-Use Export.
  - **Out of scope:** Full spreadsheet replacement (Excel), advanced statistical hypothesis testing (ANOVA/t-test suites like SPSS), and multi-slide presentation editors (PowerPoint/Canva).
- **Core UX Principle (Progressive Disclosure):** The initial interface stays clean, fast, and minimal for quick presentation charts. Advanced statistical and scientific controls remain hidden by default until toggled on by the user.

---

## 2. Infrastructure and Client-Side Constraints (Zero-Server Load)
- **100% Client-Side Processing:** Static hosting only (optimized for Vercel Free/Hobby Tier without serverless functions). Data parsing, sanitization, statistics, SVG rendering, and image/PDF export run entirely in the user's browser RAM/CPU.
- **Privacy by Default:** User datasets are never uploaded to external servers.
- **Offline Resilience:** Browser caching ensures active editing and exporting continue uninterrupted if the user's internet connection drops mid-session.
- **Performance Guardrail (Soft Limit):** Because charts render as SVG DOM nodes, display a non-blocking warning and safe handling notice when datasets exceed comfortable SVG rendering limits (e.g., over 2,000 data points on a Scatter Plot) to prevent browser lag or crashes.

---

## 3. Project Management, Persistence, and Sharing
- **Auto-Save & Local Project Manager:** Persist active drafts and multiple separate projects locally via `IndexedDB` (and lightweight preferences in `localStorage`) without requiring user login. Creating a new chart must not overwrite previous saved projects.
- **Project File Export/Import (`.imd` / `.json`):** Bundle complete project state (dataset, chart types, scales, styles, annotations) into a single portable file for backup or cross-device transfer.
- **Custom Theme Templates (`.json`):** Export and import styling configurations only (palettes, typography, margins, presets, canvas background) so multiple charts in one report or slide deck share 100% visual consistency.
- **Serverless Shareable Link (URL Hash):** Compress project state into a URL hash fragment (`#data=...`) using client-side compression (`lz-string`). Hash fragments are never sent to the server. Enforce a safe character limit check (approx. 2,000-8,000 chars); if exceeded, prompt the user to share via `.imd` project file instead.

---

## 4. Workspace Layout and Desktop-First Ergonomics
- **Device Orientation:** Desktop-first (optimized for mouse and keyboard, with safe minimum viewport heights for 13-inch laptops at 125%-150% display scaling). Mobile browsers automatically fall back to a clean quick-preview mode.
- **Fixed Viewport Layout (No Page Scrolling):**
  - **Top Zone - The Stage (55%-60% viewport height):**
    - Floating central canvas with default **16:9** aspect ratio (switchable to **4:3** and **1:1**) over a neutral subtle dot-grid background.
    - Minimal **Floating Action Bar** containing: Undo/Redo, Aspect Ratio switcher, Focus/Fullscreen Preview toggle, Save/Projects trigger, Share Link, and **Export**.
  - **Bottom Zone - The Control Deck (40%-45% viewport height):**
    - Four horizontal tabs: **Data**, **Chart Type**, **Style**, and **Analysis**.
    - Uses precision controls (sliders, toggles, segmented controls) rather than deep nested dropdowns.
    - Includes an **Expand / Pop-out Table** button to temporarily enlarge the data grid when editing large datasets (dozens to hundreds of rows).
- **Keyboard Ergonomics:** Support spreadsheet-style navigation (`Tab`, `Enter`, Arrow keys), clipboard paste (`Ctrl+C` / `Ctrl+V`), and undo/redo history (`Ctrl+Z` / `Ctrl+Y`).
- **UI Theme vs. Canvas Background Separation:** Application interface Dark/Light mode (for user eye comfort) is strictly decoupled from the Chart Canvas background color (which affects exported output).

---

## 5. Data Workflow and Edge Case Handling
- **Interactive Empty State:** On first launch, the 16:9 canvas displays three quick-start actions: *Load Sample Data*, *Paste Data (CSV/Table)*, or *Start from Scratch*.
- **Multi-Source Input:** Direct inline table editing (`X`, `Y1`, `Y2`, etc.), direct copy-paste from Excel/Google Sheets, and client-side file upload for `.csv` and `.xlsx`.
- **Smart Data Sanitizer:**
  - Automatically detects regional decimal separators (comma `12,5` vs. dot `12.5`).
  - Ignores empty separator rows automatically.
  - One-click unit stripper converting mixed strings (e.g., `25 mg`, `80%`, `Rp 10.000`) into clean numeric values.
- **Data Edge Cases:**
  - **Time-Series Axis:** Automatically detects date/time formats (`01/11/2026`, `Jan 2026`, `08:00`) so X-axis spacing reflects true chronological intervals rather than flat text categories.
  - **1-Click Transpose:** Swaps rows and columns instantly when users paste horizontal tables.
  - **Missing Values Policy:** Explicit user control for empty cells on Line/Area charts: *Break/Gap* (default for scientific accuracy), *Connect* across gap, or *Treat as Zero*.
- **Replicate Auto-Calculation:** Optional replicate mode that aggregates raw repeated measurements per treatment group into Mean + Error (`SD` or `SEM`) automatically.
- **Real-Time Live Preview & Smart Mapping:** Every edit updates the SVG canvas smoothly in real time. Switching chart types automatically remaps X and Y columns and surfaces clear inline validation messages if data is incompatible (e.g., negative values in a Pie Chart).

---

## 6. Supported Chart Types and Multi-Chart Canvas
- **General & Presentation Charts:** Bar (Vertical & Horizontal), Line, Area, Pie, Donut.
- **Research & Advanced Charts:** Scatter / Dot Plot, Grouped Bar, Stacked Bar, Box Plot, Combo Chart (Bar + Line).
- **Multi-Chart Layout:** Split a single 16:9 canvas into **1x2 (Side-by-Side)** or **2x2 Grid** layouts to compare conditions (e.g., Control vs. Treatment, Before vs. After) in one unified exportable image.

---

## 7. Smart Axis Scaling System
Prevents excessive whitespace (dead space) on wide 16:9 canvases while preserving honest data representation:
- **Auto-Fit Mode (Default for Line & Scatter/Dot Plot):** Reads dataset min/max automatically, adds **5%-10% edge padding** so points/lines are never clipped, and rounds axis bounds to clean **nice numbers** (e.g., data range `12-87` scales to `10-90`).
- **Baseline 0 Mode (Default for Bar & Area Charts):** Locks the Y-axis origin to `0` so bar heights and filled areas remain visually accurate and non-misleading.
- **Manual Mode (Custom Min, Max, Step):** `Min` and `Max` inputs show `"Auto"` placeholders by default. Entering any numeric value switches to manual mode immediately. Includes an optional **Step / Interval** input and a 1-click **Reset to Auto** button.

---

## 8. Styling, Presets, Data Labels, and Collision Handling
- **Dual Style Presets (1-Click Context Switch):**
  - **Presentation Mode:** Modern high-contrast palettes, rounded bar corners, bold typography, minimal/hidden gridlines, transparent or dark canvas background support.
  - **Academic / Publication Mode:** Colorblind-safe palettes (e.g., Okabe-Ito) plus print-safe grayscale option, crisp X/Y axis lines with explicit tick marks, tight publication margins, zero decorative clutter.
- **Scientific Typography:** Full support for superscript and subscript notation in titles and axis labels (e.g., `CO_{2}` -> CO2 subscript, `m^{2}` -> m2 superscript, `pH`).
- **Data Labels:** Toggle exact values directly on bars, points, or pie slices, with configurable decimal precision and percentage formatting for Pie/Donut charts.
- **Visual Collision Handling:** Axis label rotation controls (`0°`, `45°`, `90°`) and automatic text wrapping so long category labels (e.g., scientific species names or department titles) never overlap.

---

## 9. Analytical Instruments and Canvas Annotations
- **Error Bars:** Plotted from dedicated SD or SEM error columns (or auto-calculated replicates).
- **Trendlines & Linear Regression:** Automatic linear regression overlay with toggles to display the equation (`y = mx + c`) and coefficient of determination (`R²`).
- **Logarithmic Scale:** Toggle log scaling for exponential datasets.
- **Reference Lines:** Horizontal or vertical target/threshold lines with custom labels and dashed/solid styling.
- **Auto-Summary Statistics Box:** Computes `Mean`, `Median`, `SD`, `Min`, `Max`, and sample size (`n`) automatically, with a toggle to pin the summary box onto a corner of the chart canvas.
- **Visual Annotation Layer:** Direct canvas overlay tools for adding **callout arrows**, **highlight boxes**, and **free text labels** without exporting to external design apps.

---

## 10. Vector Rendering and Export System
- **SVG-First Engine:** All charts render as pure vector SVG (not raster `<canvas>`) for razor-sharp lines, accurate scientific notation, and lossless scaling.
- **Font Integrity (Base64 Embedding):** Before exporting to PNG, SVG, or PDF, embed active subsetted web fonts directly via `@font-face` Base64 data URIs so exported files never fall back to default system fonts.
- **Export Outputs (100% Client-Side):**
  - **Copy Image (1-Click):** Copy high-res raster image directly to system clipboard.
  - **High-Res PNG:** Export at **2x or 3x scale (~300 DPI equivalent)** with explicit background selection (*Transparent*, *White*, or *Match Canvas*).
  - **Vector SVG:** Clean, editable SVG file for external vector editors.
  - **Vector PDF:** Print-ready vector document for reports, theses, and academic journals.