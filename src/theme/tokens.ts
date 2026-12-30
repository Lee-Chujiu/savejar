export interface ThemePalette {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  heroBg: string;
  heroText: string;
  heroMuted: string;
  heroTrack: string;
  tabBarBg: string;
}

export const LIGHT_PALETTE: ThemePalette = {
  isDark: false,
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EEE7',
  border: '#E7E2D8',
  text: '#1C1917',
  textSecondary: '#57534E',
  textMuted: '#8C857B',
  primary: '#15803D',
  primarySoft: '#DCFCE7',
  primaryText: '#FFFFFF',
  accent: '#D97706',
  accentSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  heroBg: '#14532D',
  heroText: '#FAFAF9',
  heroMuted: '#BBF7D0',
  heroTrack: 'rgba(255,255,255,0.2)',
  tabBarBg: '#FFFFFF',
};

export const DARK_PALETTE: ThemePalette = {
  isDark: true,
  background: '#111312',
  surface: '#1A1E1C',
  surfaceMuted: '#232926',
  border: '#2C332F',
  text: '#F5F5F4',
  textSecondary: '#A8A29E',
  textMuted: '#78716C',
  primary: '#22C55E',
  primarySoft: '#143322',
  primaryText: '#052E16',
  accent: '#F59E0B',
  accentSoft: '#3B2A0C',
  danger: '#F87171',
  dangerSoft: '#3B1818',
  heroBg: '#143A24',
  heroText: '#F5F5F4',
  heroMuted: '#86EFAC',
  heroTrack: 'rgba(255,255,255,0.16)',
  tabBarBg: '#171B19',
};

export const JAR_COLOR_PRESETS = [
  '#15803D', // Emerald
  '#0F766E', // Teal
  '#0369A1', // Ocean
  '#B45309', // Amber
  '#C2410C', // Terracotta
  '#BE185D', // Berry
  '#6D28D9', // Plum
  '#475569', // Slate
];

export const JAR_ICON_PRESETS = [
  '🛡️',
  '✈️',
  '📱',
  '💻',
  '🏠',
  '🚗',
  '🎓',
  '🎁',
  '💍',
  '📷',
  '🎸',
  '🐾',
  '🌱',
  '💰',
  '🏖️',
  '🎯',
];

export const DEPOSIT_NOTE_PRESETS = [
  '工资结余',
  '省下奶茶',
  '日常零钱',
  '兼职/奖金',
  '转入定存',
  '闲置回血',
];

export const WITHDRAW_NOTE_PRESETS = [
  '达成消费',
  '临时周转',
  '紧急支出',
  '调整目标',
];

export const CURRENCY_OPTIONS = [
  { symbol: '¥', label: '人民币 (¥)' },
  { symbol: '$', label: '美元 ($)' },
  { symbol: 'HK$', label: '港币 (HK$)' },
  { symbol: 'NT$', label: '新台币 (NT$)' },
  { symbol: '€', label: '欧元 (€)' },
  { symbol: '£', label: '英镑 (£)' },
];
