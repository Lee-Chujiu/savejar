export type SkyKind =
  | 'hot'
  | 'sun'
  | 'cloud'
  | 'gray'
  | 'drizzle'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'fog'
  | 'wind';

export const SKY_LABELS: Record<SkyKind, string> = {
  hot: '很热',
  sun: '晴',
  cloud: '多云',
  gray: '阴',
  drizzle: '小雨',
  rain: '大雨',
  storm: '雷雨',
  snow: '下雪',
  fog: '雾',
  wind: '大风',
};

export interface SkyCity {
  name: string;
  of?: string;
  lat: number;
  lon: number;
}

export interface SkyNow {
  kind: SkyKind;
  name: string;
  temp: number;
  night: boolean;
  feels?: number;
  humid?: number;
  wind?: number;
}

export interface SkyDay {
  date: string; // YYYY-MM-DD
  kind: SkyKind;
  name: string;
  lo: number;
  hi: number;
  chance?: number;
}

export interface SkyForecast {
  fetchedAt: string; // ISO
  now: SkyNow;
  days: SkyDay[];
}

export interface SkyOverride {
  kind: SkyKind;
  night: boolean;
}

export const POPULAR_CITIES: SkyCity[] = [
  { name: '北京', lat: 39.9, lon: 116.41 },
  { name: '上海', lat: 31.23, lon: 121.47 },
  { name: '广州', lat: 23.13, lon: 113.26 },
  { name: '深圳', lat: 22.54, lon: 114.06 },
  { name: '成都', lat: 30.57, lon: 104.07 },
  { name: '杭州', lat: 30.25, lon: 120.21 },
  { name: '武汉', lat: 30.59, lon: 114.3 },
  { name: '西安', lat: 34.34, lon: 108.94 },
  { name: '重庆', lat: 29.56, lon: 106.55 },
  { name: '南京', lat: 32.06, lon: 118.8 },
  { name: '长沙', lat: 28.23, lon: 112.94 },
  { name: '哈尔滨', lat: 45.8, lon: 126.53 },
  { name: '青岛', lat: 36.07, lon: 120.38 },
  { name: '厦门', lat: 24.48, lon: 118.09 },
  { name: '大连', lat: 38.91, lon: 121.61 },
  { name: '昆明', lat: 25.04, lon: 102.71 },
];

export function isCalmSky(kind: SkyKind): boolean {
  return kind === 'sun' || kind === 'cloud' || kind === 'gray';
}

export function isWetSky(kind: SkyKind): boolean {
  return (
    kind === 'drizzle' ||
    kind === 'rain' ||
    kind === 'storm' ||
    kind === 'snow'
  );
}

/** 风速（km/h）转为蒲福风级 */
export function windLevel(kmh: number): number {
  const top = [1, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117];
  const idx = top.findIndex((t) => kmh < t + 0.5);
  return idx < 0 ? 12 : idx;
}

/** WMO 天气代码映射（对齐 family-menu/app/lib/sky/sky.dart） */
export function skyOfWmoCode(
  code: number,
  options?: { temp?: number; wind?: number }
): { kind: SkyKind; name: string } {
  let base: { kind: SkyKind; name: string };
  switch (code) {
    case 0:
    case 1:
      base = { kind: 'sun', name: '晴' };
      break;
    case 2:
      base = { kind: 'cloud', name: '多云' };
      break;
    case 3:
      base = { kind: 'gray', name: '阴' };
      break;
    case 45:
    case 48:
      base = { kind: 'fog', name: '雾' };
      break;
    case 51:
    case 53:
    case 55:
      base = { kind: 'drizzle', name: '毛毛雨' };
      break;
    case 56:
    case 57:
    case 66:
    case 67:
      base = { kind: 'drizzle', name: '冻雨' };
      break;
    case 61:
      base = { kind: 'drizzle', name: '小雨' };
      break;
    case 63:
      base = { kind: 'rain', name: '中雨' };
      break;
    case 65:
      base = { kind: 'rain', name: '大雨' };
      break;
    case 71:
    case 77:
      base = { kind: 'snow', name: '小雪' };
      break;
    case 73:
      base = { kind: 'snow', name: '中雪' };
      break;
    case 75:
    case 86:
      base = { kind: 'snow', name: '大雪' };
      break;
    case 80:
      base = { kind: 'drizzle', name: '阵雨' };
      break;
    case 81:
      base = { kind: 'rain', name: '阵雨' };
      break;
    case 82:
      base = { kind: 'rain', name: '暴雨' };
      break;
    case 85:
      base = { kind: 'snow', name: '阵雪' };
      break;
    case 95:
    case 97:
      base = { kind: 'storm', name: '雷雨' };
      break;
    case 96:
    case 99:
      base = { kind: 'storm', name: '雷雨冰雹' };
      break;
    default:
      base = { kind: 'cloud', name: '多云' };
  }

  if (isCalmSky(base.kind)) {
    if (options?.temp !== undefined && options.temp >= 35) {
      return { kind: 'hot', name: '很热' };
    }
    if (options?.wind !== undefined && windLevel(options.wind) >= 6) {
      return { kind: 'wind', name: '大风' };
    }
  }
  return base;
}

export function formatDeg(temp: number): string {
  const n = Math.round(temp);
  return `${n < 0 ? `–${-n}` : n}°`;
}

/** 根据天气、昼夜与浅深纸面返回窗玻璃色（对齐 family-menu SkyLook） */
export function getSkyGlassColors(
  kind: SkyKind,
  night: boolean,
  dark: boolean
): { glass: string; lit: string; skyInk: string; cloudFill: string; cloudShade: string } {
  const glass = night
    ? dark
      ? '#0E0D0C'
      : '#2B2A27'
    : {
        hot: dark ? '#554B3B' : '#FBE9D0',
        sun: dark ? '#4B453A' : '#FBF1DF',
        cloud: dark ? '#444038' : '#F1ECDF',
        wind: dark ? '#444038' : '#F1ECDF',
        gray: dark ? '#3D3A34' : '#E5E0D3',
        drizzle: dark ? '#3A3732' : '#E2DDD0',
        rain: dark ? '#35332E' : '#D6D0C1',
        storm: dark ? '#2C2A26' : '#C2BBAB',
        snow: dark ? '#423F39' : '#CFC9BB',
        fog: dark ? '#3F3C36' : '#E3DED1',
      }[kind];

  const lit = night || dark ? '#6B665B' : '#F7F4EC';
  const skyInk = night || dark ? '#F0EEE6' : '#191918';
  const cloudFill =
    kind === 'snow'
      ? night
        ? dark
          ? '#A8A59C'
          : '#D8D4C8'
        : dark
          ? '#E9E5DA'
          : '#FAF9F5'
      : night
        ? dark
          ? '#2E2C28'
          : '#4A4740'
        : dark
          ? '#6B665B'
          : '#FAF9F5';

  const cloudShade = night
    ? dark
      ? '#24221F'
      : '#3B3934'
    : kind === 'storm'
      ? dark
        ? '#45413A'
        : '#9F9786'
      : kind === 'rain'
        ? dark
          ? '#524E46'
          : '#B9B2A2'
        : dark
          ? '#575349'
          : '#DDD7C8';

  return { glass, lit, skyInk, cloudFill, cloudShade };
}
