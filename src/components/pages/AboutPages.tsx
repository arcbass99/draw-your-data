import type { MouseEvent } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  Moon,
  Sun,
} from 'lucide-react';
import { navigateTo, type AppRoute } from '@/app/router';
import { useUiStore } from '@/store/useUiStore';

const FAQ_ITEMS: { q: string; a: string }[] = [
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
];

const V02_HIGHLIGHTS: string[] = [
  'Warna kustom per seri (dan per irisan pada Pie/Donut) dilengkapi tombol Reset Warna.',
  'Pilihan font publikasi (Sans Inter, Serif Jurnal, Monospace) serta skala ukuran teks grafik (Kecil, Normal, Besar) yang konsisten di preview, SVG, PNG, dan PDF.',
  'Sortir urutan grafik non-destruktif (Asli, Naik, Turun) tanpa mengubah tabel asli, ditambah ekspor tabel bersih ke berkas .csv.',
  'Ergonomi editor baru: notifikasi toast visual, drag-and-drop berkas (.csv, .xlsx, .ods, .imd) langsung ke layar, garis pemisah panel yang bisa digeser, dan edit nama proyek langsung di header.',
  'Peningkatan web publik & PWA: banner preview Open Graph (1200×630), ikon PNG (192×192, 512×512, apple-touch-icon), robots.txt, sitemap.xml, dan pembaruan cache offline.',
];

const V01_HIGHLIGHTS: string[] = [
  '11 tipe grafik vektor SVG murni (Bar Vertikal, Bar Horizontal, Grouped Bar, Stacked Bar, Line, Area, Pie, Donut, Scatter, Box Plot, serta Combo dengan Dual Y-Axis) dan tata letak Multi-Chart (1×1, 1×2, 2×2).',
  'Pengolahan data langsung di tabel interaktif, termasuk Smart Paste dari Excel atau Google Sheets, unggah berkas .csv/.xlsx/.ods, pembersih satuan otomatis, pemisah desimal regional, deteksi tanggal (Time-Series), Transpose, dan pengaturan sel kosong.',
  'Fitur analisis dan tipografi ilmiah seperti notasi CO_{2} dan m^{2}, Error Bars (SD/SEM), perhitungan replikasi otomatis, Regresi Linear (R²), Garis Referensi (X/Y), skala logaritmik (Log10), dan kotak ringkasan statistik.',
  'Anotasi langsung di kanvas (panah, kotak sorotan, teks bebas), pemisahan tema aplikasi dan latar kanvas, penyimpanan otomatis di browser (IndexedDB), berkas proyek (.imd), template tema (.json), tautan berbagi (#data=...), ekspor PNG HD, SVG, dan PDF, serta dukungan akses offline (PWA).',
];

const DEV_INTERESTS = [
  'Biologi',
  'Desain',
  'AI',
  'Pengembangan Web',
  'Visualisasi Data',
];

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
  const resolvedAppTheme = useUiStore((s) => s.resolvedAppTheme);
  const toggleAppTheme = useUiStore((s) => s.toggleAppTheme);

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
            <span>Kembali ke Studio</span>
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
              onClick={toggleAppTheme}
              aria-label="Ganti tema terang atau gelap"
              className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--imd-border-subtle)] text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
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
  return (
    <AboutPageShell activeRoute="/about-the-app">
      <div className="flex flex-col gap-10">
        {/* Intro */}
        <section>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--imd-text-primary)] sm:text-3xl">
            Tentang Draw Your Data
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
            <strong>Draw Your Data</strong> adalah aplikasi web untuk membuat grafik presentasi dan
            publikasi ilmiah langsung di browser. Seluruh proses pengolahan data, perhitungan
            statistik, hingga ekspor grafik berbasis vektor SVG berjalan secara lokal di perangkat
            Anda tanpa mengunggah data ke server.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
            Aplikasi ini dirancang agar mahasiswa, peneliti, dan pembuat materi presentasi dapat
            mengubah data tabel menjadi grafik yang rapi, akurat, dan siap pakai dengan cepat.
          </p>
        </section>

        {/* Changelog / Version History */}
        <section className="border-t border-[var(--imd-border-subtle)] pt-8">
          <h2 className="text-base font-bold text-[var(--imd-text-primary)]">
            Riwayat Pengembangan
          </h2>

          <div className="mt-4 flex flex-col gap-3.5">
            <div className="rounded-xl border border-[var(--imd-accent)]/35 bg-[var(--imd-bg-elevated)] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--imd-accent)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--imd-accent-text)]">
                    v0.2
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--imd-text-primary)]">
                    Ergonomi Editor, Kustomisasi Grafik &amp; Polish Publik
                  </h3>
                </div>
                <span className="text-xs text-[var(--imd-text-muted)]">Versi terbaru</span>
              </div>

              <ul className="mt-3.5 list-disc space-y-2 pl-5 text-xs leading-relaxed text-[var(--imd-text-secondary)]">
                {V02_HIGHLIGHTS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--imd-bg-hover)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--imd-text-primary)]">
                    v0.1
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--imd-text-primary)]">
                    Rilis Perdana
                  </h3>
                </div>
                <span className="text-xs text-[var(--imd-text-muted)]">Versi pertama</span>
              </div>

              <ul className="mt-3.5 list-disc space-y-2 pl-5 text-xs leading-relaxed text-[var(--imd-text-secondary)]">
                {V01_HIGHLIGHTS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-[var(--imd-border-subtle)] pt-8">
          <h2 className="text-base font-bold text-[var(--imd-text-primary)]">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
          <div className="mt-4 divide-y divide-[var(--imd-border-subtle)] rounded-xl border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)]">
            {FAQ_ITEMS.map((item) => (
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
  return (
    <AboutPageShell activeRoute="/about-the-developer">
      <section className="mx-auto max-w-xl py-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--imd-text-primary)] sm:text-2xl">
            Muhammad Nafis Alfa Rizky
          </h1>
          <p className="mt-1 text-xs text-[var(--imd-text-secondary)] sm:text-sm">
            Mahasiswa S1 Biologi, Universitas Negeri Surabaya
          </p>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[var(--imd-text-secondary)]">
          <strong className="text-[var(--imd-text-primary)]">Muhammad Nafis Alfa Rizky</strong>{' '}
          adalah mahasiswa{' '}
          <strong className="text-[var(--imd-text-primary)]">
            S1 Biologi di Universitas Negeri Surabaya
          </strong>
          . Ia memiliki minat di bidang biologi, desain, kecerdasan buatan (AI), pengembangan web,
          dan visualisasi data ilmiah.
        </p>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {DEV_INTERESTS.map((interest) => (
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
            <span>Kunjungi Web Pribadi</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </AboutPageShell>
  );
}
