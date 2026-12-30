import type { SavingsDataState } from '../types/savings';
import { addDaysToDateString, addMonthsToDateString, getTodayDateString } from './format';
import { DEFAULT_SETTINGS } from './backup';

export function createSampleData(todayStr: string = getTodayDateString()): SavingsDataState {
  const nowIso = new Date().toISOString();

  return {
    settings: { ...DEFAULT_SETTINGS },
    jars: [
      {
        id: 'jar_emergency',
        name: '应急备用金',
        icon: '备',
        color: '#6E8575',
        targetAmount: 20000,
        targetDate: addMonthsToDateString(todayStr, 8),
        note: '留出几个月的生活底气，风吹过来也不慌',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'jar_travel',
        name: '秋日远行',
        icon: '旅',
        color: '#5E748A',
        targetAmount: 6000,
        targetDate: addMonthsToDateString(todayStr, 4),
        note: '车票、小旅馆和路上想吃的那家馆子',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'jar_device',
        name: '换新电脑',
        icon: '器',
        color: '#B88A44',
        targetAmount: 4500,
        targetDate: addMonthsToDateString(todayStr, 3),
        note: '不透支消费，攒够了再稳稳下单',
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
        amount: 5000,
        date: addDaysToDateString(todayStr, -45),
        note: '初始存入',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_2',
        jarId: 'jar_emergency',
        type: 'deposit',
        amount: 1500,
        date: addDaysToDateString(todayStr, -18),
        note: '工资结余',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_3',
        jarId: 'jar_travel',
        type: 'deposit',
        amount: 2000,
        date: addDaysToDateString(todayStr, -30),
        note: '奖金分出来的一份',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_4',
        jarId: 'jar_travel',
        type: 'deposit',
        amount: 650,
        date: addDaysToDateString(todayStr, -5),
        note: '省下外食与奶茶',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_5',
        jarId: 'jar_device',
        type: 'deposit',
        amount: 1200,
        date: addDaysToDateString(todayStr, -12),
        note: '闲置出手回血',
        createdAt: nowIso,
      },
      {
        id: 'entry_demo_6',
        jarId: 'jar_emergency',
        type: 'deposit',
        amount: 300,
        date: todayStr,
        note: '日常零钱转入',
        createdAt: nowIso,
      },
    ],
  };
}

export function createCelebrationSampleData(
  todayStr: string = getTodayDateString()
): SavingsDataState {
  const base = createSampleData(todayStr);
  const nowIso = new Date().toISOString();
  return {
    ...base,
    jars: [
      {
        id: 'jar_camera',
        name: '胶片相机',
        icon: '梦',
        color: '#C65D3B',
        targetAmount: 3200,
        targetDate: addDaysToDateString(todayStr, 14),
        note: '终于攒够了，这周末去店里试机',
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
        amount: 2200,
        date: addDaysToDateString(todayStr, -20),
        note: '前两个月结余',
        createdAt: nowIso,
      },
      {
        id: 'entry_cel_2',
        jarId: 'jar_camera',
        type: 'deposit',
        amount: 1000,
        date: todayStr,
        note: '补齐最后一块拼图',
        createdAt: nowIso,
      },
      ...base.entries,
    ],
  };
}
