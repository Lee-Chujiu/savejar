import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MonthlyBucket } from '../types/savings';
import type { ThemePalette } from '../theme/tokens';
import { formatMoney } from '../domain/format';

interface MonthlyChartProps {
  data: MonthlyBucket[];
  palette: ThemePalette;
  currencySymbol: string;
  hideAmounts: boolean;
}

export function MonthlyChart({
  data,
  palette,
  currencySymbol,
  hideAmounts,
}: MonthlyChartProps) {
  const maxAbs = Math.max(
    1,
    ...data.map((item) => Math.max(Math.abs(item.net), item.deposits))
  );

  return (
    <View style={styles.container}>
      {data.map((bucket) => {
        const isNegative = bucket.net < 0;
        const heightRatio = Math.min(1, Math.abs(bucket.net) / maxAbs);
        const barHeight = bucket.net === 0 ? 4 : Math.max(10, Math.round(heightRatio * 108));

        return (
          <View key={bucket.monthKey} style={styles.column}>
            <Text
              style={[styles.valueLabel, { color: palette.textMuted }]}
              numberOfLines={1}
            >
              {bucket.net === 0
                ? '0'
                : formatMoney(bucket.net, currencySymbol, {
                    hidden: hideAmounts,
                    compact: true,
                  })}
            </Text>
            <View style={styles.barArea}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor:
                      bucket.net === 0
                        ? palette.surfaceMuted
                        : isNegative
                          ? palette.danger
                          : palette.primary,
                  },
                ]}
              />
            </View>
            <Text style={[styles.monthLabel, { color: palette.textSecondary }]}>
              {bucket.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 8,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  valueLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 6,
  },
  barArea: {
    height: 112,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '66%',
    maxWidth: 34,
    borderRadius: 8,
  },
  monthLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
});
