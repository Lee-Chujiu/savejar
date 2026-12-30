export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(
  amount: number,
  currencySymbol = '¥',
  options?: { hidden?: boolean; signed?: boolean; compact?: boolean }
): string {
  if (options?.hidden) {
    return `${currencySymbol} ****`;
  }
  const safe = roundMoney(amount);
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : options?.signed && safe > 0 ? '+' : '';

  if (options?.compact && abs >= 10000) {
    const wan = roundMoney(abs / 10000);
    return `${sign}${currencySymbol}${wan}万`;
  }

  const fixed = abs.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const trimmedDec = decPart === '00' ? '' : `.${decPart.replace(/0$/, '')}`;
  return `${sign}${currencySymbol}${formattedInt}${trimmedDec}`;
}

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

export function parseDateToLocalMidnight(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseDateToLocalMidnight(fromDateStr);
  const to = parseDateToLocalMidnight(toDateStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const d = parseDateToLocalMidnight(dateStr);
  d.setDate(d.getDate() + days);
  return getTodayDateString(d);
}

export function addMonthsToDateString(dateStr: string, months: number): string {
  const d = parseDateToLocalMidnight(dateStr);
  d.setMonth(d.getMonth() + months);
  return getTodayDateString(d);
}

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatFriendlyDate(
  dateStr: string,
  todayStr = getTodayDateString(),
  lang: 'zh' | 'en' = 'zh'
): string {
  if (dateStr === todayStr) return lang === 'en' ? 'Today' : '今天';
  const diff = diffCalendarDays(dateStr, todayStr);
  if (diff === 1) return lang === 'en' ? 'Yesterday' : '昨天';
  if (diff === 2 && lang === 'zh') return '前天';
  const [y, m, d] = dateStr.split('-');
  const currentYear = todayStr.slice(0, 4);
  if (lang === 'en') {
    const mon = EN_MONTHS[Math.max(0, Math.min(11, Number(m) - 1))];
    return y === currentYear ? `${mon} ${Number(d)}` : `${mon} ${Number(d)}, ${y}`;
  }
  if (y === currentYear) {
    return `${Number(m)}月${Number(d)}日`;
  }
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
