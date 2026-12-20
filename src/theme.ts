import type { Category } from './prayer/calc';

export const colors = {
  bg: '#0B1F1A',
  surface: '#12302A',
  surfaceAlt: '#183B33',
  border: '#24493F',
  text: '#F1F5F2',
  textMuted: '#9FB8AF',
  gold: '#E3B35B',
  goldSoft: 'rgba(227,179,91,0.15)',
  danger: '#E5736B',
  dangerSoft: 'rgba(229,115,107,0.14)',
};

export const categoryStyle: Record<
  Category,
  { color: string; label: string }
> = {
  fard: { color: '#4FD1A5', label: 'Fard' },
  nafl: { color: '#7FA8F5', label: 'Sunnah / Nafl' },
  forbidden: { color: colors.danger, label: 'Makruh (forbidden)' },
};
