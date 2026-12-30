import type { AppLanguage, SavingsDataState } from '../types/savings';
import { addDaysToDateString, addMonthsToDateString, getTodayDateString } from './format';
import { DEFAULT_SETTINGS } from './backup';

export function createSampleData(
  todayStr: string = getTodayDateString(),
  lang: AppLanguage = 'zh'
): SavingsDataState {
  const nowIso = new Date().toISOString();
  const isEn = lang === 'en';

  return {
    settings: {
      ...DEFAULT_SETTINGS,
      language: lang,
      currencySymbol: isEn ? '$' : '¥',
    },
    jars: [
      {
        id: 'jar_emergency',
        name: isEn ? 'Rainy Day Fund' : '应急备用金',
        icon: isEn ? 'R' : '备',
        color: '#6E8575',
        targetAmount: isEn ? 5000 : 20000,
        targetDate: addMonthsToDateString(todayStr, 8),
        note: isEn
          ? 'A few quiet months of breathing room'
          : '留出几个月的生活底气，风吹过来也不慌',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'jar_travel',
        name: isEn ? 'Kyoto Autumn Trip' : '秋日远行',
        icon: isEn ? 'K' : '旅',
        color: '#5E748A',
        targetAmount: isEn ? 2400 : 6000,
        targetDate: addMonthsToDateString(todayStr, 4),
        note: isEn
          ? 'Train tickets, cozy inn, and warm ramen'
          : '车票、小旅馆和路上想吃的那家馆子',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'jar_device',
        name: isEn ? 'New Laptop' : '换新电脑',
        icon: isEn ? 'L' : '器',
        color: '#B88A44',
        targetAmount: isEn ? 1600 : 4500,
        targetDate: addMonthsToDateString(todayStr, 3),
        note: isEn
          ? 'Save first, buy calmly without debt'
          : '不透支消费，攒够了再稳稳下单',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    entries: [
      {
        id: 'entry_demo_1',
        jarId: 'jar_emergency',
        type: 'deposit',
        amount: isEn ? 1400 : 5000,
        date: addDaysToDateString(todayStr, -45),
        note: isEn ? 'Starting balance' : '初始存入',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_2',
        jarId: 'jar_emergency',
        type: 'deposit',
        amount: isEn ? 450 : 1500,
        date: addDaysToDateString(todayStr, -18),
        note: isEn ? 'Paycheck leftover' : '工资结余',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_3',
        jarId: 'jar_travel',
        type: 'deposit',
        amount: isEn ? 800 : 2000,
        date: addDaysToDateString(todayStr, -30),
        note: isEn ? 'Bonus slice' : '奖金分出来的一份',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_4',
        jarId: 'jar_travel',
        type: 'deposit',
        amount: isEn ? 180 : 650,
        date: addDaysToDateString(todayStr, -5),
        note: isEn ? 'Skipped takeout & coffee' : '省下外食与奶茶',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_5',
        jarId: 'jar_device',
        type: 'deposit',
        amount: isEn ? 420 : 1200,
        date: addDaysToDateString(todayStr, -12),
        note: isEn ? 'Sold old gear' : '闲置出手回血',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_6',
        jarId: 'jar_emergency',
        type: 'deposit',
        amount: isEn ? 95 : 300,
        date: todayStr,
        note: isEn ? 'Spare change' : '日常零钱转入',
        createdAt: nowIso,
      },
    ],
  };
}

export function createCelebrationSampleData(
  todayStr: string = getTodayDateString(),
  lang: AppLanguage = 'zh'
): SavingsDataState {
  const base = createSampleData(todayStr, lang);
  const nowIso = new Date().toISOString();
  const isEn = lang === 'en';
  return {
    ...base,
    jars: [
      {
        id: 'jar_camera',
        name: isEn ? 'Film Camera' : '胶片相机',
        icon: isEn ? 'F' : '梦',
        color: '#C65D3B',
        targetAmount: isEn ? 850 : 3200,
        targetDate: addDaysToDateString(todayStr, 14),
        note: isEn
          ? 'Fully funded — picking it up this weekend'
          : '终于攒够了，这周末去店里试机',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...base.jars,
    ],
    entries: [
      {
        id: 'entry_cel_1',
        jarId: 'jar_camera',
        type: 'deposit',
        amount: isEn ? 600 : 2200,
        date: addDaysToDateString(todayStr, -20),
        note: isEn ? 'Saved over two months' : '前两个月结余',
        createdAt: nowIso,
      },
      {
        id: 'entry_cel_2',
        jarId: 'jar_camera',
        type: 'deposit',
        amount: isEn ? 250 : 1000,
        date: todayStr,
        note: isEn ? 'Final piece!' : '补齐最后一块拼图',
        createdAt: nowIso,
      },
      ...base.entries,
    ],
  };
}
