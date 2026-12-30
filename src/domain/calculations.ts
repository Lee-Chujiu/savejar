import type {
  AchievementItem,
  JarSummary,
  MonthlyBucket,
  OverallStats,
  SavingsEntry,
  SavingsJar,
} from '../types/savings';
import {
  addDaysToDateString,
  diffCalendarDays,
  getTodayDateString,
  isValidDateString,
  roundMoney,
} from './format';

export function computeJarSummary(
  jar: SavingsJar,
  entries: SavingsEntry[],
  todayStr: string = getTodayDateString()
): JarSummary {
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let lastEntryDate: string | undefined;
  let entryCount = 0;

  for (const entry of entries) {
    if (entry.jarId !== jar.id) continue;
    entryCount += 1;
    if (entry.type === 'deposit') {
      totalDeposits += entry.amount;
    } else {
      totalWithdrawals += entry.amount;
    }
    if (!lastEntryDate || entry.date > lastEntryDate) {
      lastEntryDate = entry.date;
    }
  }

  totalDeposits = roundMoney(totalDeposits);
  totalWithdrawals = roundMoney(totalWithdrawals);
  const savedAmount = roundMoney(totalDeposits - totalWithdrawals);
  const target = roundMoney(Math.max(0, jar.targetAmount));
  const remainingAmount = roundMoney(Math.max(0, target - savedAmount));
  const rawProgress = target > 0 ? savedAmount / target : 0;
  const progress = Math.max(0, Math.min(1, rawProgress));
  const progressPercent = target > 0 ? Math.max(0, Math.round(rawProgress * 1000) / 10) : 0;
  const isCompleted = target > 0 && savedAmount >= target;

  let daysRemaining: number | null = null;
  let isOverdue = false;
  let dailyNeeded: number | null = null;
  let weeklyNeeded: number | null = null;
  let monthlyNeeded: number | null = null;

  if (jar.targetDate && isValidDateString(jar.targetDate)) {
    daysRemaining = diffCalendarDays(todayStr, jar.targetDate);
    if (!isCompleted) {
      if (daysRemaining <= 0) {
        isOverdue = true;
      } else {
        dailyNeeded = roundMoney(remainingAmount / daysRemaining);
        weeklyNeeded = roundMoney(remainingAmount / Math.max(1, daysRemaining / 7));
        monthlyNeeded = roundMoney(remainingAmount / Math.max(1, daysRemaining / 30));
      }
    }
  }

  return {
    jar,
    savedAmount,
    totalDeposits,
    totalWithdrawals,
    remainingAmount,
    progress,
    progressPercent,
    isCompleted,
    entryCount,
    lastEntryDate,
    daysRemaining,
    isOverdue,
    dailyNeeded,
    weeklyNeeded,
    monthlyNeeded,
  };
}

export function computeDepositStreak(
  entries: SavingsEntry[],
  todayStr: string = getTodayDateString()
): number {
  const depositDates = new Set<string>();
  for (const e of entries) {
    if (e.type === 'deposit' && e.amount > 0 && isValidDateString(e.date)) {
      depositDates.add(e.date);
    }
  }
  if (depositDates.size === 0) return 0;

  let cursor = todayStr;
  if (!depositDates.has(cursor)) {
    const yesterday = addDaysToDateString(todayStr, -1);
    if (!depositDates.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (depositDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }
  return streak;
}

export function computeMonthlyTrend(
  entries: SavingsEntry[],
  monthsCount = 6,
  todayStr: string = getTodayDateString()
): MonthlyBucket[] {
  const [yearStr, monthStr] = todayStr.split('-');
  const baseYear = Number(yearStr);
  const baseMonth = Number(monthStr);

  const buckets: MonthlyBucket[] = [];
  const bucketMap = new Map<string, MonthlyBucket>();

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const date = new Date(baseYear, baseMonth - 1 - i, 1);
    const y = date.getFullYear();
    const m = date.getMonth() + 1;
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const bucket: MonthlyBucket = {
      monthKey: key,
      label: `${m}月`,
      deposits: 0,
      withdrawals: 0,
      net: 0,
    };
    buckets.push(bucket);
    bucketMap.set(key, bucket);
  }

  for (const entry of entries) {
    const key = entry.date.slice(0, 7);
    const bucket = bucketMap.get(key);
    if (!bucket) continue;
    if (entry.type === 'deposit') {
      bucket.deposits = roundMoney(bucket.deposits + entry.amount);
    } else {
      bucket.withdrawals = roundMoney(bucket.withdrawals + entry.amount);
    }
    bucket.net = roundMoney(bucket.deposits - bucket.withdrawals);
  }

  return buckets;
}

export function computeOverallStats(
  jars: SavingsJar[],
  entries: SavingsEntry[],
  todayStr: string = getTodayDateString()
): OverallStats {
  const summaries = jars.map((jar) => computeJarSummary(jar, entries, todayStr));
  const activeSummaries = summaries.filter((s) => s.jar.status === 'active');

  const totalSaved = roundMoney(
    activeSummaries.reduce((acc, s) => acc + s.savedAmount, 0)
  );
  const totalTarget = roundMoney(
    activeSummaries.reduce((acc, s) => acc + s.jar.targetAmount, 0)
  );
  const overallProgress =
    totalTarget > 0 ? Math.max(0, Math.min(1, totalSaved / totalTarget)) : 0;

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let thisMonthDeposits = 0;
  let thisMonthWithdrawals = 0;
  let depositCount = 0;
  const currentMonthKey = todayStr.slice(0, 7);

  for (const entry of entries) {
    if (entry.type === 'deposit') {
      totalDeposits += entry.amount;
      depositCount += 1;
      if (entry.date.startsWith(currentMonthKey)) {
        thisMonthDeposits += entry.amount;
      }
    } else {
      totalWithdrawals += entry.amount;
      if (entry.date.startsWith(currentMonthKey)) {
        thisMonthWithdrawals += entry.amount;
      }
    }
  }

  totalDeposits = roundMoney(totalDeposits);
  totalWithdrawals = roundMoney(totalWithdrawals);
  thisMonthDeposits = roundMoney(thisMonthDeposits);
  const thisMonthNet = roundMoney(thisMonthDeposits - thisMonthWithdrawals);

  const completedJarCount = summaries.filter((s) => s.isCompleted).length;
  const activeJarCount = activeSummaries.length;
  const archivedJarCount = summaries.filter((s) => s.jar.status === 'archived').length;
  const currentStreakDays = computeDepositStreak(entries, todayStr);
  const monthlyTrend = computeMonthlyTrend(entries, 6, todayStr);

  const achievements: AchievementItem[] = [
    {
      id: 'first_deposit',
      title: '攒钱起步',
      description: '完成第 1 笔存入记录',
      icon: '🌱',
      unlocked: depositCount >= 1,
    },
    {
      id: 'multi_jars',
      title: '多罐规划',
      description: '同时管理 3 个以上存钱罐',
      icon: '🏺',
      unlocked: jars.length >= 3,
    },
    {
      id: 'first_goal',
      title: '心愿达成',
      description: '首次达成 1 个攒钱目标',
      icon: '🎉',
      unlocked: completedJarCount >= 1,
    },
    {
      id: 'streak_7',
      title: '七日坚持',
      description: '连续 7 天坚持存入',
      icon: '🔥',
      unlocked: currentStreakDays >= 7,
    },
    {
      id: 'total_1000',
      title: '千元小金库',
      description: '活跃存钱罐总计突破 1,000',
      icon: '💰',
      unlocked: totalSaved >= 1000,
    },
    {
      id: 'total_10000',
      title: '万元里程碑',
      description: '活跃存钱罐总计突破 10,000',
      icon: '🏆',
      unlocked: totalSaved >= 10000,
    },
  ];

  return {
    totalSaved,
    totalTarget,
    overallProgress,
    totalDeposits,
    totalWithdrawals,
    thisMonthNet,
    thisMonthDeposits,
    activeJarCount,
    completedJarCount,
    archivedJarCount,
    depositCount,
    currentStreakDays,
    monthlyTrend,
    achievements,
  };
}
