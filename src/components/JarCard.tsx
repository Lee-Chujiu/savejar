import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AppLanguage, JarSummary } from '../types/savings';
import { getFontFamily, type ThemePalette } from '../theme/tokens';
import { formatMoney } from '../domain/format';
import { STRINGS } from '../i18n/translations';
import { hashSeed } from '../ink/inkPath';
import {
  InkBox,
  InkBtn,
  InkGlyphDisc,
  InkProgressBar,
} from '../ink/InkPrimitives';

interface JarCardProps {
  summary: JarSummary;
  palette: ThemePalette;
  lang: AppLanguage;
  currencySymbol: string;
  hideAmounts: boolean;
  onPress: () => void;
  onQuickDeposit: () => void;
}

export function JarCard({
  summary,
  palette,
  lang,
  currencySymbol,
  hideAmounts,
  onPress,
  onQuickDeposit,
}: JarCardProps) {
  const { jar } = summary;
  const pigment = jar.color || palette.sage;
  const seed = hashSeed(jar.id + jar.name);
  const t = STRINGS[lang];
  const displayFont = getFontFamily(lang, 'display');

  let pacingHint = '';
  if (summary.isCompleted) {
    pacingHint = t.pacingDone;
  } else if (summary.daysRemaining !== null) {
    if (summary.isOverdue) {
      pacingHint = t.pacingOverdue(
        formatMoney(summary.remainingAmount, currencySymbol, {
          hidden: hideAmounts,
        })
      );
    } else if (summary.dailyNeeded !== null) {
      pacingHint = t.pacingDaily(
        summary.daysRemaining,
        formatMoney(summary.dailyNeeded, currencySymbol, {
          hidden: hideAmounts,
        })
      );
    }
  } else {
    pacingHint = t.pacingRemaining(
      formatMoney(summary.remainingAmount, currencySymbol, {
        hidden: hideAmounts,
      })
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrap,
        { transform: [{ scale: pressed ? 0.985 : 1 }] },
      ]}
    >
      <InkBox
        fill={palette.surface}
        line={palette.text}
        strokeWidth={2.05}
        radius={16}
        seed={seed}
        bow={1.85}
        shiftX={2.6}
        shiftY={3.0}
        contentStyle={styles.inner}
      >
        <View style={styles.topRow}>
          <InkGlyphDisc
            glyph={jar.icon}
            color={pigment}
            palette={palette}
            lang={lang}
            size={44}
          />
          <View style={styles.titleCol}>
            <View style={styles.nameLine}>
              <Text
                style={[
                  styles.name,
                  { color: palette.text, fontFamily: displayFont },
                ]}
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
                    {t.completedBadge}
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
                    {t.archivedBadge}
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
                label={t.depositBtn}
                palette={palette}
                small
                onPress={onQuickDeposit}
              />
            </View>
          )}
        </View>

        <View style={styles.amountRow}>
          <View style={styles.amountLeft}>
            <Text
              style={[
                styles.savedVal,
                { color: palette.text, fontFamily: displayFont },
              ]}
            >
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
              {
                color: summary.isCompleted ? palette.cta : pigment,
                fontFamily: displayFont,
              },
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
            {t.entryCount(summary.entryCount)}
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
    fontSize: 23,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  targetVal: {
    fontSize: 13,
  },
  percent: {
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
