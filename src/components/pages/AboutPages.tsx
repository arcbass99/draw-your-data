import type { MouseEvent } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  Moon,
  Sun,
} from 'lucide-react';
import { navigateTo, type AppRoute } from '@/app/router';
import { useUiStore, type AppLocale } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

interface FaqItem {
  q: string;
  a: string;
}

interface ReleaseEntry {
  version: string;
  title: string;
  badge: string;
  isLatest?: boolean;
  highlights: string[];
}

const FAQ_ITEMS: Record<AppLocale, FaqItem[]> = {
  id: [
    {
      q: 'Apakah data saya diunggah ke server?',
      a: 'Tidak. Draw Your Data berjalan 100% di sisi browser. Pengolahan data, perhitungan statistik, penyimpanan lokal (IndexedDB), hingga ekspor berkas berlangsung langsung di perangkat Anda dan tetap bisa digunakan secara offline.',
    },
    {
      q: 'Format grafik dan ekspor apa saja yang tersedia?',
      a: 'Tersedia 11 tipe grafik vektor SVG murni (Bar Vertikal, Bar Horizontal, Grouped Bar, Stacked Bar, Line, Area, Pie, Donut, Scatter, Box Plot, serta Combo dengan Dual Y-Axis). Grafik dapat diekspor ke PNG HD 2x/3x (~300 DPI), salin cepat ke clipboard, Vector SVG, dan Vector PDF.',
    },
    {
      q: 'Bagaimana cara menulis notasi ilmiah seperti CO₂ atau m²?',
      a: 'Tulis CO_{2} untuk subscript atau m^{2} untuk superscript pada Judul, Subjudul, Label Sumbu, nama seri, maupun anotasi. Notasi tersebut akan otomatis dirender sebagai tipografi ilmiah asli di dalam SVG.',
    },
    {
      q: 'Bagaimana cara memindahkan proyek ke perangkat lain?',
      a: 'Anda dapat mengunduh berkas proyek portabel (.imd) lewat Manajer Proyek, atau memakai tombol Bagikan untuk menghasilkan tautan URL terkompresi (#data=...) tanpa memerlukan server.',
    },
    {
      q: 'Apakah Draw Your Data gratis digunakan?',
      a: 'Ya, gratis sepenuhnya, tanpa perlu membuat akun, dan tanpa watermark pada hasil ekspor.',
    },
  ],
  en: [
    {
      q: 'Is my data uploaded to any server?',
      a: 'No. Draw Your Data runs 100% locally in your browser. Data cleaning, statistical calculations, local IndexedDB storage, and file exports happen directly on your device and continue to work offline.',
    },
    {
      q: 'Which chart types and export formats are supported?',
      a: 'There are 11 pure vector SVG chart types (Vertical Bar, Horizontal Bar, Grouped Bar, Stacked Bar, Line, Area, Pie, Donut, Scatter, Box Plot, and Dual Y-Axis Combo). Charts export cleanly to 2x/3x HD PNG (~300 DPI), 1-click clipboard copy, Vector SVG, and Vector PDF.',
    },
    {
      q: 'How do I write scientific notation such as CO₂ or m²?',
      a: 'Type CO_{2} for subscripts or m^{2} for superscripts in chart titles, subtitles, axis labels, series names, or annotations. They are rendered automatically as native SVG typography.',
    },
    {
      q: 'How can I move a project to another device?',
      a: 'Download a portable project file (.imd) from the Project Manager, or use the Share button to generate a compressed URL fragment (#data=...) without relying on any backend server.',
    },
    {
      q: 'Is Draw Your Data free to use?',
      a: 'Yes, it is completely free, requires no account, and adds no watermarks to exported charts.',
    },
  ],
};

const RELEASES: Record<AppLocale, ReleaseEntry[]> = {
  id: [
    {
      version: 'v0.4',
      title: 'Refined Precision Studio, Galeri Template & Uji Statistik Cepat',
      badge: 'Versi terbaru',
      isLatest: true,
      highlights: [
        'Pembaruan antarmuka bergaya Refined Precision Studio dengan palet warm porcelain (Light) dan deep obsidian (Dark), pencahayaan stage halus, bayangan kanvas berlapis, kapsul FloatingBar yang lebih lega, dan angka tabular presisi.',
        'Galeri Template Studio 1-klik di Empty State lengkap dengan pratinjau SVG mini (Jurnal Ilmiah, Slide Pitch Gelap, Sosmed 4:5, dan Riset Lab ANOVA).',
        'Fitur storytelling presentasi dan publikasi: footer Sumber / Catatan grafik (mendukung notasi CO_{2} dan m^{2}) serta Sorotan Fokus 1 Kategori pada Bar, Pie, Donut, dan Combo.',
        'Senjata riset ilmiah 100% client-side: Bracket Signifikansi (*, **, ***, ns) interaktif di kanvas dengan handle geser kiri-kanan, serta Uji Statistik Cepat (One-Way ANOVA, Welch t-test, dan Korelasi Pearson lengkap dengan p-value dan tombol + Bracket).',
      ],
    },
    {
      version: 'v0.3',
      title: 'Dukungan Bahasa Indonesia / Inggris & Preset Kanvas Publikasi',
      badge: 'Rilis sebelumnya',
      highlights: [
        'Tombol ganti bahasa antarmuka Indonesia / Inggris (ID / EN) di header Studio dan halaman informasi, tersimpan lokal di browser tanpa mengubah data tabel atau judul grafik pengguna.',
        'Preset ukuran kanvas baru untuk kebutuhan media sosial dan publikasi ilmiah: Portrait 4:5 (1080×1350), Story / Reels 9:16 (1080×1920), Jurnal 1-Kolom (1050×780, ~89mm), dan Jurnal 2-Kolom (2100×1050, ~178mm), di samping 16:9, 4:3, dan 1:1.',
        'Halaman About the App dan About the Developer kini sepenuhnya dwibahasa (ID / EN).',
      ],
    },
    {
      version: 'v0.2',
      title: 'Ergonomi Editor, Kustomisasi Grafik & Polish Publik',
      badge: 'Rilis sebelumnya',
      highlights: [
        'Warna kustom per seri (dan per irisan pada Pie/Donut) dilengkapi tombol Reset Warna.',
        'Pilihan font publikasi (Sans Inter, Serif Jurnal, Monospace) serta skala ukuran teks grafik (Kecil, Normal, Besar) yang konsisten di preview, SVG, PNG, dan PDF.',
        'Sortir urutan grafik non-destruktif (Asli, Naik, Turun) tanpa mengubah tabel asli, ditambah ekspor tabel bersih ke berkas .csv.',
        'Ergonomi editor baru: notifikasi toast visual, drag-and-drop berkas (.csv, .xlsx, .ods, .imd) langsung ke layar, garis pemisah panel yang bisa digeser, dan edit nama proyek langsung di header.',
        'Peningkatan web publik & PWA: banner preview Open Graph (1200×630), ikon PNG (192×192, 512×512, apple-touch-icon), robots.txt, sitemap.xml, dan pembaruan cache offline.',
      ],
    },
    {
      version: 'v0.1',
      title: 'Rilis Perdana',
      badge: 'Versi pertama',
      highlights: [
        '11 tipe grafik vektor SVG murni (Bar Vertikal, Bar Horizontal, Grouped Bar, Stacked Bar, Line, Area, Pie, Donut, Scatter, Box Plot, serta Combo dengan Dual Y-Axis) dan tata letak Multi-Chart (1×1, 1×2, 2×2).',
        'Pengolahan data langsung di tabel interaktif, termasuk Smart Paste dari Excel atau Google Sheets, unggah berkas .csv/.xlsx/.ods, pembersih satuan otomatis, pemisah desimal regional, deteksi tanggal (Time-Series), Transpose, dan pengaturan sel kosong.',
        'Fitur analisis dan tipografi ilmiah seperti notasi CO_{2} dan m^{2}, Error Bars (SD/SEM), perhitungan replikasi otomatis, Regresi Linear (R²), Garis Referensi (X/Y), skala logaritmik (Log10), dan kotak ringkasan statistik.',
        'Anotasi langsung di kanvas (panah, kotak sorotan, teks bebas), pemisahan tema aplikasi dan latar kanvas, penyimpanan otomatis di browser (IndexedDB), berkas proyek (.imd), template tema (.json), tautan berbagi (#data=...), ekspor PNG HD, SVG, dan PDF, serta dukungan akses offline (PWA).',
      ],
    },
  ],
  en: [
    {
      version: 'v0.4',
      title: 'Refined Precision Studio, Template Gallery & Quick Statistical Tests',
      badge: 'Latest release',
      isLatest: true,
      highlights: [
        'Refined Precision Studio visual refresh featuring warm porcelain (Light) and deep obsidian (Dark) surfaces, subtle ambient stage spotlight, layered canvas shadows, frosted FloatingBar capsules, and crisp tabular numerals.',
        '1-click Studio Template Gallery inside the Empty State with mini SVG previews (Academic Journal, Dark Pitch Slide, Social 4:5, and Lab Replicates ANOVA).',
        'Presentation and publication storytelling tools: chart Source / Footer captions (with CO_{2} and m^{2} scientific notation) and 1-category Focus Highlighting for Bar, Pie, Donut, and Combo charts.',
        '100% client-side research statistics: interactive Significance Brackets (*, **, ***, ns) with draggable endpoint handles, plus Quick Statistical Tests (One-Way ANOVA, Welch t-test, and Pearson Correlation with exact two-tailed p-values and 1-click + Bracket placement).',
      ],
    },
    {
      version: 'v0.3',
      title: 'Bilingual Indonesian / English UI & Publication Canvas Presets',
      badge: 'Previous release',
      highlights: [
        'Instant Indonesian / English (ID / EN) interface language switcher in the Studio header and info pages, persisted locally without modifying user datasets or chart titles.',
        'New publication and social media canvas size presets: Portrait 4:5 (1080×1350), Story / Reels 9:16 (1080×1920), Journal 1-Col (1050×780, ~89mm), and Journal 2-Col (2100×1050, ~178mm), alongside 16:9, 4:3, and 1:1.',
        'About the App and About the Developer pages are now fully bilingual (ID / EN).',
      ],
    },
    {
      version: 'v0.2',
      title: 'Editor Ergonomics, Chart Customization & Public Web Polish',
      badge: 'Previous release',
      highlights: [
        'Custom per-series colors (and per-slice colors for Pie/Donut) with a 1-click Reset Colors action.',
        'Publication font families (Sans Inter, Serif Journal, Monospace) and chart text scale (Small, Normal, Large) synced across live preview, SVG, PNG, and PDF exports.',
        'Non-destructive chart sorting (Original, Ascending, Descending) without altering your source table, plus clean CSV table export.',
        'New workspace ergonomics: visual toast notifications, global file drag-and-drop (.csv, .xlsx, .ods, .imd), resizable split-pane divider, and inline project renaming.',
        'Public web & PWA polish: Open Graph preview banner (1200×630), PNG app icons (192×192, 512×512, apple-touch-icon), robots.txt, sitemap.xml, and refreshed offline cache.',
      ],
    },
    {
      version: 'v0.1',
      title: 'Initial Release',
      badge: 'First release',
      highlights: [
        '11 pure SVG vector chart types (Vertical Bar, Horizontal Bar, Grouped Bar, Stacked Bar, Line, Area, Pie, Donut, Scatter, Box Plot, and Dual Y-Axis Combo) with Multi-Chart layouts (1×1, 1×2, 2×2).',
        'Interactive spreadsheet editor with Smart Paste from Excel or Google Sheets, .csv/.xlsx/.ods upload, 1-click unit stripper, regional decimal detection, Time-Series date parsing, Transpose, and missing-value policies.',
        'Scientific analysis and typography including CO_{2} and m^{2} notation, Error Bars (SD/SEM), auto replicate calculation, Linear Regression (R²), Reference Lines (X/Y), Log10 scale, and embedded summary stats.',
        'Canvas annotations (arrows, highlight boxes, free text), independent app and canvas themes, IndexedDB autosave, .imd project files, .json theme templates, serverless URL sharing (#data=...), HD PNG/SVG/PDF export, and offline PWA support.',
      ],
    },
  ],
};

const DEV_INTERESTS: Record<AppLocale, string[]> = {
  id: ['Biologi', 'Desain', 'AI', 'Pengembangan Web', 'Visualisasi Data'],
  en: ['Biology', 'Design', 'AI', 'Web Development', 'Data Visualization'],
};

function handleRouteLink(event: MouseEvent<HTMLAnchorElement>, route: AppRoute) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  navigateTo(route);
}

function AboutPageShell({
  activeRoute,
  children,
}: {
  activeRoute: '/about-the-app' | '/about-the-developer';
  children: React.ReactNode;
}) {
  const { t, locale } = useT();
  const resolvedAppTheme = useUiStore((s) => s.resolvedAppTheme);
  const toggleAppTheme = useUiStore((s) => s.toggleAppTheme);
  const toggleLocale = useUiStore((s) => s.toggleLocale);

  return (
    <div className="h-dvh w-full overflow-y-auto bg-[var(--imd-bg-stage)] text-[var(--imd-text-primary)]">
      <header className="sticky top-0 z-20 border-b border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a
            href="/"
            onClick={(e) => handleRouteLink(e, '/')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--imd-text-primary)] transition-colors hover:bg-[var(--imd-bg-hover)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.backToStudio}</span>
          </a>

          <nav aria-label="Navigasi halaman informasi" className="flex items-center gap-1">
            <a
              href="/about-the-app"
              onClick={(e) => handleRouteLink(e, '/about-the-app')}
              aria-current={activeRoute === '/about-the-app' ? 'page' : undefined}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                activeRoute === '/about-the-app'
                  ? 'bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                  : 'text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]'
              }`}
            >
              About the App
            </a>
            <a
              href="/about-the-developer"
              onClick={(e) => handleRouteLink(e, '/about-the-developer')}
              aria-current={activeRoute === '/about-the-developer' ? 'page' : undefined}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                activeRoute === '/about-the-developer'
                  ? 'bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                  : 'text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]'
              }`}
            >
              About the Developer
            </a>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t.languageSwitchAria}
              title={t.languageSwitchTitle}
              className="ml-1 inline-flex h-7 items-center justify-center rounded-md border border-[var(--imd-border-subtle)] px-2 text-[11px] font-bold uppercase text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleAppTheme}
              aria-label={t.uiThemeAria}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--imd-border-subtle)] text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
            >
              {resolvedAppTheme === 'dark' ? (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</main>
    </div>
  );
}

export function AboutAppPage() {
  const { t, locale } = useT();
  const releases = RELEASES[locale];
  const faqItems = FAQ_ITEMS[locale];

  return (
    <AboutPageShell activeRoute="/about-the-app">
      <div className="flex flex-col gap-10">
        {/* Intro */}
        <section>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--imd-text-primary)] sm:text-3xl">
            {t.aboutAppTitle}
          </h1>
          {locale === 'en' ? (
            <>
              <p className="mt-3 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
                <strong>Draw Your Data</strong> is a browser-based studio for building presentation
                and scientific publication charts. Every step, from data cleaning and statistical
                calculations to pure SVG vector exports, runs locally on your device without
                uploading data to any server.
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
                It is built to help students, researchers, and presenters turn tabular data into
                clean, accurate, publication-ready charts in seconds.
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
                <strong>Draw Your Data</strong> adalah aplikasi web untuk membuat grafik presentasi
                dan publikasi ilmiah langsung di browser. Seluruh proses pengolahan data,
                perhitungan statistik, hingga ekspor grafik berbasis vektor SVG berjalan secara
                lokal di perangkat Anda tanpa mengunggah data ke server.
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
                Aplikasi ini dirancang agar mahasiswa, peneliti, dan pembuat materi presentasi dapat
                mengubah data tabel menjadi grafik yang rapi, akurat, dan siap pakai dengan cepat.
              </p>
            </>
          )}
        </section>

        {/* Changelog / Version History */}
        <section className="border-t border-[var(--imd-border-subtle)] pt-8">
          <h2 className="text-base font-bold text-[var(--imd-text-primary)]">
            {t.devHistoryHeading}
          </h2>

          <div className="mt-4 flex flex-col gap-3.5">
            {releases.map((release) => (
              <div
                key={release.version}
                className={`rounded-xl border bg-[var(--imd-bg-elevated)] p-5 ${
                  release.isLatest
                    ? 'border-[var(--imd-accent)]/35'
                    : 'border-[var(--imd-border-subtle)]'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-xs font-bold ${
                        release.isLatest
                          ? 'bg-[var(--imd-accent)] text-[var(--imd-accent-text)]'
                          : 'bg-[var(--imd-bg-hover)] text-[var(--imd-text-primary)]'
                      }`}
                    >
                      {release.version}
                    </span>
                    <h3 className="text-sm font-semibold text-[var(--imd-text-primary)]">
                      {release.title}
                    </h3>
                  </div>
                  <span className="text-xs text-[var(--imd-text-muted)]">{release.badge}</span>
                </div>

                <ul className="mt-3.5 list-disc space-y-2 pl-5 text-xs leading-relaxed text-[var(--imd-text-secondary)]">
                  {release.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-[var(--imd-border-subtle)] pt-8">
          <h2 className="text-base font-bold text-[var(--imd-text-primary)]">{t.faqHeading}</h2>
          <div className="mt-4 divide-y divide-[var(--imd-border-subtle)] rounded-xl border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)]">
            {faqItems.map((item) => (
              <details key={item.q} className="group px-5 py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-[var(--imd-text-primary)] sm:text-sm">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[var(--imd-text-muted)] transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--imd-text-secondary)] sm:text-sm">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </AboutPageShell>
  );
}

export function AboutDeveloperPage() {
  const { t, locale } = useT();
  const interests = DEV_INTERESTS[locale];

  return (
    <AboutPageShell activeRoute="/about-the-developer">
      <section className="mx-auto max-w-xl py-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--imd-text-primary)] sm:text-2xl">
            Muhammad Nafis Alfa Rizky
          </h1>
          <p className="mt-1 text-xs text-[var(--imd-text-secondary)] sm:text-sm">
            {locale === 'en'
              ? 'Undergraduate Biology Student, Universitas Negeri Surabaya'
              : 'Mahasiswa S1 Biologi, Universitas Negeri Surabaya'}
          </p>
        </div>

        {locale === 'en' ? (
          <p className="mt-5 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
            <strong className="text-[var(--imd-text-primary)]">Muhammad Nafis Alfa Rizky</strong>{' '}
            is an undergraduate student in{' '}
            <strong className="text-[var(--imd-text-primary)]">
              Biology at Universitas Negeri Surabaya
            </strong>
            . His interests span biology, design, artificial intelligence (AI), web development, and
            scientific data visualization.
          </p>
        ) : (
          <p className="mt-5 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
            <strong className="text-[var(--imd-text-primary)]">Muhammad Nafis Alfa Rizky</strong>{' '}
            adalah mahasiswa{' '}
            <strong className="text-[var(--imd-text-primary)]">
              S1 Biologi di Universitas Negeri Surabaya
            </strong>
            . Ia memiliki minat di bidang biologi, desain, kecerdasan buatan (AI), pengembangan web,
            dan visualisasi data ilmiah.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-1.5">
          {interests.map((interest) => (
            <span
              key={interest}
              className="rounded-full border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-3 py-1 text-xs font-medium text-[var(--imd-text-secondary)]"
            >
              {interest}
            </span>
          ))}
        </div>

        <div className="mt-8 border-t border-[var(--imd-border-subtle)] pt-6">
          <a
            href="https://im-nafis.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--imd-accent)] px-4 py-2.5 text-xs font-semibold text-[var(--imd-accent-text)] transition-colors hover:bg-[var(--imd-accent-hover)] sm:text-sm"
          >
            <span>{t.visitPersonalWeb}</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </AboutPageShell>
  );
}
