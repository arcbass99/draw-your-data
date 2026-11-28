import {
  prepareSvgForExport,
  slugifyFilename,
  triggerBlobDownload,
  type ExportBackgroundMode,
} from '@/export/fontEmbedder';

export type PngScaleFactor = 2 | 3;

export interface ExportPngOptions {
  projectName: string;
  scale?: PngScaleFactor;
  backgroundMode?: ExportBackgroundMode;
}

function loadSvgImage(svgXml: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal merender SVG ke gambar raster.'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgXml)}`;
  });
}

/**
 * Renders `#imd-export-root` to a high-resolution PNG Blob at 2x or 3x (~300 DPI equivalent)
 * entirely inside the browser.
 */
export async function renderSvgToPngBlob(
  svgElement: SVGSVGElement,
  scale: PngScaleFactor = 2,
  backgroundMode: ExportBackgroundMode = 'match-canvas',
): Promise<{ blob: Blob; pixelWidth: number; pixelHeight: number }> {
  const { xml, width, height } = await prepareSvgForExport(svgElement, backgroundMode, true);
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);

  const img = await loadSvgImage(xml);

  const canvas = document.createElement('canvas');
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung Canvas 2D untuk ekspor PNG.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, pixelWidth, pixelHeight);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Gagal mengonversi kanvas ke PNG.'));
      },
      'image/png',
      1,
    );
  });

  return { blob, pixelWidth, pixelHeight };
}

/**
 * Downloads a 2x or 3x high-resolution PNG image.
 */
export async function exportPngFile(
  svgElement: SVGSVGElement,
  { projectName, scale = 2, backgroundMode = 'match-canvas' }: ExportPngOptions,
): Promise<string> {
  const { blob } = await renderSvgToPngBlob(svgElement, scale, backgroundMode);
  const filename = `${slugifyFilename(projectName)}-${scale}x.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}

/**
 * 1-Click Copy Image: renders high-res 2x PNG and writes directly to system clipboard.
 */
export async function copyChartImageToClipboard(
  svgElement: SVGSVGElement,
  backgroundMode: ExportBackgroundMode = 'match-canvas',
): Promise<void> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    throw new Error(
      'Clipboard gambar tidak didukung di browser ini. Gunakan Ekspor PNG untuk mengunduh.',
    );
  }

  const { blob } = await renderSvgToPngBlob(svgElement, 2, backgroundMode);
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
