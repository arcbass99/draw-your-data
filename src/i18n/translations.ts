import { useUiStore, type AppLocale } from '@/store/useUiStore';

export interface Translations {
  // App shell
  mobileBanner: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  splitterAria: string;
  splitterTitle: string;
  splitterResetStatus: string;
  unsupportedFileStatus: string;
  closeNotification: string;

  // FloatingBar
  brandMenuAria: string;
  brandMenuTitle: string;
  editProjectNameAria: string;
  editProjectNameTitle: string;
  undoLabel: string;
  redoLabel: string;
  moreSizesLabel: string;
  moreSizesTitle: string;
  canvasBgWhite: string;
  canvasBgTransparent: string;
  canvasBgCycleTitle: string;
  uiThemeAria: string;
  uiThemeTitle: string;
  languageSwitchAria: string;
  languageSwitchTitle: string;
  annotateBtn: string;
  annotateAria: string;
  fullscreenAria: string;
  projectsAria: string;
  shareAria: string;
  copyImgAria: string;
  exportBtn: string;
  exportAria: string;

  // EmptyState
  emptyHeading: string;
  emptySubheading: string;
  sampleCardTitle: string;
  sampleCardSub: string;
  pasteCardTitle: string;
  pasteCardSub: string;
  scratchCardTitle: string;
  scratchCardSub: string;
  resumeRecent: string;

  // ControlDeck Tabs
  tabData: string;
  tabChartType: string;
  tabStyle: string;
  tabAnalysis: string;
  expandTable: string;
  expandedTableTitle: string;
  expandedTableDesc: string;

  // DataTab
  emptyDataHint: string;
  uploadFileBtn: string;
  addRowBtn: string;
  addColBtn: string;
  pasteBtn: string;
  transposeBtn: string;
  exportCsvBtn: string;
  stripUnitsPrefix: string;
  removeEmptyRowsPrefix: string;
  removeEmptyRowsSuffix: string;
  decimalLabel: string;
  decimalAuto: string;
  decimalDot: string;
  decimalComma: string;
  missingLabel: string;
  missingBreak: string;
  missingConnect: string;
  missingZero: string;
  samplePlaceholder: string;
  resetDatasetTitle: string;

  // ChartTypeTab
  layoutHeading: string;
  layoutSingle: string;
  layout1x2: string;
  layout2x2: string;
  activeSlotLabel: string;
  activeSeriesLabel: string;
  groupGeneral: string;
  groupResearch: string;

  // StyleTab
  canvasBgHeading: string;
  canvasSizeHeading: string;
  customLabel: string;
  appThemeHeading: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  presetHeading: string;
  presetPresentation: string;
  presetAcademic: string;
  paletteHeading: string;
  customColorSeries: string;
  customColorSlice: string;
  resetColorsBtn: string;
  typographyHeading: string;
  chartTitleLabel: string;
  chartSubtitleLabel: string;
  sourceNoteLabel: string;
  sourceNotePlaceholder: string;
  highlightCategoryLabel: string;
  highlightAllOption: string;
  fontLabel: string;
  textScaleLabel: string;
  scaleSmall: string;
  scaleNormal: string;
  scaleLarge: string;
  gridlinesLabel: string;
  tickMarksLabel: string;
  dataLabelsLabel: string;
  percentLabel: string;
  decimalsLabel: string;
  legendLabel: string;
  legendTopRight: string;
  legendTop: string;
  legendNone: string;
  radiusLabel: string;
  rotationXLabel: string;
  autoWrapLabel: string;
  sortOrderLabel: string;
  sortNone: string;
  sortAsc: string;
  sortDesc: string;

  // AnalysisTab
  axisScaleHeading: string;
  resetAutoBtn: string;
  logScaleLabel: string;
  xAxisLabelField: string;
  yAxisLabelField: string;
  dualYLabel: string;
  y2AxisLabelField: string;
  errorRegHeading: string;
  showErrorBarsLabel: string;
  replicateModeLabel: string;
  linearRegLabel: string;
  equationLabel: string;
  rSquaredLabel: string;
  summaryBoxLabel: string;
  posBottomRight: string;
  posTopRight: string;
  posTopLeft: string;
  posBottomLeft: string;
  refLinesHeading: string;
  refValuePlaceholder: string;
  refLabelPlaceholder: string;
  refDashedLabel: string;
  addRefLineBtn: string;
  noRefLinesHint: string;
  quickStatsHeading: string;
  quickStatsHint: string;
  addBracketBtn: string;

  // AnnotationToolbar
  annArrow: string;
  annBox: string;
  annText: string;
  annBracket: string;
  annPlaceholder: string;

  // Modals
  closeBtn: string;
  cancelBtn: string;
  exportModalTitle: string;
  exportModalDesc: string;
  quickCopyHeading: string;
  quickCopySub: string;
  copyImg1Click: string;
  copiedText: string;
  fileFormatHeading: string;
  pngScaleHeading: string;
  outputBgHeading: string;
  bgMatchCanvas: string;
  bgWhite: string;
  bgTransparent: string;
  downloadPrefix: string;
  preparingText: string;
  supportPreTitle: string;
  supportPreCta: string;
  postDownloadHeading: string;
  postDownloadSupportTitle: string;
  postDownloadSupportBody: string;
  postDownloadSupportCta: string;
  exportAnotherBtn: string;
  doneBtn: string;
  copySuccessHeadline: string;
  copySupportPopupBody: string;

  projectsModalTitle: string;
  projectsModalDesc: string;
  activeProjectName: string;
  saveBtn: string;
  newProjectBtn: string;
  portableProjectTitle: string;
  portableProjectDesc: string;
  exportImdBtn: string;
  importImdBtn: string;
  themeTemplateTitle: string;
  themeTemplateDesc: string;
  exportThemeBtn: string;
  applyThemeBtn: string;
  savedProjectsHeading: string;
  noSavedProjects: string;
  activeBadge: string;
  openBtn: string;

  shareModalTitle: string;
  shareModalDesc: string;
  shareLinkReady: string;
  copyLinkBtn: string;
  shareHint: string;
  downloadImdBtn: string;

  pasteModalTitle: string;
  pasteModalDesc: string;
  tabularDataLabel: string;
  loadToCanvasBtn: string;

  // About Pages
  backToStudio: string;
  aboutAppTitle: string;
  devHistoryHeading: string;
  faqHeading: string;
  visitPersonalWeb: string;
}

export const TRANSLATIONS: Record<AppLocale, Translations> = {
  id: {
    mobileBanner:
      'Mode pratinjau cepat. Buka di layar desktop untuk penyuntingan yang lebih optimal.',
    dropzoneTitle: 'Lepaskan berkas di sini untuk memuat',
    dropzoneSubtitle:
      'Mendukung .csv, .tsv, .xlsx, .ods, proyek .imd, dan template tema .json',
    splitterAria: 'Ubah tinggi area grafik dan panel kontrol',
    splitterTitle: 'Seret untuk mengubah tinggi panel (klik ganda untuk reset)',
    splitterResetStatus: 'Tinggi panel dikembalikan ke posisi awal',
    unsupportedFileStatus:
      'Format berkas tidak didukung. Gunakan .csv, .xlsx, .ods, .imd, atau .json.',
    closeNotification: 'Tutup notifikasi',

    brandMenuAria: 'Draw Your Data, buka menu informasi aplikasi dan pengembang',
    brandMenuTitle: 'Tentang Draw Your Data dan Pengembang',
    editProjectNameAria: 'Edit nama proyek',
    editProjectNameTitle: 'Klik untuk mengganti nama proyek',
    undoLabel: 'Urungkan (Ctrl+Z)',
    redoLabel: 'Ulangi (Ctrl+Y)',
    moreSizesLabel: 'Preset',
    moreSizesTitle: 'Ukuran publikasi jurnal & media sosial (4:5, 9:16, Jurnal)',
    canvasBgWhite: 'Putih',
    canvasBgTransparent: 'Transparan',
    canvasBgCycleTitle: 'Ganti latar kanvas (Putih / Gelap / Transparan)',
    uiThemeAria: 'Mode gelap antarmuka aplikasi',
    uiThemeTitle: 'Ganti tema antarmuka aplikasi (tidak memengaruhi warna kanvas)',
    languageSwitchAria: 'Ganti bahasa aplikasi (Indonesia / English)',
    languageSwitchTitle: 'Ganti bahasa antarmuka (ID / EN)',
    annotateBtn: 'Anotasi',
    annotateAria: 'Anotasi kanvas (panah, sorotan, teks)',
    fullscreenAria: 'Pratinjau fokus layar penuh',
    projectsAria: 'Manajer proyek lokal & template',
    shareAria: 'Bagikan tautan proyek',
    copyImgAria: 'Salin gambar grafik (1-Klik)',
    exportBtn: 'Ekspor',
    exportAria: 'Ekspor grafik (Ctrl+E)',

    emptyHeading: 'Mulai Visualisasi Data Anda',
    emptySubheading: 'Berjalan 100% di browser. Pilih salah satu cara cepat di bawah ini.',
    sampleCardTitle: 'Data Contoh',
    sampleCardSub: 'Dataset siap pakai',
    pasteCardTitle: 'Paste Data',
    pasteCardSub: 'Excel / CSV',
    scratchCardTitle: 'Mulai dari Nol',
    scratchCardSub: 'Tabel kosong X & Y',
    resumeRecent: 'Lanjutkan terakhir:',

    tabData: 'Data',
    tabChartType: 'Tipe Grafik',
    tabStyle: 'Gaya',
    tabAnalysis: 'Analisis',
    expandTable: 'Perluas Tabel',
    expandedTableTitle: 'Editor Tabel Data Diperluas',
    expandedTableDesc:
      'Sunting dataset berukuran besar dengan ruang pandang lebih lega. Perubahan langsung tersinkronisasi ke kanvas.',

    emptyDataHint:
      'Pilih jalur cepat pada kanvas di atas, atau unggah langsung file spreadsheet dari komputer Anda:',
    uploadFileBtn: 'Unggah File .CSV / .XLSX / .ODS',
    addRowBtn: 'Baris',
    addColBtn: 'Kolom',
    pasteBtn: 'Paste',
    transposeBtn: 'Transpose',
    exportCsvBtn: 'Ekspor CSV',
    stripUnitsPrefix: 'Bersihkan Satuan',
    removeEmptyRowsPrefix: 'Hapus',
    removeEmptyRowsSuffix: 'Baris Kosong',
    decimalLabel: 'Desimal',
    decimalAuto: 'Auto',
    decimalDot: 'Titik (12.5)',
    decimalComma: 'Koma (12,5)',
    missingLabel: 'Kosong',
    missingBreak: 'Putus (Gap)',
    missingConnect: 'Hubungkan',
    missingZero: 'Anggap 0',
    samplePlaceholder: 'Contoh Dataset…',
    resetDatasetTitle: 'Kosongkan dan kembali ke Empty State',

    layoutHeading: 'Tata Letak Multi-Chart',
    layoutSingle: '1×1 Tunggal',
    layout1x2: '1×2 Berdampingan',
    layout2x2: '2×2 Grid',
    activeSlotLabel: 'Slot aktif:',
    activeSeriesLabel: 'Seri Y Aktif:',
    groupGeneral: 'Presentasi & Umum',
    groupResearch: 'Riset & Lanjutan',

    canvasBgHeading: 'Latar Kanvas Grafik (Ekspor)',
    canvasSizeHeading: 'Ukuran Kanvas (Slide / Sosmed / Jurnal)',
    customLabel: 'Kustom',
    appThemeHeading: 'Tema Antarmuka Aplikasi (Layar)',
    themeSystem: 'Sistem',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    presetHeading: 'Preset Gaya 1-Klik',
    presetPresentation: 'Presentasi',
    presetAcademic: 'Akademik',
    paletteHeading: 'Palet Warna Seri',
    customColorSeries: 'Warna per Seri',
    customColorSlice: 'Warna per Irisan',
    resetColorsBtn: 'Reset Warna',
    typographyHeading: 'Tipografi, Label & Anti-Tumpuk',
    chartTitleLabel: 'Judul (CO_{2}, m^{2})',
    chartSubtitleLabel: 'Subjudul',
    sourceNoteLabel: 'Sumber / Catatan',
    sourceNotePlaceholder: 'Sumber: Data Lab 2026',
    highlightCategoryLabel: 'Sorotan:',
    highlightAllOption: 'Semua (Normal)',
    fontLabel: 'Font',
    textScaleLabel: 'Teks:',
    scaleSmall: 'Kecil',
    scaleNormal: 'Normal',
    scaleLarge: 'Besar',
    gridlinesLabel: 'Gridlines',
    tickMarksLabel: 'Tick Marks',
    dataLabelsLabel: 'Label Data',
    percentLabel: 'Persen (%)',
    decimalsLabel: 'Desimal',
    legendLabel: 'Legenda',
    legendTopRight: 'Kanan-Atas',
    legendTop: 'Tengah-Atas',
    legendNone: 'Sembunyikan',
    radiusLabel: 'Sudut',
    rotationXLabel: 'Rotasi X:',
    autoWrapLabel: 'Auto-Wrap Label',
    sortOrderLabel: 'Urutan Grafik:',
    sortNone: 'Asli',
    sortAsc: 'Naik',
    sortDesc: 'Turun',

    axisScaleHeading: 'Skala Sumbu & Logaritmik',
    resetAutoBtn: 'Reset ke Auto',
    logScaleLabel: 'Skala Logaritmik Sumbu Y (Log10)',
    xAxisLabelField: 'Label Sumbu X',
    yAxisLabelField: 'Label Sumbu Y',
    dualYLabel: 'Sumbu Y Kanan (Dual Axis)',
    y2AxisLabelField: 'Label Sumbu Y Kanan',
    errorRegHeading: 'Error Bars, Replikasi & Regresi Linear',
    showErrorBarsLabel: 'Tampilkan Error Bars (SD / SEM)',
    replicateModeLabel: 'Auto-Hitung Replikasi (Mean ± Galat)',
    linearRegLabel: 'Garis Tren Regresi Linear',
    equationLabel: 'Persamaan (y = mx + c)',
    rSquaredLabel: 'Tampilkan R²',
    summaryBoxLabel: 'Sematkan Kotak Statistik',
    posBottomRight: 'Kanan-Bawah',
    posTopRight: 'Kanan-Atas',
    posTopLeft: 'Kiri-Atas',
    posBottomLeft: 'Kiri-Bawah',
    refLinesHeading: 'Garis Referensi / Threshold',
    refValuePlaceholder: 'Nilai',
    refLabelPlaceholder: 'Label',
    refDashedLabel: 'Garis Putus-putus',
    addRefLineBtn: 'Tambah Garis',
    noRefLinesHint: 'Belum ada garis target. Masukkan angka nilai lalu klik Tambah Garis.',
    quickStatsHeading: 'Uji Statistik Cepat',
    quickStatsHint: 'Butuh minimal 2 kelompok data atau 3 pasang X-Y numerik.',
    addBracketBtn: '+ Bracket',

    annArrow: 'Panah',
    annBox: 'Kotak',
    annText: 'Teks',
    annBracket: 'Bracket',
    annPlaceholder: 'Label anotasi',

    closeBtn: 'Tutup',
    cancelBtn: 'Batal',
    exportModalTitle: 'Ekspor Grafik (100% Client-Side)',
    exportModalDesc:
      'Unduh vektor SVG/PDF siap publikasi atau PNG resolusi tinggi tanpa unggah ke server.',
    quickCopyHeading: 'Salin Cepat ke Slide / Dokumen',
    quickCopySub:
      'Salin gambar PNG 2x langsung ke clipboard untuk ditempel ke PowerPoint / Docs.',
    copyImg1Click: 'Salin Gambar (1-Klik)',
    copiedText: 'Tersalin!',
    fileFormatHeading: 'Format Berkas',
    pngScaleHeading: 'Resolusi Skala PNG',
    outputBgHeading: 'Latar Belakang Output',
    bgMatchCanvas: 'Sesuai Kanvas',
    bgWhite: 'Putih Bersih',
    bgTransparent: 'Transparan',
    downloadPrefix: 'Unduh',
    preparingText: 'Menyiapkan...',
    supportPreTitle:
      'Suka dengan Draw Your Data? Traktir kopi biar developer makin semangat berkarya.',
    supportPreCta: 'Dukung di Trakteer',
    postDownloadHeading: 'Grafik Berhasil Diunduh!',
    postDownloadSupportTitle: 'Grafik siap dipakai! Mau traktir developer?',
    postDownloadSupportBody:
      'Draw Your Data dibuat gratis tanpa watermark. Dukungan kecil dari Anda bikin developer makin semangat mengembangkan fitur baru berikutnya.',
    postDownloadSupportCta: 'Traktir Kopi di Trakteer',
    exportAnotherBtn: 'Ekspor Format Lain',
    doneBtn: 'Selesai',
    copySuccessHeadline: 'Gambar grafik disalin ke clipboard',
    copySupportPopupBody:
      'Jangan lupa dukung developer biar makin semangat mengembangkan fitur baru berikutnya!',

    projectsModalTitle: 'Manajer Proyek Lokal & Template Tema',
    projectsModalDesc:
      'Auto-save 100% lokal di IndexedDB browser Anda, atau cadangkan ke file portabel .imd / template tema .json.',
    activeProjectName: 'Nama Proyek Aktif',
    saveBtn: 'Simpan',
    newProjectBtn: 'Proyek Baru',
    portableProjectTitle: 'Berkas Proyek Portabel (.imd)',
    portableProjectDesc:
      'Menyertakan seluruh dataset, grafik, skala, gaya, dan anotasi dalam 1 berkas.',
    exportImdBtn: 'Ekspor .imd',
    importImdBtn: 'Impor .imd / .json',
    themeTemplateTitle: 'Template Tema Kustom (.json)',
    themeTemplateDesc:
      'Hanya memindahkan palet, tipografi, latar kanvas, dan gaya tanpa menimpa data.',
    exportThemeBtn: 'Ekspor Tema',
    applyThemeBtn: 'Terapkan Tema',
    savedProjectsHeading: 'Proyek Tersimpan di Browser',
    noSavedProjects:
      'Belum ada proyek tersimpan lokal. Mulai buat grafik atau klik Simpan di atas.',
    activeBadge: 'Aktif',
    openBtn: 'Buka',

    shareModalTitle: 'Bagikan Proyek (Tautan URL Serverless)',
    shareModalDesc:
      'Seluruh state proyek dikompresi ke fragmen URL #data=... secara client-side tanpa pernah dikirim ke server.',
    shareLinkReady: 'Tautan Siap Dibagikan',
    copyLinkBtn: 'Salin Tautan',
    shareHint:
      'Penerima yang membuka tautan ini akan langsung memuat dataset, gaya, dan anotasi yang sama persis di browser mereka.',
    downloadImdBtn: 'Unduh File Proyek (.imd)',

    pasteModalTitle: 'Smart Paste Data (Excel / Google Sheets / CSV)',
    pasteModalDesc:
      'Mendukung TSV, CSV, titik koma, deteksi desimal koma/titik, penghapusan baris kosong otomatis, serta deteksi Time-Series.',
    tabularDataLabel: 'Data Tabular',
    loadToCanvasBtn: 'Muat ke Kanvas',

    backToStudio: 'Kembali ke Studio',
    aboutAppTitle: 'Tentang Draw Your Data',
    devHistoryHeading: 'Riwayat Pengembangan',
    faqHeading: 'Pertanyaan yang Sering Diajukan (FAQ)',
    visitPersonalWeb: 'Kunjungi Web Pribadi',
  },

  en: {
    mobileBanner: 'Quick preview mode. Open on a desktop screen for the best editing experience.',
    dropzoneTitle: 'Drop your file here to load',
    dropzoneSubtitle: 'Supports .csv, .tsv, .xlsx, .ods, .imd projects, and .json theme templates',
    splitterAria: 'Resize chart stage and control deck height',
    splitterTitle: 'Drag to resize panels (double-click to reset)',
    splitterResetStatus: 'Panel height reset to default',
    unsupportedFileStatus:
      'Unsupported file format. Please use .csv, .xlsx, .ods, .imd, or .json.',
    closeNotification: 'Close notification',

    brandMenuAria: 'Draw Your Data, open app and developer menu',
    brandMenuTitle: 'About Draw Your Data & Developer',
    editProjectNameAria: 'Edit project name',
    editProjectNameTitle: 'Click to rename project',
    undoLabel: 'Undo (Ctrl+Z)',
    redoLabel: 'Redo (Ctrl+Y)',
    moreSizesLabel: 'Presets',
    moreSizesTitle: 'Journal & social media canvas presets (4:5, 9:16, Journal)',
    canvasBgWhite: 'White',
    canvasBgTransparent: 'Transparent',
    canvasBgCycleTitle: 'Cycle canvas background (White / Dark / Transparent)',
    uiThemeAria: 'Application dark mode',
    uiThemeTitle: 'Switch app interface theme (independent from chart canvas)',
    languageSwitchAria: 'Switch app language (Indonesian / English)',
    languageSwitchTitle: 'Switch interface language (ID / EN)',
    annotateBtn: 'Annotate',
    annotateAria: 'Canvas annotations (arrow, highlight, text)',
    fullscreenAria: 'Fullscreen focus preview',
    projectsAria: 'Local project manager & templates',
    shareAria: 'Share project link',
    copyImgAria: 'Copy chart image (1-Click)',
    exportBtn: 'Export',
    exportAria: 'Export chart (Ctrl+E)',

    emptyHeading: 'Start Visualizing Your Data',
    emptySubheading: 'Runs 100% in your browser. Choose a quick-start option below.',
    sampleCardTitle: 'Sample Data',
    sampleCardSub: 'Ready-to-use dataset',
    pasteCardTitle: 'Paste Data',
    pasteCardSub: 'Excel / CSV',
    scratchCardTitle: 'Start Blank',
    scratchCardSub: 'Empty X & Y table',
    resumeRecent: 'Resume recent:',

    tabData: 'Data',
    tabChartType: 'Chart Type',
    tabStyle: 'Style',
    tabAnalysis: 'Analysis',
    expandTable: 'Expand Table',
    expandedTableTitle: 'Expanded Data Table Editor',
    expandedTableDesc:
      'Edit larger datasets comfortably with live synchronization to the chart canvas.',

    emptyDataHint:
      'Choose a quick-start path on the canvas above, or upload a spreadsheet directly from your computer:',
    uploadFileBtn: 'Upload .CSV / .XLSX / .ODS File',
    addRowBtn: 'Row',
    addColBtn: 'Column',
    pasteBtn: 'Paste',
    transposeBtn: 'Transpose',
    exportCsvBtn: 'Export CSV',
    stripUnitsPrefix: 'Clean Units',
    removeEmptyRowsPrefix: 'Remove',
    removeEmptyRowsSuffix: 'Empty Rows',
    decimalLabel: 'Decimal',
    decimalAuto: 'Auto',
    decimalDot: 'Dot (12.5)',
    decimalComma: 'Comma (12,5)',
    missingLabel: 'Missing',
    missingBreak: 'Gap',
    missingConnect: 'Connect',
    missingZero: 'Treat as 0',
    samplePlaceholder: 'Sample Datasets…',
    resetDatasetTitle: 'Clear and return to Empty State',

    layoutHeading: 'Multi-Chart Layout',
    layoutSingle: '1×1 Single',
    layout1x2: '1×2 Side-by-Side',
    layout2x2: '2×2 Grid',
    activeSlotLabel: 'Active slot:',
    activeSeriesLabel: 'Active Y Series:',
    groupGeneral: 'Presentation & General',
    groupResearch: 'Research & Advanced',

    canvasBgHeading: 'Chart Canvas Background (Export)',
    canvasSizeHeading: 'Canvas Size (Slide / Social / Journal)',
    customLabel: 'Custom',
    appThemeHeading: 'App Interface Theme (Screen)',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    presetHeading: '1-Click Style Presets',
    presetPresentation: 'Presentation',
    presetAcademic: 'Academic',
    paletteHeading: 'Series Color Palette',
    customColorSeries: 'Color per Series',
    customColorSlice: 'Color per Slice',
    resetColorsBtn: 'Reset Colors',
    typographyHeading: 'Typography, Labels & Anti-Overlap',
    chartTitleLabel: 'Title (CO_{2}, m^{2})',
    chartSubtitleLabel: 'Subtitle',
    sourceNoteLabel: 'Source / Note',
    sourceNotePlaceholder: 'Source: Lab Dataset 2026',
    highlightCategoryLabel: 'Focus:',
    highlightAllOption: 'All (Normal)',
    fontLabel: 'Font',
    textScaleLabel: 'Text:',
    scaleSmall: 'Small',
    scaleNormal: 'Normal',
    scaleLarge: 'Large',
    gridlinesLabel: 'Gridlines',
    tickMarksLabel: 'Tick Marks',
    dataLabelsLabel: 'Data Labels',
    percentLabel: 'Percent (%)',
    decimalsLabel: 'Decimals',
    legendLabel: 'Legend',
    legendTopRight: 'Top-Right',
    legendTop: 'Top-Center',
    legendNone: 'Hide',
    radiusLabel: 'Radius',
    rotationXLabel: 'X Rotation:',
    autoWrapLabel: 'Auto-Wrap Labels',
    sortOrderLabel: 'Chart Order:',
    sortNone: 'Original',
    sortAsc: 'Asc',
    sortDesc: 'Desc',

    axisScaleHeading: 'Axis Scale & Logarithmic',
    resetAutoBtn: 'Reset to Auto',
    logScaleLabel: 'Y-Axis Logarithmic Scale (Log10)',
    xAxisLabelField: 'X-Axis Label',
    yAxisLabelField: 'Y-Axis Label',
    dualYLabel: 'Right Y-Axis (Dual Axis)',
    y2AxisLabelField: 'Right Y-Axis Label',
    errorRegHeading: 'Error Bars, Replicates & Linear Regression',
    showErrorBarsLabel: 'Show Error Bars (SD / SEM)',
    replicateModeLabel: 'Auto-Calc Replicates (Mean ± Error)',
    linearRegLabel: 'Linear Regression Trendline',
    equationLabel: 'Equation (y = mx + c)',
    rSquaredLabel: 'Show R²',
    summaryBoxLabel: 'Embed Summary Stats Box',
    posBottomRight: 'Bottom-Right',
    posTopRight: 'Top-Right',
    posTopLeft: 'Top-Left',
    posBottomLeft: 'Bottom-Left',
    refLinesHeading: 'Reference / Threshold Lines',
    refValuePlaceholder: 'Value',
    refLabelPlaceholder: 'Label',
    refDashedLabel: 'Dashed Line',
    addRefLineBtn: 'Add Line',
    noRefLinesHint: 'No target lines yet. Enter a numeric value and click Add Line.',
    quickStatsHeading: 'Quick Statistical Test',
    quickStatsHint: 'Needs at least 2 numeric groups or 3 numeric X-Y pairs.',
    addBracketBtn: '+ Bracket',

    annArrow: 'Arrow',
    annBox: 'Box',
    annText: 'Text',
    annBracket: 'Bracket',
    annPlaceholder: 'Annotation label',

    closeBtn: 'Close',
    cancelBtn: 'Cancel',
    exportModalTitle: 'Export Chart (100% Client-Side)',
    exportModalDesc:
      'Download publication-ready vector SVG/PDF or high-res PNG without uploading data.',
    quickCopyHeading: 'Quick Copy to Slides / Docs',
    quickCopySub: 'Copy a 2x PNG image directly to your clipboard for PowerPoint or Docs.',
    copyImg1Click: 'Copy Image (1-Click)',
    copiedText: 'Copied!',
    fileFormatHeading: 'File Format',
    pngScaleHeading: 'PNG Scale Resolution',
    outputBgHeading: 'Output Background',
    bgMatchCanvas: 'Match Canvas',
    bgWhite: 'Clean White',
    bgTransparent: 'Transparent',
    downloadPrefix: 'Download',
    preparingText: 'Preparing...',
    supportPreTitle:
      'Enjoying Draw Your Data? Buy the developer a coffee to keep new features coming.',
    supportPreCta: 'Support on Trakteer',
    postDownloadHeading: 'Chart Downloaded!',
    postDownloadSupportTitle: 'Your chart is ready! Support the developer?',
    postDownloadSupportBody:
      'Draw Your Data is free with zero watermarks. Even a small tip keeps the developer energized to build more helpful features.',
    postDownloadSupportCta: 'Buy a Coffee on Trakteer',
    exportAnotherBtn: 'Export Another Format',
    doneBtn: 'Done',
    copySuccessHeadline: 'Chart image copied to clipboard',
    copySupportPopupBody:
      "Don't forget to support the developer to keep new features coming!",

    projectsModalTitle: 'Local Project Manager & Theme Templates',
    projectsModalDesc:
      'Auto-saved locally in browser IndexedDB, or back up to portable .imd files and .json themes.',
    activeProjectName: 'Active Project Name',
    saveBtn: 'Save',
    newProjectBtn: 'New Project',
    portableProjectTitle: 'Portable Project File (.imd)',
    portableProjectDesc:
      'Includes the full dataset, charts, scales, styling, and annotations in one file.',
    exportImdBtn: 'Export .imd',
    importImdBtn: 'Import .imd / .json',
    themeTemplateTitle: 'Custom Theme Template (.json)',
    themeTemplateDesc:
      'Transfers palette, typography, canvas background, and style without overwriting data.',
    exportThemeBtn: 'Export Theme',
    applyThemeBtn: 'Apply Theme',
    savedProjectsHeading: 'Saved in Browser',
    noSavedProjects: 'No locally saved projects yet. Start creating a chart or click Save above.',
    activeBadge: 'Active',
    openBtn: 'Open',

    shareModalTitle: 'Share Project (Serverless URL Link)',
    shareModalDesc:
      'Your entire project state is compressed client-side into a #data=... URL fragment without touching any server.',
    shareLinkReady: 'Share Link Ready',
    copyLinkBtn: 'Copy Link',
    shareHint:
      'Anyone opening this link loads the exact same dataset, style, and annotations locally in their browser.',
    downloadImdBtn: 'Download Project File (.imd)',

    pasteModalTitle: 'Smart Paste Data (Excel / Google Sheets / CSV)',
    pasteModalDesc:
      'Supports TSV, CSV, semicolons, regional comma/dot decimals, blank-row cleanup, and Time-Series detection.',
    tabularDataLabel: 'Tabular Data',
    loadToCanvasBtn: 'Load to Canvas',

    backToStudio: 'Back to Studio',
    aboutAppTitle: 'About Draw Your Data',
    devHistoryHeading: 'Version History',
    faqHeading: 'Frequently Asked Questions (FAQ)',
    visitPersonalWeb: 'Visit Personal Website',
  },
};

export function useT(): { t: Translations; locale: AppLocale } {
  const locale = useUiStore((s) => s.locale);
  return { t: TRANSLATIONS[locale], locale };
}
