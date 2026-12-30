import {
  skyOfWmoCode,
  type SkyCity,
  type SkyDay,
  type SkyForecast,
} from './skyTypes';

function toNum(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

export function parseOpenMeteoForecast(
  raw: Record<string, unknown>,
  fetchedAt: string = new Date().toISOString()
): SkyForecast {
  if (raw.error === true) {
    throw new Error(String(raw.reason ?? '天气接口返回错误'));
  }

  const current = (raw.current ?? {}) as Record<string, unknown>;
  const temp = toNum(current.temperature_2m);
  const code = toNum(current.weather_code);
  const wind = toNum(current.wind_speed_10m);

  if (temp === undefined || code === undefined) {
    throw new Error('实时天气数据不完整');
  }

  const mapped = skyOfWmoCode(Math.round(code), { temp, wind });
  const now = {
    kind: mapped.kind,
    name: mapped.name,
    temp,
    night: current.is_day === 0,
    feels: toNum(current.apparent_temperature),
    humid: toNum(current.relative_humidity_2m),
    wind,
  };

  const daily = (raw.daily ?? {}) as Record<string, unknown>;
  const times = Array.isArray(daily.time) ? daily.time : [];
  const codes = Array.isArray(daily.weather_code) ? daily.weather_code : [];
  const mins = Array.isArray(daily.temperature_2m_min)
    ? daily.temperature_2m_min
    : [];
  const maxs = Array.isArray(daily.temperature_2m_max)
    ? daily.temperature_2m_max
    : [];
  const probs = Array.isArray(daily.precipitation_probability_max)
    ? daily.precipitation_probability_max
    : [];
  const winds = Array.isArray(daily.wind_speed_10m_max)
    ? daily.wind_speed_10m_max
    : [];

  const days: SkyDay[] = [];
  for (let i = 0; i < times.length; i += 1) {
    const date = typeof times[i] === 'string' ? times[i] : '';
    const lo = toNum(mins[i]);
    const hi = toNum(maxs[i]);
    const dCode = toNum(codes[i]);
    if (!date || lo === undefined || hi === undefined || dCode === undefined) {
      continue;
    }
    const dMapped = skyOfWmoCode(Math.round(dCode), {
      temp: hi,
      wind: toNum(winds[i]),
    });
    const prob = toNum(probs[i]);
    days.push({
      date,
      kind: dMapped.kind,
      name: dMapped.name,
      lo: Math.min(lo, hi),
      hi: Math.max(lo, hi),
      chance:
        prob !== undefined ? Math.max(0, Math.min(100, Math.round(prob))) : undefined,
    });
  }

  return { fetchedAt, now, days };
}

export async function fetchOpenMeteoForecast(
  city: SkyCity
): Promise<SkyForecast> {
  const params = new URLSearchParams({
    latitude: city.lat.toFixed(4),
    longitude: city.lon.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
    timezone: 'auto',
    forecast_days: '7',
  });

  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  );
  if (!res.ok) {
    throw new Error(`天气请求失败（HTTP ${res.status}）`);
  }
  const json = (await res.json()) as Record<string, unknown>;
  return parseOpenMeteoForecast(json);
}

export async function searchCitiesOnline(query: string): Promise<SkyCity[]> {
  const q = query.trim();
  if (!q) return [];
  const params = new URLSearchParams({
    name: q,
    count: '8',
    language: 'zh',
    format: 'json',
  });
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`
  );
  if (!res.ok) return [];
  const json = (await res.json()) as {
    results?: {
      name?: string;
      admin1?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
    }[];
  };
  if (!Array.isArray(json.results)) return [];
  return json.results
    .filter(
      (r) =>
        typeof r.name === 'string' &&
        typeof r.latitude === 'number' &&
        typeof r.longitude === 'number'
    )
    .map((r) => ({
      name: r.name!,
      of: [r.admin1, r.country].filter(Boolean).join(' · '),
      lat: r.latitude!,
      lon: r.longitude!,
    }));
}
