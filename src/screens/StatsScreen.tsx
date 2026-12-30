import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSavings } from '../store/SavingsContext';
import { formatMoney } from '../domain/format';
import { GAP, getFontFamily } from '../theme/tokens';
import { STRINGS } from '../i18n/translations';
import { MonthlyChart } from '../components/MonthlyChart';
import {
  InkBox,
  InkProgressBar,
  InkSec,
} from '../ink/InkPrimitives';

export function StatsScreen() {
  const { state, palette, jarSummaries, overallStats } = useSavings();
  const { currencySymbol, hideAmounts, language: lang } = state.settings;
  const t = STRINGS[lang];
  const displayFont = getFontFamily(lang, 'display');

  const activeJarsSorted = [...jarSummaries]
    .filter((s) => s.jar.status === 'active')
    .sort((a, b) => b.savedAmount - a.savedAmount);

  const unlockedCount = overallStats.achievements.filter(
    (a) => a.unlocked
  ).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.kicker, { color: palette.text2 }]}>
        {t.statsKicker}
      </Text>
      <Text
        style={[
          styles.title,
          { color: palette.text, fontFamily: displayFont },
        ]}
      >
        {t.statsTitle}
      </Text>

      <View style={styles.metricGrid}>
        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={1.9}
          radius={15}
          seed={1}
          shiftX={2.2}
          shiftY={2.4}
          style={styles.metricWrap}
          contentStyle={styles.metricInner}
        >
          <Text style={[styles.metricLabel, { color: palette.text2 }]}>
            {t.totalDeposits}
          </Text>
          <Text
            style={[
              styles.metricVal,
              { color: palette.sage, fontFamily: displayFont },
            ]}
          >
            {formatMoney(overallStats.totalDeposits, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
          <Text style={[styles.metricHint, { color: palette.text3 }]}>
            {t.entryCount(overallStats.depositCount)}
          </Text>
        </InkBox>

        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={1.9}
          radius={15}
          seed={2}
          shiftX={2.2}
          shiftY={2.4}
          style={styles.metricWrap}
          contentStyle={styles.metricInner}
        >
          <Text style={[styles.metricLabel, { color: palette.text2 }]}>
            {t.totalWithdrawals}
          </Text>
          <Text
            style={[
              styles.metricVal,
              { color: palette.danger, fontFamily: displayFont },
            ]}
          >
            {formatMoney(overallStats.totalWithdrawals, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
          <Text style={[styles.metricHint, { color: palette.text3 }]}>
            {formatMoney(overallStats.totalSaved, currencySymbol, {
              hidden: hideAmounts,
              compact: true,
            })}
          </Text>
        </InkBox>

        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={1.9}
          radius={15}
          seed={3}
          shiftX={2.2}
          shiftY={2.4}
          style={styles.metricWrap}
          contentStyle={styles.metricInner}
        >
          <Text style={[styles.metricLabel, { color: palette.text2 }]}>
            {t.streak}
          </Text>
          <Text
            style={[
              styles.metricVal,
              { color: palette.cta, fontFamily: displayFont },
            ]}
          >
            {overallStats.currentStreakDays} {lang === 'en' ? 'd' : '天'}
          </Text>
          <Text style={[styles.metricHint, { color: palette.text3 }]}>
            {lang === 'en' ? 'Steady rhythm' : '不急，细水长流'}
          </Text>
        </InkBox>

        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={1.9}
          radius={15}
          seed={4}
          shiftX={2.2}
          shiftY={2.4}
          style={styles.metricWrap}
          contentStyle={styles.metricInner}
        >
          <Text style={[styles.metricLabel, { color: palette.text2 }]}>
            {t.goalsReached}
          </Text>
          <Text
            style={[
              styles.metricVal,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {overallStats.completedJarCount} / {state.jars.length}
          </Text>
          <Text style={[styles.metricHint, { color: palette.text3 }]}>
            {Math.round(overallStats.overallProgress * 100)}%
          </Text>
        </InkBox>
      </View>

      <InkSec
        title={t.halfYearTrend}
        right={t.trendRight}
        palette={palette}
        seed={6}
      />
      <InkBox
        fill={palette.surface}
        line={palette.text}
        strokeWidth={2.0}
        radius={16}
        seed={7}
        shiftX={2.4}
        shiftY={2.6}
        contentStyle={styles.cardInner}
      >
        <MonthlyChart
          data={overallStats.monthlyTrend}
          palette={palette}
          currencySymbol={currencySymbol}
          hideAmounts={hideAmounts}
        />
      </InkBox>

      <InkSec
        title={t.jarDist}
        right={t.jarDistRight}
        palette={palette}
        seed={8}
      />
      <InkBox
        fill={palette.surface}
        line={palette.text}
        strokeWidth={1.5}
        radius={16}
        seed={9}
        shiftX={2.2}
        shiftY={2.4}
        contentStyle={styles.cardInner}
      >
        {activeJarsSorted.length === 0 ? (
          <Text style={[styles.emptyNote, { color: palette.text2 }]}>
            桌上还没有在攒的罐子
          </Text>
        ) : (
          activeJarsSorted.map((item, idx) => {
            const share =
              overallStats.totalSaved > 0
                ? Math.max(
                    0,
                    Math.round((item.savedAmount / overallStats.totalSaved) * 100)
                  )
                : 0;
            return (
              <View
                key={item.jar.id}
                style={idx > 0 ? { marginTop: 14 } : undefined}
              >
                <View style={styles.distTop}>
                  <Text style={[styles.distName, { color: palette.text }]}>
                    {item.jar.name}
                  </Text>
                  <Text style={[styles.distVal, { color: palette.text2 }]}>
                    {formatMoney(item.savedAmount, currencySymbol, {
                      hidden: hideAmounts,
                    })}{' '}
                    · 占 {share}%
                  </Text>
                </View>
                <InkProgressBar
                  progress={item.progress}
                  color={item.jar.color}
                  palette={palette}
                  height={9}
                  seed={idx + 12}
                />
              </View>
            );
          })
        )}
      </InkBox>

      <InkSec
        title="攒钱印章"
        right={`已盖 ${unlockedCount} / ${overallStats.achievements.length}`}
        palette={palette}
        seed={10}
      />
      <View style={styles.badgeGrid}>
        {overallStats.achievements.map((item, idx) => (
          <InkBox
            key={item.id}
            fill={item.unlocked ? palette.wash : palette.surface}
            line={item.unlocked ? palette.text : palette.pen}
            strokeWidth={item.unlocked ? 1.55 : 1.1}
            radius={14}
            seed={idx + 20}
            shiftX={item.unlocked ? 1.8 : 0}
            shiftY={item.unlocked ? 2 : 0}
            style={[styles.badgeWrap, !item.unlocked && { opacity: 0.6 }]}
            contentStyle={styles.badgeInner}
          >
            <View style={styles.badgeTop}>
              <Text style={[styles.badgeTitle, { color: palette.text }]}>
                {item.title}
              </Text>
              <Text
                style={[
                  styles.stampMark,
                  { color: item.unlocked ? palette.cta : palette.text3 },
                ]}
              >
                {item.unlocked ? '已成' : '未及'}
              </Text>
            </View>
            <Text style={[styles.badgeDesc, { color: palette.text2 }]}>
              {item.description}
            </Text>
          </InkBox>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: GAP.page,
    paddingTop: 18,
    paddingBottom: 32,
  },
  kicker: {
    fontSize: 12,
    marginBottom: 4,
  },
  title: {
    fontSize: 34,
    fontWeight: '500',
    lineHeight: 40,
    marginBottom: 18,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricWrap: {
    width: '48%',
  },
  metricInner: {
    padding: 14,
  },
  metricLabel: {
    fontSize: 12,
    marginBottom: 6,
  },
  metricVal: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 3,
  },
  metricHint: {
    fontSize: 11.5,
  },
  cardInner: {
    padding: 16,
  },
  emptyNote: {
    fontSize: 13.5,
    paddingVertical: 10,
  },
  distTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  distName: {
    fontSize: 15,
    fontWeight: '600',
  },
  distVal: {
    fontSize: 12,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeWrap: {
    width: '48.2%',
  },
  badgeInner: {
    padding: 13,
  },
  badgeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  badgeTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  stampMark: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
});
