import {
  prepareSvgForExport,
  slugifyFilename,
  type ExportBackgroundMode,
} from '@/export/fontEmbedder';

export interface ExportPdfOptions {
  projectName: string;
  backgroundMode?: ExportBackgroundMode;
}

interface PdfFontBundle {
  regular: string | null;
  bold: string | null;
}

let cachedPdfFontsPromise: Promise<PdfFontBundle> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function fetchTtfAsBase64(assetUrl: string): Promise<string | null> {
  if (typeof fetch !== 'function' || !assetUrl) return null;
  if (assetUrl.startsWith('data:')) {
    const commaIdx = assetUrl.indexOf(',');
    return commaIdx >= 0 ? assetUrl.slice(commaIdx + 1) : null;
  }
  try {
    const response = await fetch(assetUrl);
    if (!response.ok) return null;
    const buffer = await response.arrayBuffer();
    return arrayBufferToBase64(buffer);
  } catch {
    return null;
  }
}

/**
 * Lazily loads Inter Regular & Bold TTF fonts ONLY when Vector PDF export is triggered.
 * Guarantees crisp Greek/math glyphs (μ, σ, ±, ²) inside jsPDF + svg2pdf.js output.
 */
async function loadPdfInterTtfFonts(): Promise<PdfFontBundle> {
  if (!cachedPdfFontsPromise) {
    cachedPdfFontsPromise = (async () => {
      try {
        const [regularMod, boldMod] = await Promise.all([
          import('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url'),
          import('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf?url'),
        ]);
        const [regular, bold] = await Promise.all([
          fetchTtfAsBase64(regularMod.default),
          fetchTtfAsBase64(boldMod.default),
        ]);
        return { regular, bold };
      } catch {
        return { regular: null, bold: null };
      }
    })();
  }
  return cachedPdfFontsPromise;
}

/**
 * Normalizes SVG font-family strings so svg2pdf.js matches registered Inter TTF
 * or standard PDF serif/monospace faces ('times' / 'courier').
 */
function normalizeSvgFontsForPdf(svg: SVGSVGElement, hasInterTtf: boolean): void {
  const nodes = [svg, ...Array.from(svg.querySelectorAll('[font-family], text, tspan, g'))];
  for (const el of nodes) {
    const attr = el.getAttribute('font-family');
    if (!attr) continue;
    if (/mono|consolas|jetbrains|courier/i.test(attr)) {
      el.setAttribute('font-family', 'courier');
    } else if (/georgia|times|(?<!sans-)serif/i.test(attr)) {
      el.setAttribute('font-family', 'times');
    } else if (hasInterTtf && /inter/i.test(attr)) {
      el.setAttribute('font-family', 'Inter');
    }
  }
}

/**
 * 100% Client-Side Vector PDF Exporter.
 * STRICT GUARDRAIL: `jspdf`, `svg2pdf.js`, and TTF fonts are NEVER imported at top level —
 * they are loaded dynamically ONLY when the user triggers PDF export.
 */
export async function exportPdfFile(
  svgElement: SVGSVGElement,
  { projectName, backgroundMode = 'match-canvas' }: ExportPdfOptions,
): Promise<string> {
  const effectiveBg: ExportBackgroundMode =
    backgroundMode === 'transparent' ? 'white' : backgroundMode;

  const [{ svg, width, height }, jspdfMod, svg2pdfMod, pdfFonts] = await Promise.all([
    prepareSvgForExport(svgElement, effectiveBg, false),
    import('jspdf'),
    import('svg2pdf.js'),
    loadPdfInterTtfFonts(),
  ]);

  const { jsPDF } = jspdfMod;
  const { svg2pdf } = svg2pdfMod;

  const orientation = width >= height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'pt',
    format: [width, height],
    compress: true,
  });

  let hasInterTtf = false;
  if (
    pdfFonts.regular &&
    typeof pdf.addFileToVFS === 'function' &&
    typeof pdf.addFont === 'function'
  ) {
    pdf.addFileToVFS('Inter-Regular.ttf', pdfFonts.regular);
    pdf.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    if (pdfFonts.bold) {
      pdf.addFileToVFS('Inter-Bold.ttf', pdfFonts.bold);
      pdf.addFont('Inter-Bold.ttf', 'Inter', 'bold');
    }
    if (typeof pdf.setFont === 'function') {
      pdf.setFont('Inter', 'normal');
    }
    hasInterTtf = true;
  }
  normalizeSvgFontsForPdf(svg, hasInterTtf);

  await svg2pdf(svg, pdf, {
    x: 0,
    y: 0,
    width,
    height,
  });

  const filename = `${slugifyFilename(projectName)}.pdf`;
  pdf.save(filename);
  return filename;
}
