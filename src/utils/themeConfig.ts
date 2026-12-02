import { ThemeKey } from '../types/bmd';

export interface ThemeTokens {
  key: ThemeKey;
  label: string;
  swatchHex: string;
  heroBg: string;
  heroSubText: string;
  heroBadgeBg: string;
  primaryBtn: string;
  activeNav: string;
  accentText: string;
  accentIcon: string;
  accentBorderHover: string;
  accentSoftBg: string;
  sidebarAccentBg: string;
  topBarBg: string;
  topBarHover: string;
  topBarActive: string;
  subBarActive: string;
}

export const THEME_CONFIGS: Record<ThemeKey, ThemeTokens> = {
  biru: {
    key: 'biru',
    label: 'Biru Resmi (Default)',
    swatchHex: '#1d4ed8',
    heroBg: 'bg-gradient-to-r from-blue-800 via-blue-700 to-blue-600 text-white border-blue-800',
    heroSubText: 'text-blue-100',
    heroBadgeBg: 'bg-blue-900/50 border-blue-400/40 text-white',
    primaryBtn: 'bg-blue-700 hover:bg-blue-800 text-white',
    activeNav: 'bg-blue-700 text-white',
    accentText: 'text-blue-700',
    accentIcon: 'text-blue-700',
    accentBorderHover: 'hover:border-blue-600',
    accentSoftBg: 'bg-blue-50 text-blue-800 border-blue-200',
    sidebarAccentBg: 'bg-blue-700',
    topBarBg: 'bg-blue-700 text-white',
    topBarHover: 'hover:bg-blue-800 text-blue-50 hover:text-white',
    topBarActive: 'bg-blue-900 text-white border-b-4 border-white',
    subBarActive: 'bg-blue-700 text-white border-blue-700',
  },
  hijau: {
    key: 'hijau',
    label: 'Hijau Zamrud',
    swatchHex: '#15803d',
    heroBg: 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-600 text-white border-emerald-800',
    heroSubText: 'text-emerald-100',
    heroBadgeBg: 'bg-emerald-950/45 border-emerald-300/40 text-white',
    primaryBtn: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    activeNav: 'bg-emerald-700 text-white',
    accentText: 'text-emerald-700',
    accentIcon: 'text-emerald-700',
    accentBorderHover: 'hover:border-emerald-600',
    accentSoftBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    sidebarAccentBg: 'bg-emerald-700',
    topBarBg: 'bg-emerald-700 text-white',
    topBarHover: 'hover:bg-emerald-800 text-emerald-50 hover:text-white',
    topBarActive: 'bg-emerald-950 text-white border-b-4 border-white',
    subBarActive: 'bg-emerald-700 text-white border-emerald-700',
  },
  teal: {
    key: 'teal',
    label: 'Teal Pemerintah',
    swatchHex: '#0f766e',
    heroBg: 'bg-gradient-to-r from-teal-800 via-teal-700 to-teal-600 text-white border-teal-800',
    heroSubText: 'text-teal-100',
    heroBadgeBg: 'bg-teal-950/45 border-teal-300/40 text-white',
    primaryBtn: 'bg-teal-700 hover:bg-teal-800 text-white',
    activeNav: 'bg-teal-700 text-white',
    accentText: 'text-teal-700',
    accentIcon: 'text-teal-700',
    accentBorderHover: 'hover:border-teal-600',
    accentSoftBg: 'bg-teal-50 text-teal-800 border-teal-200',
    sidebarAccentBg: 'bg-teal-700',
    topBarBg: 'bg-teal-700 text-white',
    topBarHover: 'hover:bg-teal-800 text-teal-50 hover:text-white',
    topBarActive: 'bg-teal-950 text-white border-b-4 border-white',
    subBarActive: 'bg-teal-700 text-white border-teal-700',
  },
  indigo: {
    key: 'indigo',
    label: 'Indigo Modern',
    swatchHex: '#4338ca',
    heroBg: 'bg-gradient-to-r from-indigo-800 via-indigo-700 to-indigo-600 text-white border-indigo-800',
    heroSubText: 'text-indigo-100',
    heroBadgeBg: 'bg-indigo-950/45 border-indigo-300/40 text-white',
    primaryBtn: 'bg-indigo-700 hover:bg-indigo-800 text-white',
    activeNav: 'bg-indigo-700 text-white',
    accentText: 'text-indigo-700',
    accentIcon: 'text-indigo-700',
    accentBorderHover: 'hover:border-indigo-600',
    accentSoftBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    sidebarAccentBg: 'bg-indigo-700',
    topBarBg: 'bg-indigo-700 text-white',
    topBarHover: 'hover:bg-indigo-800 text-indigo-50 hover:text-white',
    topBarActive: 'bg-indigo-950 text-white border-b-4 border-white',
    subBarActive: 'bg-indigo-700 text-white border-indigo-700',
  },
  merah: {
    key: 'merah',
    label: 'Merah Marun NTT',
    swatchHex: '#9f1239',
    heroBg: 'bg-gradient-to-r from-rose-900 via-rose-800 to-red-700 text-white border-rose-900',
    heroSubText: 'text-rose-100',
    heroBadgeBg: 'bg-rose-950/45 border-rose-300/40 text-white',
    primaryBtn: 'bg-rose-800 hover:bg-rose-900 text-white',
    activeNav: 'bg-rose-800 text-white',
    accentText: 'text-rose-800',
    accentIcon: 'text-rose-800',
    accentBorderHover: 'hover:border-rose-700',
    accentSoftBg: 'bg-rose-50 text-rose-900 border-rose-200',
    sidebarAccentBg: 'bg-rose-800',
    topBarBg: 'bg-rose-800 text-white',
    topBarHover: 'hover:bg-rose-900 text-rose-50 hover:text-white',
    topBarActive: 'bg-rose-950 text-white border-b-4 border-white',
    subBarActive: 'bg-rose-800 text-white border-rose-800',
  },
};

export function getThemeTokens(theme?: ThemeKey): ThemeTokens {
  if (theme && THEME_CONFIGS[theme]) return THEME_CONFIGS[theme];
  return THEME_CONFIGS.biru;
}
