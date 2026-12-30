import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { SavingsDataState, WebDavConfig } from '../types/savings';
import { DEFAULT_SETTINGS, parseAndValidateBackup } from '../domain/backup';
import { createSampleData } from '../domain/sampleData';

const DATA_STORAGE_KEY = 'savejar_data_v1';
const WEBDAV_META_KEY = 'savejar_webdav_meta_v1';
const WEBDAV_PASSWORD_KEY = 'savejar_webdav_password_v1';

export const DEFAULT_WEBDAV_CONFIG: WebDavConfig = {
  serverUrl: 'https://dav.jianguoyun.com/dav/',
  remotePath: 'SaveJar/savejar-backup.json',
  username: '',
  password: '',
};

export async function loadSavingsData(): Promise<SavingsDataState> {
  try {
    const raw = await AsyncStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      const initial = createSampleData();
      await saveSavingsData(initial);
      return initial;
    }
    const parsed = parseAndValidateBackup(raw);
    return parsed.data;
  } catch {
    return {
      jars: [],
      entries: [],
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

export async function saveSavingsData(state: SavingsDataState): Promise<void> {
  const payload = JSON.stringify({
    app: 'SaveJar',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: state,
  });
  await AsyncStorage.setItem(DATA_STORAGE_KEY, payload);
}

export async function loadWebDavConfig(): Promise<WebDavConfig> {
  try {
    const rawMeta = await AsyncStorage.getItem(WEBDAV_META_KEY);
    const meta = rawMeta ? (JSON.parse(rawMeta) as Partial<WebDavConfig>) : {};
    let password = '';

    if (Platform.OS !== 'web') {
      const secureValue = await SecureStore.getItemAsync(WEBDAV_PASSWORD_KEY);
      password = secureValue ?? '';
    } else {
      password = (await AsyncStorage.getItem(WEBDAV_PASSWORD_KEY)) ?? '';
    }

    return {
      serverUrl: meta.serverUrl ?? DEFAULT_WEBDAV_CONFIG.serverUrl,
      remotePath: meta.remotePath ?? DEFAULT_WEBDAV_CONFIG.remotePath,
      username: meta.username ?? '',
      password,
      lastSyncedAt: meta.lastSyncedAt,
      lastSyncDirection: meta.lastSyncDirection,
    };
  } catch {
    return { ...DEFAULT_WEBDAV_CONFIG };
  }
}

export async function saveWebDavConfig(config: WebDavConfig): Promise<void> {
  const { password, ...meta } = config;
  await AsyncStorage.setItem(WEBDAV_META_KEY, JSON.stringify(meta));
  if (Platform.OS !== 'web') {
    if (password) {
      await SecureStore.setItemAsync(WEBDAV_PASSWORD_KEY, password);
    } else {
      await SecureStore.deleteItemAsync(WEBDAV_PASSWORD_KEY);
    }
  } else {
    await AsyncStorage.setItem(WEBDAV_PASSWORD_KEY, password);
  }
}
