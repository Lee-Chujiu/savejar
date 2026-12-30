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
        icon: '🛡️',
        color: '#15803D',
        targetAmount: 20000,
        targetDate: addMonthsToDateString(todayStr, 8),
        note: '覆盖 3-6 个月基本生活开销，给自己一份底气',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'jar_travel',
        name: '秋日旅行基金',
        icon: '✈️',
        color: '#0369A1',
        targetAmount: 6000,
        targetDate: addMonthsToDateString(todayStr, 4),
        note: '机票、酒店和沿途美食预算',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'jar_device',
        name: '换新数码装备',
        icon: '💻',
        color: '#B45309',
        targetAmount: 4500,
        targetDate: addMonthsToDateString(todayStr, 3),
        note: '不透支消费，攒够再下单',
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
        note: '季度奖金分出一部分',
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
        note: '闲置回血',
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
