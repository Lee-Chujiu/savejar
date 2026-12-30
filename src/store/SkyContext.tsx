import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  POPULAR_CITIES,
  SKY_LABELS,
  type SkyCity,
  type SkyForecast,
  type SkyKind,
  type SkyNow,
  type SkyOverride,
} from '../sky/skyTypes';
import { fetchOpenMeteoForecast } from '../sky/openMeteo';

const SKY_STORAGE_KEY = 'savejar_sky_v1';
const REFRESH_MS = 30 * 60 * 1000;

interface SkyStoragePayload {
  city: SkyCity;
  forecast?: SkyForecast;
}

interface SkyContextValue {
  city: SkyCity;
  forecast: SkyForecast | null;
  effectiveNow: SkyNow;
  override: SkyOverride | null;
  loading: boolean;
  error: string | null;
  selectCity: (city: SkyCity) => Promise<void>;
  refreshWeather: () => Promise<void>;
  setOverride: (override: SkyOverride | null) => void;
}

const SkyContext = createContext<SkyContextValue | null>(null);

const DEFAULT_CITY: SkyCity = POPULAR_CITIES[5]; // 杭州，温和默认，可随时一键切换

export function SkyProvider({ children }: { children: React.ReactNode }) {
  const [city, setCity] = useState<SkyCity>(DEFAULT_CITY);
  const [forecast, setForecast] = useState<SkyForecast | null>(null);
  const [override, setOverride] = useState<SkyOverride | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persist = useCallback((nextCity: SkyCity, nextForecast?: SkyForecast) => {
    const payload: SkyStoragePayload = {
      city: nextCity,
      forecast: nextForecast,
    };
    void AsyncStorage.setItem(SKY_STORAGE_KEY, JSON.stringify(payload));
  }, []);

  const fetchForCity = useCallback(
    async (targetCity: SkyCity) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchOpenMeteoForecast(targetCity);
        setForecast(result);
        persist(targetCity, result);
      } catch (err) {
        setError(err instanceof Error ? err.message : '暂时没看到窗外天气');
      } finally {
        setLoading(false);
      }
    },
    [persist]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SKY_STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as SkyStoragePayload;
          if (parsed.city?.name) {
            setCity(parsed.city);
            if (parsed.forecast) {
              setForecast(parsed.forecast);
              const age =
                Date.now() - new Date(parsed.forecast.fetchedAt).getTime();
              if (age < REFRESH_MS) {
                return;
              }
            }
            await fetchForCity(parsed.city);
            return;
          }
        }
      } catch {
        // ignore bad cache
      }
      if (active) {
        await fetchForCity(DEFAULT_CITY);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchForCity]);

  const selectCity = useCallback(
    async (nextCity: SkyCity) => {
      setCity(nextCity);
      setOverride(null);
      persist(nextCity, undefined);
      await fetchForCity(nextCity);
    },
    [fetchForCity, persist]
  );

  const refreshWeather = useCallback(async () => {
    setOverride(null);
    await fetchForCity(city);
  }, [city, fetchForCity]);

  const effectiveNow = useMemo<SkyNow>(() => {
    const hour = new Date().getHours();
    const fallbackNight = hour < 6 || hour >= 19;
    const base: SkyNow = forecast?.now ?? {
      kind: 'sun',
      name: '晴',
      temp: 20,
      night: fallbackNight,
      feels: 20,
      humid: 55,
      wind: 8,
    };

    if (!override) return base;
    const tempByKind: Record<SkyKind, number> = {
      hot: 36,
      sun: override.night ? 18 : 24,
      cloud: override.night ? 16 : 21,
      gray: 17,
      drizzle: 15,
      rain: 14,
      storm: 16,
      snow: -2,
      fog: 11,
      wind: 13,
    };
    return {
      ...base,
      kind: override.kind,
      name: SKY_LABELS[override.kind],
      night: override.night,
      temp: tempByKind[override.kind],
    };
  }, [forecast, override]);

  const value = useMemo<SkyContextValue>(
    () => ({
      city,
      forecast,
      effectiveNow,
      override,
      loading,
      error,
      selectCity,
      refreshWeather,
      setOverride,
    }),
    [
      city,
      forecast,
      effectiveNow,
      override,
      loading,
      error,
      selectCity,
      refreshWeather,
    ]
  );

  return <SkyContext.Provider value={value}>{children}</SkyContext.Provider>;
}

export function useSky(): SkyContextValue {
  const ctx = useContext(SkyContext);
  if (!ctx) {
    throw new Error('useSky must be used within SkyProvider');
  }
  return ctx;
}
