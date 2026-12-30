export type EntryType = 'deposit' | 'withdraw';

export type JarStatus = 'active' | 'archived';

export type ThemeMode = 'system' | 'light' | 'dark';

export type AppLanguage = 'zh' | 'en';

export interface SavingsJar {
  id: string;
  name: string;
  icon: string;
  color: string;
  targetAmount: number;
  targetDate?: string; // YYYY-MM-DD
  note?: string;
  status: JarStatus;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface SavingsEntry {
  id: string;
  jarId: string;
  type: EntryType;
  amount: number; // Always positive
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string; // ISO string
}

export interface AppSettings {
  currencySymbol: string;
  themeMode: ThemeMode;
  hideAmounts: boolean;
  language: AppLanguage;
}

export interface WebDavConfig {
  serverUrl: string; // e.g. https://dav.jianguoyun.com/dav/
  remotePath: string; // e.g. SaveJar/backup.json
  username: string;
  password: string;
  lastSyncedAt?: string;
  lastSyncDirection?: 'upload' | 'download';
}

export interface SavingsDataState {
  jars: SavingsJar[];
  entries: SavingsEntry[];
  settings: AppSettings;
}

export interface BackupPayload {
  app: 'SaveJar';
  schemaVersion: 1;
  exportedAt: string;
  data: SavingsDataState;
}

export interface JarSummary {
  jar: SavingsJar;
  savedAmount: number;
  totalDeposits: number;
  totalWithdrawals: number;
  remainingAmount: number;
  progress: number; // 0 to 1
  progressPercent: number; // 0 to 100+
  isCompleted: boolean;
  entryCount: number;
  lastEntryDate?: string;
  daysRemaining: number | null;
  isOverdue: boolean;
  dailyNeeded: number | null;
  weeklyNeeded: number | null;
  monthlyNeeded: number | null;
}

export interface MonthlyBucket {
  monthKey: string; // YYYY-MM
  label: string; // e.g. 12月
  deposits: number;
  withdrawals: number;
  net: number;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface OverallStats {
  totalSaved: number;
  totalTarget: number;
  overallProgress: number;
  totalDeposits: number;
  totalWithdrawals: number;
  thisMonthNet: number;
  thisMonthDeposits: number;
  activeJarCount: number;
  completedJarCount: number;
  archivedJarCount: number;
  depositCount: number;
  currentStreakDays: number;
  monthlyTrend: MonthlyBucket[];
  achievements: AchievementItem[];
}
