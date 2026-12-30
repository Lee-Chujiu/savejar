import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { JarSummary } from '../types/savings';
import type { ThemePalette } from '../theme/tokens';
import { formatMoney } from '../domain/format';

interface JarCardProps {
  summary: JarSummary;
  palette: ThemePalette;
  currencySymbol: string;
  hideAmounts: boolean;
  onPress: () => void;
  onQuickDeposit: () => void;
}

export function JarCard({
  summary,
  palette,
  currencySymbol,
  hideAmounts,
  onPress,
  onQuickDeposit,
}: JarCardProps) {
  const { jar } = summary;
  const accentColor = jar.color || palette.primary;

  let pacingHint = '';
  if (summary.isCompleted) {
    pacingHint = '目标已达成，干得漂亮 🎉';
  } else if (summary.daysRemaining !== null) {
    if (summary.isOverdue) {
      pacingHint = `已过预计日期 · 还差 ${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })}`;
    } else if (summary.dailyNeeded !== null) {
      pacingHint = `剩余 ${summary.daysRemaining} 天 · 建议每天攒 ${formatMoney(summary.dailyNeeded, currencySymbol, { hidden: hideAmounts })}`;
    }
  } else {
    pacingHint = `距离目标还差 ${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })}`;
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          opacity: pressed ? 0.94 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleArea}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: `${accentColor}1A` },
            ]}
          >
            <Text style={styles.iconText}>{jar.icon}</Text>
          </View>
          <View style={styles.nameCol}>
            <View style={styles.nameRow}>
              <Text
                style={[styles.name, { color: palette.text }]}
                numberOfLines={1}
              >
                {jar.name}
              </Text>
              {summary.isCompleted && (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: palette.accentSoft },
                  ]}
                >
                  <Text
                    style={[styles.badgeText, { color: palette.accent }]}
                  >
                    已达成
                  </Text>
                </View>
              )}
              {jar.status === 'archived' && (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text
                    style={[styles.badgeText, { color: palette.textMuted }]}
                  >
                    已归档
                  </Text>
                </View>
              )}
            </View>
            {jar.note ? (
              <Text
                style={[styles.note, { color: palette.textMuted }]}
                numberOfLines={1}
              >
                {jar.note}
              </Text>
            ) : null}
          </View>
        </View>

        {jar.status === 'active' && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onQuickDeposit();
            }}
            style={[
              styles.quickBtn,
              { backgroundColor: `${accentColor}18` },
            ]}
            hitSlop={6}
          >
            <Ionicons name="add" size={16} color={accentColor} />
            <Text style={[styles.quickBtnText, { color: accentColor }]}>
              存一笔
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.amountRow}>
        <View style={styles.amountMain}>
          <Text style={[styles.savedAmount, { color: palette.text }]}>
            {formatMoney(summary.savedAmount, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
          <Text style={[styles.targetAmount, { color: palette.textMuted }]}>
            {' / '}
            {formatMoney(jar.targetAmount, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>
        <Text style={[styles.percentText, { color: accentColor }]}>
          {Math.min(999, summary.progressPercent).toFixed(
            summary.progressPercent % 1 === 0 ? 0 : 1
          )}
          %
        </Text>
      </View>

      <View
        style={[
          styles.progressTrack,
          { backgroundColor: palette.surfaceMuted },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.round(summary.progress * 100)}%`,
              backgroundColor: summary.isCompleted ? palette.accent : accentColor,
            },
          ]}
        />
      </View>

      <View style={styles.footerRow}>
        <Text
          style={[styles.pacingText, { color: palette.textSecondary }]}
          numberOfLines={1}
        >
          {pacingHint}
        </Text>
        <Text style={[styles.countText, { color: palette.textMuted }]}>
          {summary.entryCount} 笔记录
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  titleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 22,
  },
  nameCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  note: {
    fontSize: 12,
    marginTop: 2,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  amountMain: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  savedAmount: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  targetAmount: {
    fontSize: 13,
    fontWeight: '500',
  },
  percentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pacingText: {
    fontSize: 12,
    flex: 1,
  },
  countText: {
    fontSize: 11,
  },
});
