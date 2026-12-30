import { Platform } from 'react-native';

export interface ThemePalette {
  isDark: boolean;
  bg: string;
  surface: string;
  surface2: string;
  sheet: string;
  text: string;
  text2: string;
  text3: string;
  line: string;
  accent: string;
  cta: string;
  onCta: string;
  btn: string;
  btnInk: string;
  soft: string;
  pen: string;
  wash: string;
  tape: string;
  sage: string;
  sageSoft: string;
  danger: string;
  dangerSoft: string;
}

export const LIGHT_PALETTE: ThemePalette = {
  isDark: false,
  bg: '#FAF9F5',
  surface: '#F5F4EF',
  surface2: '#F0EEE6',
  sheet: '#FFFFFF',
  text: '#191918',
  text2: '#6B6961',
  text3: 'rgba(107, 105, 97, 0.62)',
  line: '#E5E2D9',
  accent: '#D97757',
  cta: '#C65D3B',
  onCta: '#FAF9F5',
  btn: '#191918',
  btnInk: '#FAF9F5',
  soft: '#EDEAE0',
  pen: '#8E8A7F',
  wash: '#EFEADD',
  tape: 'rgba(234, 214, 172, 0.85)',
  sage: '#5E7C68',
  sageSoft: '#E5ECE6',
  danger: '#B84A39',
  dangerSoft: '#F5E3DF',
};

export const DARK_PALETTE: ThemePalette = {
  isDark: true,
  bg: '#1C1B19',
  surface: '#242320',
  surface2: '#2E2D29',
  sheet: '#2A2926',
  text: '#F0EEE6',
  text2: '#A8A59C',
  text3: 'rgba(168, 165, 156, 0.62)',
  line: '#3A3833',
  accent: '#D97757',
  cta: '#C65D3B',
  onCta: '#FAF9F5',
  btn: '#F0EEE6',
  btnInk: '#191918',
  soft: '#38352F',
  pen: '#7D7A72',
  wash: '#302E2A',
  tape: 'rgba(138, 115, 72, 0.85)',
  sage: '#82A48E',
  sageSoft: '#27322A',
  danger: '#DF7A68',
  dangerSoft: '#3B2622',
};

export const SERIF_FONT = Platform.select({
  web: '"Newsreader", "Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

export const GAP = {
  page: 22,
  s: 8,
  m: 16,
  l: 24,
  xl: 36,
};

/** 7 种低饱和大地色，浅色深色纸面通用（对齐 family-menu 大地色系） */
export const JAR_COLOR_PRESETS = [
  '#C65D3B', // 赤陶
  '#6E8575', // 鼠尾草绿
  '#B88A44', // 暖赭
  '#5E748A', // 烟灰蓝
  '#A67578', // 豆沙灰
  '#7D7A5E', // 橄榄褐
  '#9A8F7D', // 暖燕麦
  '#8C624A', // 胡桃棕
];

/** 存钱罐的文字印记（一个简洁汉字或小符号，印在手绘色块里，像家族头像一样克制耐看） */
export const JAR_GLYPH_PRESETS = [
  '备',
  '旅',
  '器',
  '家',
  '车',
  '学',
  '礼',
  '猫',
  '茶',
  '书',
  '乐',
  '梦',
  '暖',
  '芽',
  '金',
  '心',
];

export const DEPOSIT_NOTE_PRESETS = [
  '工资结余',
  '省下奶茶',
  '日常零钱',
  '兼职回血',
  '闲置出手',
  '转入定存',
];

export const WITHDRAW_NOTE_PRESETS = [
  '心愿兑现',
  '临时周转',
  '应急支出',
  '挪到别的罐',
];

export const CURRENCY_OPTIONS = [
  { symbol: '¥', label: '人民币 ¥' },
  { symbol: '$', label: '美元 $' },
  { symbol: 'HK$', label: '港币 HK$' },
  { symbol: 'NT$', label: '新台币 NT$' },
  { symbol: '€', label: '欧元 €' },
  { symbol: '£', label: '英镑 £' },
];
