import {
  prepareSvgForExport,
  slugifyFilename,
  triggerBlobDownload,
  type ExportBackgroundMode,
} from '@/export/fontEmbedder';

export interface ExportSvgOptions {
  projectName: string;
  backgroundMode?: ExportBackgroundMode;
}

/**
 * Exports a clean, standalone editable vector SVG with Base64-embedded fonts.
 */
export async function exportSvgFile(
  svgElement: SVGSVGElement,
  { projectName, backgroundMode = 'match-canvas' }: ExportSvgOptions,
): Promise<string> {
  const { xml } = await prepareSvgForExport(svgElement, backgroundMode, true);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const filename = `${slugifyFilename(projectName)}.svg`;
  triggerBlobDownload(blob, filename);
  return filename;
}
