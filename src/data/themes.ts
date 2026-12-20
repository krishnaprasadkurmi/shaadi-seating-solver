import type { Theme } from '../types';

export const THEMES: Theme[] = [
  {
    id: 'marigold-maroon',
    name: 'Marigold and Maroon',
    tagline: 'Genda phool warmth over deep wine silk',
    mood: 'Traditional winter evening pheras',
    tokens: {
      wall: '#2A0E14',
      surface: '#37141C',
      surface2: '#481C26',
      primary: '#7A1E2B',
      accent: '#F6A821',
      florals: ['#F6A821', '#FF7A2E', '#C21E56', '#FFD27A'],
      cloth: '#F3EAD6',
      carpet: '#8B1E2D',
      text: '#FBF4EA',
      muted: '#DEC8BC',
      border: 'rgba(246, 168, 33, 0.25)',
    },
  },
  {
    id: 'sage-blush-ivory',
    name: 'Sage, Blush and Ivory',
    tagline: 'Botanical serenity with soft rose highlights',
    mood: 'Garden marquee daytime brunch & twilight',
    tokens: {
      wall: '#1D2A25',
      surface: '#253630',
      surface2: '#30453D',
      primary: '#8FAE8B',
      accent: '#E9B7B0',
      florals: ['#F4C9C3', '#FFF4E8', '#9DB89A', '#E9B7B0'],
      cloth: '#FFFBF2',
      carpet: '#E8D5C4',
      text: '#F7FBF8',
      muted: '#CBE0D4',
      border: 'rgba(233, 183, 176, 0.28)',
    },
  },
  {
    id: 'midnight-champagne',
    name: 'Midnight Blue and Champagne',
    tagline: 'Starlit sangeet & black-tie ballroom glow',
    mood: 'Grand chandelier reception',
    tokens: {
      wall: '#0B1530',
      surface: '#111F42',
      surface2: '#1A2D5A',
      primary: '#1F3A6E',
      accent: '#E6CF9A',
      florals: ['#E6CF9A', '#F7F1E3', '#7FA6E8', '#BFD0F5'],
      cloth: '#F7F1E3',
      carpet: '#264A8C',
      text: '#F6F8FC',
      muted: '#C8D6F0',
      border: 'rgba(230, 207, 154, 0.28)',
    },
  },
];

export const THEME_BY_ID: Record<Theme['id'], Theme> = Object.fromEntries(
  THEMES.map((t) => [t.id, t])
) as Record<Theme['id'], Theme>;

export function applyThemeToDocument(theme: Theme): void {
  const root = document.documentElement;
  const { tokens } = theme;
  root.style.setProperty('--g-wall', tokens.wall);
  root.style.setProperty('--g-surface', tokens.surface);
  root.style.setProperty('--g-surface-2', tokens.surface2);
  root.style.setProperty('--g-primary', tokens.primary);
  root.style.setProperty('--g-accent', tokens.accent);
  root.style.setProperty('--g-cloth', tokens.cloth);
  root.style.setProperty('--g-carpet', tokens.carpet);
  root.style.setProperty('--g-text', tokens.text);
  root.style.setProperty('--g-muted', tokens.muted);
  root.style.setProperty('--g-border', tokens.border);
  tokens.florals.forEach((hex, i) => {
    root.style.setProperty(`--g-floral-${i}`, hex);
  });
}

// WCAG 2.1 contrast ratio helper (for verifying >= 4.5:1 body text contrast)
function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}
