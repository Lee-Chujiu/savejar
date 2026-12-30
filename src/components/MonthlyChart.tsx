import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AppLanguage, MonthlyBucket } from '../types/savings';
import { getFontFamily, type ThemePalette } from '../theme/tokens';
import { formatMoney } from '../domain/format';
import { InkBox, InkHair } from '../ink/InkPrimitives';

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface MonthlyChartProps {
  data: MonthlyBucket[];
  palette: ThemePalette;
  lang?: AppLanguage;
  currencySymbol: string;
  hideAmounts: boolean;
}

export function MonthlyChart({
  data,
  palette,
  lang = 'zh',
  currencySymbol,
  hideAmounts,
}: MonthlyChartProps) {
  const maxAbs = Math.max(
    1,
    ...data.map((item) => Math.max(Math.abs(item.net), item.deposits))
  );

  return (
    <View>
      <View style={styles.container}>
        {data.map((bucket, idx) => {
          const isNegative = bucket.net < 0;
          const heightRatio = Math.min(1, Math.abs(bucket.net) / maxAbs);
          const barHeight =
            bucket.net === 0 ? 6 : Math.max(14, Math.round(heightRatio * 102));

          return (
            <View key={bucket.monthKey} style={styles.column}>
              <Text
                style={[styles.valueLabel, { color: palette.text2 }]}
                numberOfLines={1}
              >
                {bucket.net === 0
                  ? '—'
                  : formatMoney(bucket.net, currencySymbol, {
                      hidden: hideAmounts,
                      compact: true,
                    })}
              </Text>
              <View style={styles.barArea}>
                <InkBox
                  fill={
                    bucket.net === 0
                      ? palette.surface2
                      : isNegative
                        ? palette.danger
                        : idx === data.length - 1
                          ? palette.cta
                          : palette.sage
                  }
                  line={bucket.net === 0 ? undefined : palette.text}
                  strokeWidth={1.3}
                  radius={6}
                  seed={idx * 7 + 3}
                  shiftX={1.5}
                  shiftY={1.5}
                  bow={0.9}
                  style={{ width: 26, height: barHeight }}
                />
              </View>
            </View>
          );
        })}
      </View>

      <InkHair color={palette.pen} seed={11} style={{ marginVertical: 4 }} />

      <View style={styles.labelRow}>
        {data.map((bucket) => {
          const monIdx = Number(bucket.monthKey.slice(5, 7)) - 1;
          const label =
            lang === 'en' && monIdx >= 0 && monIdx < 12
              ? EN_MONTHS[monIdx]
              : bucket.label;
          return (
            <Text
              key={bucket.monthKey}
              style={[styles.monthLabel, { color: palette.text2 }]}
            >
              {label}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    paddingTop: 8,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  valueLabel: {
    fontFamily: getFontFamily('en', 'display'),
    fontSize: 11,
    marginBottom: 8,
  },
  barArea: {
    height: 108,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
  },
});
