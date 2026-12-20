import type {AccentColor} from '../schema/episode';

export const THEME = {
  bg: '#090b10',
  bgElevated: '#111622',
  bgCard: '#141a28',
  border: 'rgba(148, 163, 184, 0.16)',
  borderStrong: 'rgba(148, 163, 184, 0.30)',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  textDim: '#64748b',
  fontSans:
    'Inter, "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, Roboto, sans-serif',
  fontMono:
    '"JetBrains Mono", "Fira Code", Consolas, "Courier New", monospace',
} as const;

export const ACCENTS: Record<
  AccentColor,
  {primary: string; glow: string; softBg: string; textOnPrimary: string}
> = {
  cyan: {
    primary: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.28)',
    softBg: 'rgba(34, 211, 238, 0.12)',
    textOnPrimary: '#041318',
  },
  emerald: {
    primary: '#34d399',
    glow: 'rgba(52, 211, 153, 0.28)',
    softBg: 'rgba(52, 211, 153, 0.12)',
    textOnPrimary: '#041a12',
  },
  amber: {
    primary: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.28)',
    softBg: 'rgba(251, 191, 36, 0.13)',
    textOnPrimary: '#1c1202',
  },
  rose: {
    primary: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.28)',
    softBg: 'rgba(251, 113, 133, 0.13)',
    textOnPrimary: '#1f060c',
  },
  violet: {
    primary: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.28)',
    softBg: 'rgba(167, 139, 250, 0.13)',
    textOnPrimary: '#140926',
  },
  orange: {
    primary: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.30)',
    softBg: 'rgba(251, 146, 60, 0.14)',
    textOnPrimary: '#1f0d02',
  },
};

export const SPRING_SNAPPY = {
  damping: 18,
  stiffness: 240,
  mass: 0.7,
} as const;

export const SPRING_SMOOTH = {
  damping: 22,
  stiffness: 150,
  mass: 0.9,
} as const;

export function getAccent(color?: AccentColor) {
  return ACCENTS[color ?? 'orange'];
}
