import type { Dataset } from '@/types/project';
import { parseTabularString } from '@/engine/stats/sanitizer';

/**
 * Delegates to the full PapaParse-backed Smart Paste parser in `sanitizer.ts`.
 */
export function parseQuickTabularText(rawText: string): Dataset | null {
  return parseTabularString(rawText);
}
