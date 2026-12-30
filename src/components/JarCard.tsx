import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { JarSummary } from '../types/savings';
import { SERIF_FONT, type ThemePalette } from '../theme/tokens';
import { formatMoney } from '../domain/format';
import { hashSeed } from '../ink/inkPath';
import { useInkPulse } from '../ink/InkMotion';
import {
  InkBox,
  InkBtn,
  InkGlyphDisc,
  InkProgressBar,
} from '../ink/InkPrimitives';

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
  const { pulseFrame, triggerPulse } = useInkPulse();
  const pigment = jar.color || palette.sage;
  const seed = hashSeed(jar.id + jar.name) + pulseFrame * 13;

  let pacingHint = '';
  if (summary.isCompleted) {
    pacingHint = '已经攒满啦，随时可以兑现心愿';
  } else if (summary.daysRemaining !== null) {
    if (summary.isOverdue) {
      pacingHint = `原定日期已过，慢慢来，还差 ${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })}`;
    } else if (summary.dailyNeeded !== null) {
      pacingHint = `还有 ${summary.daysRemaining} 天 · 每天放 ${formatMoney(summary.dailyNeeded, currencySymbol, { hidden: hideAmounts })} 就够`;
    }
  } else {
    pacingHint = `离目标还差 ${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })}`;
  }

  return (
    <Pressable
      onPressIn={triggerPulse}
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrap,
        { transform: [{ scale: pressed ? 0.985 : 1 }] },
      ]}
    >
      <InkBox
        fill={palette.surface}
        line={palette.text}
        strokeWidth={1.55}
        radius={16}
        seed={seed}
        bow={1.35}
        shiftX={2.4}
        shiftY={2.8}
        contentStyle={styles.inner}
      >
        <View style={styles.topRow}>
          <InkGlyphDisc
            glyph={jar.icon}
            color={pigment}
            palette={palette}
            size={44}
          />
          <View style={styles.titleCol}>
            <View style={styles.nameLine}>
              <Text
                style={[styles.name, { color: palette.text }]}
                numberOfLines={1}
              >
                {jar.name}
              </Text>
              {summary.isCompleted && (
                <InkBox
                  fill={palette.tape}
                  radius={9}
                  seed={seed + 3}
                  shiftX={0}
                  shiftY={0}
                  contentStyle={styles.tagInner}
                >
                  <Text style={[styles.tagText, { color: palette.text }]}>
                    攒够了
                  </Text>
                </InkBox>
              )}
              {jar.status === 'archived' && (
                <InkBox
                  fill={palette.soft}
                  radius={9}
                  seed={seed + 6}
                  shiftX={0}
                  shiftY={0}
                  contentStyle={styles.tagInner}
                >
                  <Text style={[styles.tagText, { color: palette.text2 }]}>
                    已收起
                  </Text>
                </InkBox>
              )}
            </View>
            {jar.note ? (
              <Text
                style={[styles.note, { color: palette.text2 }]}
                numberOfLines={1}
              >
                {jar.note}
              </Text>
            ) : null}
          </View>

          {jar.status === 'active' && (
            <View
              onStartShouldSetResponder={() => true}
              onResponderRelease={(e) => e.stopPropagation()}
            >
              <InkBtn
                label="存一笔"
                palette={palette}
                small
                onPress={onQuickDeposit}
              />
            </View>
          )}
        </View>

        <View style={styles.amountRow}>
          <View style={styles.amountLeft}>
            <Text style={[styles.savedVal, { color: palette.text }]}>
              {formatMoney(summary.savedAmount, currencySymbol, {
                hidden: hideAmounts,
              })}
            </Text>
            <Text style={[styles.targetVal, { color: palette.text2 }]}>
              {' / '}
              {formatMoney(jar.targetAmount, currencySymbol, {
                hidden: hideAmounts,
              })}
            </Text>
          </View>
          <Text
            style={[
              styles.percent,
              { color: summary.isCompleted ? palette.cta : pigment },
            ]}
          >
            {Math.min(999, summary.progressPercent).toFixed(
              summary.progressPercent % 1 === 0 ? 0 : 1
            )}
            %
          </Text>
        </View>

        <InkProgressBar
          progress={summary.progress}
          color={summary.isCompleted ? palette.accent : pigment}
          palette={palette}
          height={10}
          seed={seed}
        />

        <View style={styles.footerRow}>
          <Text
            style={[styles.pacing, { color: palette.text2 }]}
            numberOfLines={1}
          >
            {pacingHint}
          </Text>
          <Text style={[styles.meta, { color: palette.text3 }]}>
            {summary.entryCount} 笔
          </Text>
        </View>
      </InkBox>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  inner: {
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  titleCol: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    fontWeight: '600',
    flexShrink: 1,
  },
  tagInner: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  note: {
    fontSize: 12.5,
    marginTop: 3,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  amountLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  savedVal: {
    fontFamily: SERIF_FONT,
    fontSize: 23,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  targetVal: {
    fontSize: 13,
  },
  percent: {
    fontFamily: SERIF_FONT,
    fontSize: 15,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 9,
  },
  pacing: {
    fontSize: 12.5,
    flex: 1,
  },
  meta: {
    fontSize: 11.5,
  },
});
