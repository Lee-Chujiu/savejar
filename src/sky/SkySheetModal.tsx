import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getFontFamily, type AppLanguage, type ThemePalette } from '../theme/tokens';
import { useSky } from '../store/SkyContext';
import {
  formatDeg,
  POPULAR_CITIES,
  windLevel,
  type SkyCity,
  type SkyKind,
} from './skyTypes';
import { getCityDisplayName, getSkyLabel } from '../i18n/translations';
import { searchCitiesOnline } from './openMeteo';
import { formatFriendlyDate } from '../domain/format';
import {
  InkBox,
  InkBtn,
  InkChip,
  InkHair,
  InkSec,
} from '../ink/InkPrimitives';

interface SkySheetModalProps {
  visible: boolean;
  palette: ThemePalette;
  lang?: AppLanguage;
  onClose: () => void;
}

const PREVIEW_KINDS: SkyKind[] = [
  'sun',
  'cloud',
  'drizzle',
  'rain',
  'storm',
  'snow',
  'wind',
  'fog',
  'hot',
];

/** 手绘温度区间条（对齐 family-menu SkySpan：细线是七天区间，粗橙线是这一天） */
function SkyTempSpan({
  lo,
  hi,
  min,
  max,
  palette,
}: {
  lo: number;
  hi: number;
  min: number;
  max: number;
  palette: ThemePalette;
}) {
  const width = 92;
  const range = Math.max(1, max - min);
  const x1 = 4 + ((lo - min) / range) * (width - 8);
  const x2 = Math.max(x1 + 8, 4 + ((hi - min) / range) * (width - 8));

  return (
    <Svg width={width} height={14} viewBox={`0 0 ${width} 14`}>
      <Path
        d={`M2 7.5 Q${width / 2} 6.5 ${width - 2} 7.5`}
        fill="none"
        stroke={palette.pen}
        strokeWidth={1.3}
        opacity={0.55}
        strokeLinecap="round"
      />
      <Path
        d={`M${x1} 7.2 Q${(x1 + x2) / 2} 6.2 ${x2} 7.2`}
        fill="none"
        stroke={palette.accent}
        strokeWidth={5.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SkySheetModal({
  visible,
  palette,
  lang = 'zh',
  onClose,
}: SkySheetModalProps) {
  const isEn = lang === 'en';
  const displayFont = getFontFamily(lang, 'display');
  const {
    city,
    forecast,
    effectiveNow,
    override,
    loading,
    error,
    selectCity,
    refreshWeather,
    setOverride,
  } = useSky();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SkyCity[]>([]);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const localMatches = POPULAR_CITIES.filter((c) => c.name.includes(q));
      const remote = await searchCitiesOnline(q);
      const merged: SkyCity[] = [...localMatches];
      for (const r of remote) {
        if (!merged.some((m) => m.name === r.name && m.of === r.of)) {
          merged.push(r);
        }
      }
      setSearchResults(merged);
    } finally {
      setSearching(false);
    }
  };

  const days = forecast?.days ?? [];
  const weekMin = days.length > 0 ? Math.min(...days.map((d) => d.lo)) : 0;
  const weekMax = days.length > 0 ? Math.max(...days.map((d) => d.hi)) : 30;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.bg, borderColor: palette.text },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: palette.pen }]} />
          </View>

          <View style={styles.topRow}>
            <View>
              <Text
                style={[
                  styles.cityTitle,
                  { color: palette.text, fontFamily: displayFont },
                ]}
              >
                {getCityDisplayName(city.name, lang)} ·{' '}
                {isEn ? getSkyLabel(effectiveNow.kind, 'en') : effectiveNow.name}{' '}
                {formatDeg(effectiveNow.temp)}
              </Text>
              <Text style={[styles.subInfo, { color: palette.text2 }]}>
                {effectiveNow.feels !== undefined
                  ? `${isEn ? 'Feels' : '体感'} ${formatDeg(effectiveNow.feels)}`
                  : ''}
                {effectiveNow.humid !== undefined
                  ? ` · ${isEn ? 'Humidity' : '湿度'} ${Math.round(effectiveNow.humid)}%`
                  : ''}
                {effectiveNow.wind !== undefined
                  ? ` · ${isEn ? `Wind L${windLevel(effectiveNow.wind)}` : `${windLevel(effectiveNow.wind)}级风`}`
                  : ''}
              </Text>
            </View>
            <InkBtn
              label={
                loading
                  ? isEn
                    ? 'Updating…'
                    : '刷新中…'
                  : isEn
                    ? 'Refresh'
                    : '刷新'
              }
              palette={palette}
              small
              disabled={loading}
              onPress={() => void refreshWeather()}
            />
          </View>

          <InkHair color={palette.line} seed={4} style={{ marginHorizontal: 22 }} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {error ? (
              <Text style={[styles.errText, { color: palette.danger }]}>
                {error}
              </Text>
            ) : null}

            <InkSec
              title={isEn ? '7-Day Forecast' : '未来七天'}
              right="Open-Meteo"
              palette={palette}
              seed={2}
              style={{ marginTop: 14, marginBottom: 8 }}
            />

            {days.length === 0 ? (
              <View style={styles.emptyDays}>
                {loading ? (
                  <ActivityIndicator size="small" color={palette.cta} />
                ) : (
                  <Text style={{ color: palette.text2, fontSize: 13 }}>
                    {isEn
                      ? 'Tap Refresh or pick a city below'
                      : '点右上角刷新，或先选一座城市看看窗外'}
                  </Text>
                )}
              </View>
            ) : (
              days.map((d, idx) => (
                <View key={d.date}>
                  <View style={styles.dayRow}>
                    <Text style={[styles.dayDate, { color: palette.text }]}>
                      {idx === 0
                        ? isEn
                          ? 'Today'
                          : '今天'
                        : formatFriendlyDate(d.date, undefined, lang)}
                    </Text>
                    <Text style={[styles.dayCond, { color: palette.text2 }]}>
                      {isEn ? getSkyLabel(d.kind, 'en') : d.name}
                      {d.chance !== undefined && d.chance >= 20
                        ? ` ${d.chance}%`
                        : ''}
                    </Text>
                    <Text style={[styles.dayNum, { color: palette.text2 }]}>
                      {formatDeg(d.lo)}
                    </Text>
                    <SkyTempSpan
                      lo={d.lo}
                      hi={d.hi}
                      min={weekMin}
                      max={weekMax}
                      palette={palette}
                    />
                    <Text style={[styles.dayNum, { color: palette.text }]}>
                      {formatDeg(d.hi)}
                    </Text>
                  </View>
                  {idx < days.length - 1 && (
                    <InkHair color={palette.line} seed={idx + 1} />
                  )}
                </View>
              ))
            )}

            <InkSec
              title={isEn ? 'Switch city' : '换一座城市'}
              palette={palette}
              seed={5}
              style={{ marginTop: 22, marginBottom: 10 }}
            />

            <View style={styles.searchRow}>
              <InkBox
                fill={palette.surface}
                line={palette.pen}
                strokeWidth={1.5}
                radius={12}
                seed={12}
                shiftX={0}
                shiftY={0}
                style={{ flex: 1 }}
              >
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={() => void handleSearch()}
                  placeholder={
                    isEn
                      ? 'Search any city, e.g. Tokyo, London, Kyoto…'
                      : '搜城市名，如：苏州、三亚、东京…'
                  }
                  placeholderTextColor={palette.text3}
                  style={[styles.searchInput, { color: palette.text }]}
                />
              </InkBox>
              <InkBtn
                label={searching ? '…' : isEn ? 'Search' : '搜索'}
                palette={palette}
                primary
                small
                onPress={() => void handleSearch()}
              />
            </View>

            {searchResults.length > 0 && (
              <View style={styles.searchResultWrap}>
                {searchResults.map((c, idx) => (
                  <Pressable
                    key={`${c.name}_${c.lat}_${idx}`}
                    onPress={() => {
                      void selectCity(c);
                      setSearchResults([]);
                      setQuery('');
                    }}
                    style={styles.searchResultRow}
                  >
                    <Text style={[styles.resultName, { color: palette.text }]}>
                      {c.name}
                    </Text>
                    {c.of ? (
                      <Text style={[styles.resultOf, { color: palette.text2 }]}>
                        {c.of}
                      </Text>
                    ) : null}
                  </Pressable>
                ))}
              </View>
            )}

            <View style={styles.cityChips}>
              {POPULAR_CITIES.map((c) => (
                <InkChip
                  key={c.name}
                  label={getCityDisplayName(c.name, lang)}
                  on={city.name === c.name && !override}
                  palette={palette}
                  onPress={() => void selectCity(c)}
                />
              ))}
            </View>

            <InkSec
              title={isEn ? 'Preview weather' : '窗外天气试看'}
              right={
                override
                  ? isEn
                    ? 'Preview'
                    : '当前为试看态'
                  : isEn
                    ? 'Live'
                    : '实时天气'
              }
              palette={palette}
              seed={8}
              style={{ marginTop: 22, marginBottom: 10 }}
            />
            <View style={styles.cityChips}>
              <InkChip
                label={isEn ? 'Live weather' : '恢复实时'}
                on={override === null}
                palette={palette}
                onPress={() => setOverride(null)}
              />
              <InkChip
                label={
                  effectiveNow.night
                    ? isEn
                      ? 'Daytime'
                      : '切到白天'
                    : isEn
                      ? 'Nighttime'
                      : '切到夜晚'
                }
                on={Boolean(override?.night)}
                palette={palette}
                onPress={() =>
                  setOverride({
                    kind: override?.kind ?? effectiveNow.kind,
                    night: !effectiveNow.night,
                  })
                }
              />
              {PREVIEW_KINDS.map((k) => (
                <InkChip
                  key={k}
                  label={getSkyLabel(k, lang)}
                  on={override?.kind === k}
                  palette={palette}
                  onPress={() =>
                    setOverride({ kind: k, night: override?.night ?? false })
                  }
                />
              ))}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <InkBtn
              label={isEn ? 'Close window' : '关上窗户'}
              palette={palette}
              primary
              big
              onPress={onClose}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25,25,24,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    paddingTop: 10,
  },
  handleWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
    opacity: 0.45,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 12,
    gap: 10,
  },
  cityTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  subInfo: {
    fontSize: 12,
    marginTop: 3,
  },
  body: {
    paddingHorizontal: 22,
    paddingBottom: 14,
  },
  errText: {
    fontSize: 12.5,
    marginTop: 10,
  },
  emptyDays: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  dayDate: {
    width: 56,
    fontSize: 13.5,
    fontWeight: '500',
  },
  dayCond: {
    flex: 1,
    fontSize: 12.5,
  },
  dayNum: {
    width: 28,
    textAlign: 'right',
    fontSize: 13.5,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  searchInput: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
  },
  searchResultWrap: {
    marginBottom: 10,
    gap: 4,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  resultName: {
    fontSize: 14,
    fontWeight: '600',
  },
  resultOf: {
    fontSize: 12,
  },
  cityChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  footer: {
    padding: 16,
    paddingHorizontal: 22,
  },
});
