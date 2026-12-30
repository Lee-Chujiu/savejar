import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSavings } from '../store/SavingsContext';
import { formatMoney } from '../domain/format';
import { MonthlyChart } from '../components/MonthlyChart';

export function StatsScreen() {
  const { state, palette, jarSummaries, overallStats } = useSavings();
  const { currencySymbol, hideAmounts } = state.settings;

  const activeJarsSorted = [...jarSummaries]
    .filter((s) => s.jar.status === 'active')
    .sort((a, b) => b.savedAmount - a.savedAmount);

  const unlockedCount = overallStats.achievements.filter(
    (a) => a.unlocked
  ).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: palette.text }]}>攒钱统计</Text>
      <Text style={[styles.subtitle, { color: palette.textMuted }]}>
        看见每一笔微小的积累，正在慢慢长大
      </Text>

      <View style={styles.metricGrid}>
        <View
          style={[
            styles.metricCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>
            累计存入
          </Text>
          <Text style={[styles.metricVal, { color: palette.primary }]}>
            {formatMoney(overallStats.totalDeposits, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
          <Text style={[styles.metricHint, { color: palette.textSecondary }]}>
            共 {overallStats.depositCount} 笔存入
          </Text>
        </View>

        <View
          style={[
            styles.metricCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>
            累计取出
          </Text>
          <Text style={[styles.metricVal, { color: palette.danger }]}>
            {formatMoney(overallStats.totalWithdrawals, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
          <Text style={[styles.metricHint, { color: palette.textSecondary }]}>
            活跃罐净额{' '}
            {formatMoney(overallStats.totalSaved, currencySymbol, {
              hidden: hideAmounts,
              compact: true,
            })}
          </Text>
        </View>

        <View
          style={[
            styles.metricCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>
            连续攒钱
          </Text>
          <Text style={[styles.metricVal, { color: palette.accent }]}>
            {overallStats.currentStreakDays} 天
          </Text>
          <Text style={[styles.metricHint, { color: palette.textSecondary }]}>
            坚持每日小额存入
          </Text>
        </View>

        <View
          style={[
            styles.metricCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>
            目标达成
          </Text>
          <Text style={[styles.metricVal, { color: palette.text }]}>
            {overallStats.completedJarCount} / {state.jars.length}
          </Text>
          <Text style={[styles.metricHint, { color: palette.textSecondary }]}>
            总进度 {Math.round(overallStats.overallProgress * 100)}%
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            近 6 个月净攒趋势
          </Text>
          <Text style={[styles.sectionMeta, { color: palette.textMuted }]}>
            存入 − 取出
          </Text>
        </View>
        <MonthlyChart
          data={overallStats.monthlyTrend}
          palette={palette}
          currencySymbol={currencySymbol}
          hideAmounts={hideAmounts}
        />
      </View>

      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            活跃存钱罐分布
          </Text>
          <Text style={[styles.sectionMeta, { color: palette.textMuted }]}>
            按已攒金额排序
          </Text>
        </View>
        {activeJarsSorted.length === 0 ? (
          <Text style={[styles.emptyNote, { color: palette.textMuted }]}>
            暂无活跃存钱罐数据
          </Text>
        ) : (
          activeJarsSorted.map((item) => {
            const share =
              overallStats.totalSaved > 0
                ? Math.max(
                    0,
                    Math.round((item.savedAmount / overallStats.totalSaved) * 100)
                  )
                : 0;
            return (
              <View key={item.jar.id} style={styles.distRow}>
                <View style={styles.distTop}>
                  <Text style={[styles.distName, { color: palette.text }]}>
                    {item.jar.icon} {item.jar.name}
                  </Text>
                  <Text
                    style={[styles.distVal, { color: palette.textSecondary }]}
                  >
                    {formatMoney(item.savedAmount, currencySymbol, {
                      hidden: hideAmounts,
                    })}{' '}
                    ({share}%)
                  </Text>
                </View>
                <View
                  style={[
                    styles.distTrack,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <View
                    style={[
                      styles.distFill,
                      {
                        width: `${Math.min(100, Math.round(item.progress * 100))}%`,
                        backgroundColor: item.jar.color,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>

      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            攒钱里程碑
          </Text>
          <Text style={[styles.sectionMeta, { color: palette.primary }]}>
            已解锁 {unlockedCount} / {overallStats.achievements.length}
          </Text>
        </View>

        <View style={styles.badgeGrid}>
          {overallStats.achievements.map((item) => (
            <View
              key={item.id}
              style={[
                styles.badgeItem,
                {
                  backgroundColor: item.unlocked
                    ? palette.primarySoft
                    : palette.surfaceMuted,
                  opacity: item.unlocked ? 1 : 0.65,
                },
              ]}
            >
              <Text style={styles.badgeIcon}>{item.icon}</Text>
              <Text style={[styles.badgeTitle, { color: palette.text }]}>
                {item.title}
              </Text>
              <Text
                style={[styles.badgeDesc, { color: palette.textSecondary }]}
              >
                {item.description}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    marginBottom: 16,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    width: '48.2%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  metricHint: {
    fontSize: 11,
  },
  sectionCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyNote: {
    fontSize: 13,
    paddingVertical: 10,
  },
  distRow: {
    marginBottom: 12,
  },
  distTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  distName: {
    fontSize: 13,
    fontWeight: '700',
  },
  distVal: {
    fontSize: 12,
    fontWeight: '600',
  },
  distTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  distFill: {
    height: '100%',
    borderRadius: 999,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeItem: {
    width: '48%',
    borderRadius: 14,
    padding: 12,
  },
  badgeIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  badgeTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  badgeDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
});
