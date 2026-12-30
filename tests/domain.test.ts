/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeDepositStreak,
  computeJarSummary,
  computeMonthlyTrend,
  computeOverallStats,
} from '../src/domain/calculations';
import {
  DEFAULT_SETTINGS,
  exportEntriesToCsv,
  mergeSavingsState,
  parseAndValidateBackup,
  serializeBackup,
} from '../src/domain/backup';
import {
  formatMoney,
  isValidDateString,
  roundMoney,
} from '../src/domain/format';
import {
  buildWebDavUrls,
  encodeUtf8Base64,
} from '../src/services/webdav';
import {
  buildInkBoxBorderPath,
  buildInkBrushPath,
  buildInkDiscPath,
  buildInkRingPath,
  buildInkRulePath,
  buildPenStrokePath,
} from '../src/ink/inkPath';
import { pickHomeSay } from '../src/say/lines';
import {
  formatDeg,
  skyOfWmoCode,
  windLevel,
} from '../src/sky/skyTypes';
import { parseOpenMeteoForecast } from '../src/sky/openMeteo';
import type { SavingsDataState, SavingsEntry, SavingsJar } from '../src/types/savings';

const SAMPLE_JAR: SavingsJar = {
  id: 'jar_1',
  name: '旅行基金',
  icon: '✈️',
  color: '#0369A1',
  targetAmount: 5000,
  targetDate: '2027-01-31',
  status: 'active',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const SAMPLE_ENTRIES: SavingsEntry[] = [
  {
    id: 'e1',
    jarId: 'jar_1',
    type: 'deposit',
    amount: 1200.1,
    date: '2026-12-28',
    note: '工资结余',
    createdAt: '2026-12-28T08:00:00.000Z',
  },
  {
    id: 'e2',
    jarId: 'jar_1',
    type: 'deposit',
    amount: 800.2,
    date: '2026-12-29',
    note: '奖金',
    createdAt: '2026-12-29T08:00:00.000Z',
  },
  {
    id: 'e3',
    jarId: 'jar_1',
    type: 'withdraw',
    amount: 0.3,
    date: '2026-12-30',
    note: '零钱调整',
    createdAt: '2026-12-30T08:00:00.000Z',
  },
];

test('roundMoney and formatMoney prevent floating-point drift and support privacy masking', () => {
  assert.equal(roundMoney(0.1 + 0.2), 0.3);
  assert.equal(formatMoney(12345.5, '¥'), '¥12,345.5');
  assert.equal(formatMoney(2000, '¥', { signed: true }), '+¥2,000');
  assert.equal(formatMoney(-150, '¥'), '-¥150');
  assert.equal(formatMoney(9999, '¥', { hidden: true }), '¥ ****');
  assert.equal(isValidDateString('2026-02-28'), true);
  assert.equal(isValidDateString('2026-02-30'), false);
});

test('computeJarSummary calculates exact balance, progress, and daily/monthly pacing', () => {
  const summary = computeJarSummary(SAMPLE_JAR, SAMPLE_ENTRIES, '2026-12-30');
  assert.equal(summary.savedAmount, 2000);
  assert.equal(summary.remainingAmount, 3000);
  assert.equal(summary.progress, 0.4);
  assert.equal(summary.progressPercent, 40);
  assert.equal(summary.isCompleted, false);
  assert.equal(summary.daysRemaining, 32);
  assert.equal(summary.dailyNeeded, 93.75);
  assert.equal(summary.isOverdue, false);
});

test('computeDepositStreak counts consecutive deposit days ending today or yesterday', () => {
  const streak = computeDepositStreak(SAMPLE_ENTRIES, '2026-12-30');
  // Deposits on 12-28 and 12-29 (yesterday), 12-30 was withdraw only -> streak = 2
  assert.equal(streak, 2);

  const broken = computeDepositStreak(SAMPLE_ENTRIES, '2027-01-05');
  assert.equal(broken, 0);
});

test('computeMonthlyTrend and computeOverallStats aggregate across months', () => {
  const trend = computeMonthlyTrend(SAMPLE_ENTRIES, 6, '2026-12-30');
  assert.equal(trend.length, 6);
  const dec = trend[trend.length - 1];
  assert.equal(dec.monthKey, '2026-12');
  assert.equal(dec.deposits, 2000.3);
  assert.equal(dec.withdrawals, 0.3);
  assert.equal(dec.net, 2000);

  const stats = computeOverallStats([SAMPLE_JAR], SAMPLE_ENTRIES, '2026-12-30');
  assert.equal(stats.totalSaved, 2000);
  assert.equal(stats.totalTarget, 5000);
  assert.equal(stats.thisMonthNet, 2000);
  assert.equal(
    stats.achievements.find((a) => a.id === 'total_1000')?.unlocked,
    true
  );
  assert.equal(
    stats.achievements.find((a) => a.id === 'total_10000')?.unlocked,
    false
  );
});

test('backup serialize, validate, merge, and CSV export work cleanly', () => {
  const state: SavingsDataState = {
    jars: [SAMPLE_JAR],
    entries: SAMPLE_ENTRIES,
    settings: { ...DEFAULT_SETTINGS },
  };
  const json = serializeBackup(state);
  const parsed = parseAndValidateBackup(json);
  assert.equal(parsed.app, 'SaveJar');
  assert.equal(parsed.data.jars.length, 1);
  assert.equal(parsed.data.entries.length, 3);

  const incoming: SavingsDataState = {
    jars: [
      { ...SAMPLE_JAR, name: '旅行基金（新）', updatedAt: '2026-12-31T00:00:00.000Z' },
      { ...SAMPLE_JAR, id: 'jar_2', name: '应急备用金', targetAmount: 10000 },
    ],
    entries: [
      SAMPLE_ENTRIES[0],
      {
        id: 'e4',
        jarId: 'jar_2',
        type: 'deposit',
        amount: 500,
        date: '2026-12-30',
        note: '新存入',
        createdAt: '2026-12-30T10:00:00.000Z',
      },
    ],
    settings: { ...DEFAULT_SETTINGS },
  };
  const merged = mergeSavingsState(state, incoming);
  assert.equal(merged.jars.length, 2);
  assert.equal(merged.jars.find((j) => j.id === 'jar_1')?.name, '旅行基金（新）');
  assert.equal(merged.entries.length, 4);

  const csv = exportEntriesToCsv(state.jars, state.entries);
  assert.ok(csv.startsWith('\uFEFF日期,存钱罐,类型,金额,备注,记录ID'));
  assert.ok(csv.includes('旅行基金,存入,1200.10,工资结余,e1'));
  assert.ok(csv.includes('旅行基金,取出,-0.30,零钱调整,e3'));
});

test('WebDAV URL builder and UTF-8 Base64 encoder work properly', () => {
  const urls = buildWebDavUrls(
    'https://dav.jianguoyun.com/dav///',
    '/SaveJar/backups/my backup.json'
  );
  assert.equal(urls.baseUrl, 'https://dav.jianguoyun.com/dav/');
  assert.deepEqual(urls.folderUrls, [
    'https://dav.jianguoyun.com/dav/SaveJar/',
    'https://dav.jianguoyun.com/dav/SaveJar/backups/',
  ]);
  assert.equal(
    urls.fileUrl,
    'https://dav.jianguoyun.com/dav/SaveJar/backups/my%20backup.json'
  );
  assert.equal(encodeUtf8Base64('user:pass'), 'dXNlcjpwYXNz');
});

test('hand-drawn ink path generators and warm home say lines produce valid outputs', () => {
  const ring = buildInkRingPath(180, 64, 14, 5);
  assert.ok(ring.startsWith('M') && ring.endsWith('Z'));
  const disc = buildInkDiscPath(48, 3);
  assert.ok(disc.startsWith('M') && disc.endsWith('Z'));
  const brush = buildInkBrushPath(120, 40, 9);
  assert.ok(brush.startsWith('M') && brush.endsWith('Z'));
  const rule = buildInkRulePath(240, 2);
  assert.ok(rule.startsWith('M') && rule.endsWith('Z'));
  const border = buildInkBoxBorderPath(220, 96, 2.2, 16, 4);
  assert.ok(border.startsWith('M') && border.endsWith('Z'));
  const pen = buildPenStrokePath([{ x: 0, y: 0 }, { x: 80, y: 12 }], 2.4, 3);
  assert.ok(pen.startsWith('M') && pen.endsWith('Z'));

  const enSay = pickHomeSay({
    totalSaved: 5000,
    completedCount: 0,
    activeCount: 2,
    weatherKind: 'rain',
    isNight: false,
    lang: 'en',
  });
  assert.ok(enSay.toLowerCase().includes('rain'));

  const emptySay = pickHomeSay({ totalSaved: 0, completedCount: 0, activeCount: 0 });
  assert.ok(emptySay.includes('第一只'));
  const activeSay = pickHomeSay({
    totalSaved: 5000,
    completedCount: 0,
    activeCount: 2,
    weatherKind: 'rain',
    isNight: false,
    now: new Date(2026, 11, 30, 9, 0),
  });
  assert.ok(activeSay.includes('雨'));
});

test('Open-Meteo weather mapping, wind levels, and forecast parser work properly', () => {
  assert.equal(skyOfWmoCode(0).kind, 'sun');
  assert.equal(skyOfWmoCode(0, { temp: 36 }).kind, 'hot');
  assert.equal(skyOfWmoCode(2, { wind: 45 }).kind, 'wind');
  assert.equal(skyOfWmoCode(95).kind, 'storm');
  assert.equal(skyOfWmoCode(73).kind, 'snow');
  assert.equal(windLevel(45), 6);
  assert.equal(formatDeg(-3.4), '–3°');

  const parsed = parseOpenMeteoForecast({
    current: {
      temperature_2m: 14.6,
      relative_humidity_2m: 78,
      apparent_temperature: 13.2,
      is_day: 1,
      weather_code: 61,
      wind_speed_10m: 12,
    },
    daily: {
      time: ['2026-12-30', '2026-12-31'],
      weather_code: [61, 0],
      temperature_2m_min: [10.2, 8.4],
      temperature_2m_max: [16.8, 17.5],
      precipitation_probability_max: [80, 10],
      wind_speed_10m_max: [18, 9],
    },
  });
  assert.equal(parsed.now.kind, 'drizzle');
  assert.equal(parsed.now.night, false);
  assert.equal(parsed.days.length, 2);
  assert.equal(parsed.days[0].chance, 80);
  assert.equal(parsed.days[1].kind, 'sun');
});
