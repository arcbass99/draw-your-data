export type ExportBackgroundMode = 'match-canvas' | 'white' | 'transparent';

export interface PreparedSvgExport {
  svg: SVGSVGElement;
  xml: string;
  width: number;
  height: number;
}

let cachedFontFaceCssPromise: Promise<string> | null = null;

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

async function fetchFontAsDataUri(assetUrl: string): Promise<string | null> {
  if (typeof fetch !== 'function' || !assetUrl) return null;
  if (assetUrl.startsWith('data:')) return assetUrl;
  try {
    const response = await fetch(assetUrl);
    if (!response.ok) return null;
    const buffer = await response.arrayBuffer();
    return `data:font/woff2;base64,${arrayBufferToBase64(buffer)}`;
  } catch {
    return null;
  }
}

/**
 * Lazily loads subsetted Inter WOFF2 weights (Latin 400/700 + Greek 400, ~24 KB each)
 * and builds Base64 `@font-face` CSS for 100% offline SVG & PNG font integrity.
 */
export async function getEmbeddedFontFaceCss(): Promise<string> {
  if (!cachedFontFaceCssPromise) {
    cachedFontFaceCssPromise = (async () => {
      try {
        const [latin400Mod, latin700Mod, greek400Mod] = await Promise.all([
          import('@fontsource/inter/files/inter-latin-400-normal.woff2?url'),
          import('@fontsource/inter/files/inter-latin-700-normal.woff2?url'),
          import('@fontsource/inter/files/inter-greek-400-normal.woff2?url'),
        ]);

        const [latin400Uri, latin700Uri, greek400Uri] = await Promise.all([
          fetchFontAsDataUri(latin400Mod.default),
          fetchFontAsDataUri(latin700Mod.default),
          fetchFontAsDataUri(greek400Mod.default),
        ]);

        const rules: string[] = [];
        if (latin400Uri) {
          rules.push(
            `@font-face { font-family: 'Inter'; font-style: normal; font-weight: 400 500; src: url('${latin400Uri}') format('woff2'); }`,
          );
        }
        if (latin700Uri) {
          rules.push(
            `@font-face { font-family: 'Inter'; font-style: normal; font-weight: 600 800; src: url('${latin700Uri}') format('woff2'); }`,
          );
        }
        if (greek400Uri) {
          rules.push(
            `@font-face { font-family: 'Inter'; font-style: normal; font-weight: 400 700; unicode-range: U+0370-03FF; src: url('${greek400Uri}') format('woff2'); }`,
          );
        }

        return rules.join('\n');
      } catch {
        return '';
      }
    })();
  }

  return cachedFontFaceCssPromise;
}

export function slugifyFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'draw-your-data-chart';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Clones `#imd-export-root`, applies background override, embeds Base64 `@font-face`
 * definitions, and serializes a clean standalone vector SVG document.
 */
export async function prepareSvgForExport(
  sourceSvg: SVGSVGElement,
  backgroundMode: ExportBackgroundMode = 'match-canvas',
  embedFonts = true,
): Promise<PreparedSvgExport> {
  const clone = sourceSvg.cloneNode(true) as SVGSVGElement;
  const viewBoxParts = (clone.getAttribute('viewBox') ?? '0 0 1600 900')
    .trim()
    .split(/\s+/)
    .map(Number);

  const width = Number.isFinite(viewBoxParts[2]) && viewBoxParts[2] > 0 ? viewBoxParts[2] : 1600;
  const height = Number.isFinite(viewBoxParts[3]) && viewBoxParts[3] > 0 ? viewBoxParts[3] : 900;

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.removeAttribute('class');

  // Remove interactive editor-only selection handles/outlines before exporting
  clone.querySelectorAll('[data-editor-only="true"]').forEach((node) => node.remove());

  // Apply explicit background mode override
  const existingBg = clone.querySelector('#imd-canvas-bg');
  if (backgroundMode === 'transparent') {
    existingBg?.remove();
  } else if (backgroundMode === 'white') {
    if (existingBg) {
      existingBg.setAttribute('fill', '#FFFFFF');
    } else {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('id', 'imd-canvas-bg');
      rect.setAttribute('x', '0');
      rect.setAttribute('y', '0');
      rect.setAttribute('width', String(width));
      rect.setAttribute('height', String(height));
      rect.setAttribute('fill', '#FFFFFF');
      clone.insertBefore(rect, clone.firstChild);
    }
  }

  // Embed Base64 web fonts inside <defs><style>
  if (embedFonts) {
    const fontCss = await getEmbeddedFontFaceCss();
    if (fontCss) {
      let defs = clone.querySelector('defs');
      if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        clone.insertBefore(defs, clone.firstChild);
      }
      const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      styleEl.setAttribute('type', 'text/css');
      styleEl.textContent = fontCss;
      defs.insertBefore(styleEl, defs.firstChild);
    }
  }

  const serializer = new XMLSerializer();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;

  return { svg: clone, xml, width, height };
}
