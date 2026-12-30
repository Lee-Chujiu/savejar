import type {
  AppSettings,
  BackupPayload,
  SavingsDataState,
  SavingsEntry,
  SavingsJar,
} from '../types/savings';
import { getTodayDateString, isValidDateString, roundMoney } from './format';

export const DEFAULT_SETTINGS: AppSettings = {
  currencySymbol: '¥',
  themeMode: 'system',
  hideAmounts: false,
  language: 'zh',
};

export function createBackupPayload(state: SavingsDataState): BackupPayload {
  return {
    app: 'SaveJar',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      jars: state.jars,
      entries: state.entries,
      settings: state.settings,
    },
  };
}

export function serializeBackup(state: SavingsDataState): string {
  return JSON.stringify(createBackupPayload(state), null, 2);
}

export function parseAndValidateBackup(rawJson: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('备份文件不是有效的 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('备份数据结构无效');
  }

  const obj = parsed as Record<string, unknown>;
  const dataNode =
    obj.app === 'SaveJar' && obj.data && typeof obj.data === 'object'
      ? (obj.data as Record<string, unknown>)
      : obj;

  if (!Array.isArray(dataNode.jars) || !Array.isArray(dataNode.entries)) {
    throw new Error('备份文件缺少 jars 或 entries 数据');
  }

  const nowIso = new Date().toISOString();
  const today = getTodayDateString();

  const jars: SavingsJar[] = dataNode.jars.map((raw, idx) => {
    if (!raw || typeof raw !== 'object') {
      throw new Error(`第 ${idx + 1} 个存钱罐数据格式错误`);
    }
    const j = raw as Record<string, unknown>;
    if (typeof j.id !== 'string' || !j.id.trim()) {
      throw new Error(`第 ${idx + 1} 个存钱罐缺少有效 ID`);
    }
    if (typeof j.name !== 'string' || !j.name.trim()) {
      throw new Error(`第 ${idx + 1} 个存钱罐缺少名称`);
    }
    const targetAmount = Number(j.targetAmount);
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      throw new Error(`存钱罐「${j.name}」目标金额无效`);
    }

    const targetDate =
      typeof j.targetDate === 'string' && isValidDateString(j.targetDate)
        ? j.targetDate
        : undefined;

    return {
      id: j.id.trim(),
      name: j.name.trim(),
      icon: typeof j.icon === 'string' && j.icon.trim() ? j.icon.trim() : '🎯',
      color: typeof j.color === 'string' && j.color.trim() ? j.color.trim() : '#15803D',
      targetAmount: roundMoney(targetAmount),
      targetDate,
      note: typeof j.note === 'string' ? j.note : undefined,
      status: j.status === 'archived' ? 'archived' : 'active',
      createdAt: typeof j.createdAt === 'string' ? j.createdAt : nowIso,
      updatedAt: typeof j.updatedAt === 'string' ? j.updatedAt : nowIso,
    };
  });

  const jarIds = new Set(jars.map((j) => j.id));

  const entries: SavingsEntry[] = [];
  for (const raw of dataNode.entries) {
    if (!raw || typeof raw !== 'object') continue;
    const e = raw as Record<string, unknown>;
    if (typeof e.id !== 'string' || typeof e.jarId !== 'string') continue;
    if (!jarIds.has(e.jarId)) continue;
    const amount = Number(e.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const type = e.type === 'withdraw' ? 'withdraw' : 'deposit';
    const date =
      typeof e.date === 'string' && isValidDateString(e.date) ? e.date : today;

    entries.push({
      id: e.id.trim(),
      jarId: e.jarId.trim(),
      type,
      amount: roundMoney(amount),
      date,
      note: typeof e.note === 'string' ? e.note : undefined,
      createdAt: typeof e.createdAt === 'string' ? e.createdAt : nowIso,
    });
  }

  const rawSettings =
    dataNode.settings && typeof dataNode.settings === 'object'
      ? (dataNode.settings as Record<string, unknown>)
      : {};

  const settings: AppSettings = {
    currencySymbol:
      typeof rawSettings.currencySymbol === 'string' && rawSettings.currencySymbol.trim()
        ? rawSettings.currencySymbol.trim()
        : DEFAULT_SETTINGS.currencySymbol,
    themeMode:
      rawSettings.themeMode === 'light' ||
      rawSettings.themeMode === 'dark' ||
      rawSettings.themeMode === 'system'
        ? rawSettings.themeMode
        : DEFAULT_SETTINGS.themeMode,
    hideAmounts: Boolean(rawSettings.hideAmounts),
    language: rawSettings.language === 'en' ? 'en' : 'zh',
  };

  return {
    app: 'SaveJar',
    schemaVersion: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : nowIso,
    data: {
      jars,
      entries,
      settings,
    },
  };
}

export function mergeSavingsState(
  current: SavingsDataState,
  incoming: SavingsDataState
): SavingsDataState {
  const jarMap = new Map<string, SavingsJar>();
  for (const jar of current.jars) {
    jarMap.set(jar.id, jar);
  }
  for (const jar of incoming.jars) {
    const existing = jarMap.get(jar.id);
    if (!existing || jar.updatedAt >= existing.updatedAt) {
      jarMap.set(jar.id, jar);
    }
  }

  const entryMap = new Map<string, SavingsEntry>();
  for (const entry of current.entries) {
    entryMap.set(entry.id, entry);
  }
  for (const entry of incoming.entries) {
    if (!entryMap.has(entry.id)) {
      entryMap.set(entry.id, entry);
    }
  }

  return {
    jars: Array.from(jarMap.values()),
    entries: Array.from(entryMap.values()).sort((a, b) =>
      b.date === a.date
        ? b.createdAt.localeCompare(a.createdAt)
        : b.date.localeCompare(a.date)
    ),
    settings: current.settings,
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportEntriesToCsv(
  jars: SavingsJar[],
  entries: SavingsEntry[]
): string {
  const jarNameById = new Map(jars.map((j) => [j.id, j.name]));
  const header = ['日期', '存钱罐', '类型', '金额', '备注', '记录ID'];
  const sorted = [...entries].sort((a, b) =>
    b.date === a.date
      ? b.createdAt.localeCompare(a.createdAt)
      : b.date.localeCompare(a.date)
  );

  const lines = [header.join(',')];
  for (const entry of sorted) {
    const jarName = jarNameById.get(entry.jarId) ?? '未知存钱罐';
    const typeLabel = entry.type === 'deposit' ? '存入' : '取出';
    const signedAmount =
      entry.type === 'deposit' ? entry.amount.toFixed(2) : (-entry.amount).toFixed(2);
    const row = [
      entry.date,
      jarName,
      typeLabel,
      signedAmount,
      entry.note ?? '',
      entry.id,
    ].map(escapeCsvCell);
    lines.push(row.join(','));
  }

  // UTF-8 BOM for Excel compatibility
  return `\uFEFF${lines.join('\r\n')}`;
}
