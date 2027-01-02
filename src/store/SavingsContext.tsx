import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import type {
  AppSettings,
  EntryType,
  JarSummary,
  OverallStats,
  SavingsDataState,
  SavingsEntry,
  SavingsJar,
  WebDavConfig,
} from '../types/savings';
import {
  DEFAULT_SETTINGS,
  mergeSavingsState,
  parseAndValidateBackup,
} from '../domain/backup';
import {
  computeJarSummary,
  computeOverallStats,
} from '../domain/calculations';
import { createId, getTodayDateString, roundMoney } from '../domain/format';
import {
  createCelebrationSampleData,
  createSampleData,
  localizeSampleItems,
} from '../domain/sampleData';
import {
  DEFAULT_WEBDAV_CONFIG,
  loadSavingsData,
  loadWebDavConfig,
  saveSavingsData,
  saveWebDavConfig,
} from '../services/storage';
import { DARK_PALETTE, LIGHT_PALETTE, type ThemePalette } from '../theme/tokens';

export interface CreateJarInput {
  name: string;
  icon: string;
  color: string;
  targetAmount: number;
  initialAmount?: number;
  targetDate?: string;
  note?: string;
}

export interface UpdateJarInput {
  id: string;
  name: string;
  icon: string;
  color: string;
  targetAmount: number;
  targetDate?: string;
  note?: string;
}

export interface CreateEntryInput {
  jarId: string;
  type: EntryType;
  amount: number;
  date: string;
  note?: string;
}

export interface UpdateEntryInput extends CreateEntryInput {
  id: string;
}

interface SavingsContextValue {
  ready: boolean;
  state: SavingsDataState;
  palette: ThemePalette;
  jarSummaries: JarSummary[];
  overallStats: OverallStats;
  webDavConfig: WebDavConfig;
  createJar: (input: CreateJarInput) => SavingsJar;
  updateJar: (input: UpdateJarInput) => void;
  toggleArchiveJar: (jarId: string) => void;
  deleteJar: (jarId: string) => void;
  addEntry: (input: CreateEntryInput) => SavingsEntry;
  updateEntry: (input: UpdateEntryInput) => void;
  deleteEntry: (entryId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  importBackupJson: (
    rawJson: string,
    mode: 'replace' | 'merge'
  ) => { jarCount: number; entryCount: number };
  resetToSampleData: () => void;
  loadScenario: (scenario: 'demo' | 'celebrate' | 'empty') => void;
  clearAllData: () => void;
  updateWebDavConfig: (config: WebDavConfig) => Promise<void>;
}

const SavingsContext = createContext<SavingsContextValue | null>(null);

export function SavingsProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<SavingsDataState>({
    jars: [],
    entries: [],
    settings: { ...DEFAULT_SETTINGS },
  });
  const [webDavConfig, setWebDavConfig] = useState<WebDavConfig>({
    ...DEFAULT_WEBDAV_CONFIG,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedData, loadedWebDav] = await Promise.all([
        loadSavingsData(),
        loadWebDavConfig(),
      ]);
      if (!active) return;
      setState(localizeSampleItems(loadedData, loadedData.settings.language));
      setWebDavConfig(loadedWebDav);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const commitState = useCallback(
    (updater: (prev: SavingsDataState) => SavingsDataState) => {
      setState((prev) => {
        const next = updater(prev);
        void saveSavingsData(next);
        return next;
      });
    },
    []
  );

  const createJar = useCallback(
    (input: CreateJarInput): SavingsJar => {
      const nowIso = new Date().toISOString();
      const jar: SavingsJar = {
        id: createId('jar'),
        name: input.name.trim(),
        icon: input.icon,
        color: input.color,
        targetAmount: roundMoney(input.targetAmount),
        targetDate: input.targetDate?.trim() || undefined,
        note: input.note?.trim() || undefined,
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const initialAmt = roundMoney(input.initialAmount ?? 0);
      const initialEntry: SavingsEntry | null =
        initialAmt > 0
          ? {
              id: createId('entry'),
              jarId: jar.id,
              type: 'deposit',
              amount: initialAmt,
              date: getTodayDateString(),
              note: '初始存入',
              createdAt: nowIso,
            }
          : null;

      commitState((prev) => ({
        ...prev,
        jars: [jar, ...prev.jars],
        entries: initialEntry ? [initialEntry, ...prev.entries] : prev.entries,
      }));

      return jar;
    },
    [commitState]
  );

  const updateJar = useCallback(
    (input: UpdateJarInput) => {
      const nowIso = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        jars: prev.jars.map((j) =>
          j.id === input.id
            ? {
                ...j,
                name: input.name.trim(),
                icon: input.icon,
                color: input.color,
                targetAmount: roundMoney(input.targetAmount),
                targetDate: input.targetDate?.trim() || undefined,
                note: input.note?.trim() || undefined,
                updatedAt: nowIso,
              }
            : j
        ),
      }));
    },
    [commitState]
  );

  const toggleArchiveJar = useCallback(
    (jarId: string) => {
      const nowIso = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        jars: prev.jars.map((j) =>
          j.id === jarId
            ? {
                ...j,
                status: j.status === 'archived' ? 'active' : 'archived',
                updatedAt: nowIso,
              }
            : j
        ),
      }));
    },
    [commitState]
  );

  const deleteJar = useCallback(
    (jarId: string) => {
      commitState((prev) => ({
        ...prev,
        jars: prev.jars.filter((j) => j.id !== jarId),
        entries: prev.entries.filter((e) => e.jarId !== jarId),
      }));
    },
    [commitState]
  );

  const addEntry = useCallback(
    (input: CreateEntryInput): SavingsEntry => {
      const nowIso = new Date().toISOString();
      const entry: SavingsEntry = {
        id: createId('entry'),
        jarId: input.jarId,
        type: input.type,
        amount: roundMoney(input.amount),
        date: input.date,
        note: input.note?.trim() || undefined,
        createdAt: nowIso,
      };
      commitState((prev) => ({
        ...prev,
        entries: [entry, ...prev.entries],
        jars: prev.jars.map((j) =>
          j.id === input.jarId ? { ...j, updatedAt: nowIso } : j
        ),
      }));
      return entry;
    },
    [commitState]
  );

  const updateEntry = useCallback(
    (input: UpdateEntryInput) => {
      const nowIso = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        entries: prev.entries.map((e) =>
          e.id === input.id
            ? {
                ...e,
                jarId: input.jarId,
                type: input.type,
                amount: roundMoney(input.amount),
                date: input.date,
                note: input.note?.trim() || undefined,
              }
            : e
        ),
        jars: prev.jars.map((j) =>
          j.id === input.jarId ? { ...j, updatedAt: nowIso } : j
        ),
      }));
    },
    [commitState]
  );

  const deleteEntry = useCallback(
    (entryId: string) => {
      commitState((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entryId),
      }));
    },
    [commitState]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      commitState((prev) => {
        const nextSettings: AppSettings = {
          ...prev.settings,
          ...patch,
        };
        const nextState: SavingsDataState = {
          ...prev,
          settings: nextSettings,
        };
        if (patch.language && patch.language !== prev.settings.language) {
          return localizeSampleItems(nextState, patch.language);
        }
        return nextState;
      });
    },
    [commitState]
  );

  const importBackupJson = useCallback(
    (rawJson: string, mode: 'replace' | 'merge') => {
      const parsed = parseAndValidateBackup(rawJson);
      commitState((prev) =>
        mode === 'replace'
          ? parsed.data
          : mergeSavingsState(prev, parsed.data)
      );
      return {
        jarCount: parsed.data.jars.length,
        entryCount: parsed.data.entries.length,
      };
    },
    [commitState]
  );

  const resetToSampleData = useCallback(() => {
    commitState((prev) => {
      const sample = createSampleData(undefined, prev.settings.language);
      return {
        ...sample,
        settings: prev.settings,
      };
    });
  }, [commitState]);

  const loadScenario = useCallback(
    (scenario: 'demo' | 'celebrate' | 'empty') => {
      commitState((prev) => {
        if (scenario === 'empty') {
          return { jars: [], entries: [], settings: prev.settings };
        }
        const next =
          scenario === 'celebrate'
            ? createCelebrationSampleData(undefined, prev.settings.language)
            : createSampleData(undefined, prev.settings.language);
        return {
          ...next,
          settings: prev.settings,
        };
      });
    },
    [commitState]
  );

  const clearAllData = useCallback(() => {
    commitState((prev) => ({
      jars: [],
      entries: [],
      settings: prev.settings,
    }));
  }, [commitState]);

  const updateWebDavConfig = useCallback(async (config: WebDavConfig) => {
    setWebDavConfig(config);
    await saveWebDavConfig(config);
  }, []);

  const palette = useMemo<ThemePalette>(() => {
    const mode = state.settings.themeMode;
    const useDark =
      mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
    return useDark ? DARK_PALETTE : LIGHT_PALETTE;
  }, [state.settings.themeMode, systemScheme]);

  const todayStr = getTodayDateString();

  const jarSummaries = useMemo(
    () =>
      state.jars.map((jar) => computeJarSummary(jar, state.entries, todayStr)),
    [state.jars, state.entries, todayStr]
  );

  const overallStats = useMemo(
    () => computeOverallStats(state.jars, state.entries, todayStr),
    [state.jars, state.entries, todayStr]
  );

  const value = useMemo<SavingsContextValue>(
    () => ({
      ready,
      state,
      palette,
      jarSummaries,
      overallStats,
      webDavConfig,
      createJar,
      updateJar,
      toggleArchiveJar,
      deleteJar,
      addEntry,
      updateEntry,
      deleteEntry,
      updateSettings,
      importBackupJson,
      resetToSampleData,
      loadScenario,
      clearAllData,
      updateWebDavConfig,
    }),
    [
      ready,
      state,
      palette,
      jarSummaries,
      overallStats,
      webDavConfig,
      createJar,
      updateJar,
      toggleArchiveJar,
      deleteJar,
      addEntry,
      updateEntry,
      deleteEntry,
      updateSettings,
      importBackupJson,
      resetToSampleData,
      loadScenario,
      clearAllData,
      updateWebDavConfig,
    ]
  );

  return (
    <SavingsContext.Provider value={value}>{children}</SavingsContext.Provider>
  );
}

export function useSavings(): SavingsContextValue {
  const ctx = useContext(SavingsContext);
  if (!ctx) {
    throw new Error('useSavings must be used within SavingsProvider');
  }
  return ctx;
}
