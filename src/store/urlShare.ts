import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import type { ProjectSchema } from '@/types/project';
import { validateProjectSchema } from '@/store/projectFiles';

export const URL_HASH_PREFIX = '#data=';
/** Safe browser/messenger URL hash threshold per PRODUCT_SPEC (2,000–8,000 chars) */
export const SAFE_URL_HASH_LIMIT = 6000;

export type ShareUrlEncodeResult =
  | {
      ok: true;
      url: string;
      hash: string;
      hashLength: number;
      limit: number;
    }
  | {
      ok: false;
      hashLength: number;
      limit: number;
      reason: string;
    };

/**
 * Compresses full project JSON into a serverless URL hash (`#data=...`) using `lz-string`.
 * Hash fragments are never transmitted to servers. Enforces a safe length limit.
 */
export function encodeProjectToShareUrl(
  project: ProjectSchema,
  baseUrl?: string,
): ShareUrlEncodeResult {
  const json = JSON.stringify(project);
  const compressed = compressToEncodedURIComponent(json);
  const hash = `${URL_HASH_PREFIX}${compressed}`;
  const hashLength = hash.length;

  if (hashLength > SAFE_URL_HASH_LIMIT) {
    return {
      ok: false,
      hashLength,
      limit: SAFE_URL_HASH_LIMIT,
      reason: `Ukuran tautan terkompresi (${hashLength.toLocaleString('id-ID')} karakter) melebihi batas aman browser (${SAFE_URL_HASH_LIMIT.toLocaleString('id-ID')} karakter). Bagikan proyek menggunakan file .imd sebagai gantinya.`,
    };
  }

  const originPath =
    baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://draw-your-data.vercel.app/');

  return {
    ok: true,
    url: `${originPath}${hash}`,
    hash,
    hashLength,
    limit: SAFE_URL_HASH_LIMIT,
  };
}

/**
 * Decodes a `#data=...` URL hash fragment back into a validated `ProjectSchema`.
 */
export function decodeProjectFromHash(hash: string): ProjectSchema | null {
  if (!hash || !hash.startsWith(URL_HASH_PREFIX)) {
    return null;
  }

  const payload = hash.slice(URL_HASH_PREFIX.length).trim();
  if (!payload) return null;

  try {
    const decompressed = decompressFromEncodedURIComponent(payload);
    if (!decompressed) return null;
    const parsed = JSON.parse(decompressed);
    return validateProjectSchema(parsed);
  } catch {
    return null;
  }
}
