import type { PaletteId } from '@/types/project';

export interface ColorPaletteDefinition {
  id: PaletteId;
  name: string;
  category: 'presentation' | 'academic';
  description: string;
  colors: string[];
}

export const COLOR_PALETTES: Record<PaletteId, ColorPaletteDefinition> = {
  'modern-vivid': {
    id: 'modern-vivid',
    name: 'Modern Vivid',
    category: 'presentation',
    description: 'Kontras tinggi untuk slide presentasi dan laporan eksekutif.',
    colors: ['#2563EB', '#F97316', '#10B981', '#8B5CF6', '#EC4899', '#06B6D4'],
  },
  'presentation-ocean': {
    id: 'presentation-ocean',
    name: 'Ocean Slate',
    category: 'presentation',
    description: 'Nuansa biru-teal profesional yang tenang dan fokus.',
    colors: ['#0F766E', '#0284C7', '#6366F1', '#F59E0B', '#E11D48', '#475569'],
  },
  'okabe-ito': {
    id: 'okabe-ito',
    name: 'Okabe-Ito (Colorblind Safe)',
    category: 'academic',
    description: 'Standar publikasi ilmiah ramah buta warna.',
    colors: ['#0072B2', '#E69F00', '#009E73', '#D55E00', '#CC79A7', '#56B4E9', '#F0E442', '#111827'],
  },
  'academic-grayscale': {
    id: 'academic-grayscale',
    name: 'Print Grayscale',
    category: 'academic',
    description: 'Aman untuk cetak hitam-putih pada jurnal dan skripsi.',
    colors: ['#18181B', '#52525B', '#71717A', '#A1A1AA', '#D4D4D8', '#3F3F46'],
  },
  'editorial-earth': {
    id: 'editorial-earth',
    name: 'Editorial Earth',
    category: 'presentation',
    description: 'Palet editorial hangat ala jurnalisme data.',
    colors: ['#1D4ED8', '#DC2626', '#CA8A04', '#15803D', '#7C3AED', '#475569'],
  },
};

export const PALETTE_LIST: ColorPaletteDefinition[] = Object.values(COLOR_PALETTES);
