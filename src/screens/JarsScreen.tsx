import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSavings } from '../store/SavingsContext';
import { formatMoney } from '../domain/format';
import { JarCard } from '../components/JarCard';

type FilterTab = 'active' | 'completed' | 'archived' | 'all';

interface JarsScreenProps {
  onOpenJar: (jarId: string) => void;
  onCreateJar: () => void;
  onQuickDeposit: (jarId?: string) => void;
}

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'active', label: '进行中' },
  { key: 'completed', label: '已达成' },
  { key: 'archived', label: '已归档' },
  { key: 'all', label: '全部' },
];

export function JarsScreen({
  onOpenJar,
  onCreateJar,
  onQuickDeposit,
}: JarsScreenProps) {
  const { state, palette, jarSummaries, overallStats, updateSettings } =
    useSavings();
  const [filter, setFilter] = useState<FilterTab>('active');

  const { currencySymbol, hideAmounts } = state.settings;

  const filteredSummaries = useMemo(() => {
    const list = jarSummaries.filter((s) => {
      if (filter === 'active') return s.jar.status === 'active' && !s.isCompleted;
      if (filter === 'completed') return s.isCompleted && s.jar.status === 'active';
      if (filter === 'archived') return s.jar.status === 'archived';
      return true;
    });
    return [...list].sort((a, b) => {
      if (a.jar.status !== b.jar.status) {
        return a.jar.status === 'active' ? -1 : 1;
      }
      return b.progress - a.progress;
    });
  }, [jarSummaries, filter]);

  const counts = useMemo(
    () => ({
      active: jarSummaries.filter(
        (s) => s.jar.status === 'active' && !s.isCompleted
      ).length,
      completed: jarSummaries.filter(
        (s) => s.jar.status === 'active' && s.isCompleted
      ).length,
      archived: jarSummaries.filter((s) => s.jar.status === 'archived').length,
      all: jarSummaries.length,
    }),
    [jarSummaries]
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.brandTitle, { color: palette.text }]}>
            攒罐 SaveJar
          </Text>
          <Text style={[styles.brandSubtitle, { color: palette.textMuted }]}>
            给每一个心愿，留一只专属存钱罐
          </Text>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => updateSettings({ hideAmounts: !hideAmounts })}
            style={[
              styles.iconBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
            accessibilityLabel={hideAmounts ? '显示金额' : '隐藏金额'}
          >
            <Ionicons
              name={hideAmounts ? 'eye-off-outline' : 'eye-outline'}
              size={19}
              color={palette.textSecondary}
            />
          </Pressable>
          <Pressable
            onPress={onCreateJar}
            style={[styles.newBtn, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.newBtnText}>新建</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.heroCard, { backgroundColor: palette.heroBg }]}>
        <View style={styles.heroHeader}>
          <Text style={[styles.heroLabel, { color: palette.heroMuted }]}>
            活跃存钱罐总计已攒
          </Text>
          <View style={styles.monthPill}>
            <Text style={styles.monthPillText}>
              本月净攒{' '}
              {formatMoney(overallStats.thisMonthNet, currencySymbol, {
                hidden: hideAmounts,
                signed: true,
              })}
            </Text>
          </View>
        </View>

        <Text style={[styles.heroAmount, { color: palette.heroText }]}>
          {formatMoney(overallStats.totalSaved, currencySymbol, {
            hidden: hideAmounts,
          })}
        </Text>

        <View style={styles.heroProgressRow}>
          <Text style={[styles.heroTargetText, { color: palette.heroMuted }]}>
            总目标{' '}
            {formatMoney(overallStats.totalTarget, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
          <Text style={[styles.heroPercentText, { color: palette.heroText }]}>
            {Math.round(overallStats.overallProgress * 100)}%
          </Text>
        </View>

        <View
          style={[styles.heroTrack, { backgroundColor: palette.heroTrack }]}
        >
          <View
            style={[
              styles.heroFill,
              {
                width: `${Math.round(overallStats.overallProgress * 100)}%`,
              },
            ]}
          />
        </View>

        <View style={styles.heroFooter}>
          <View style={styles.heroMiniStat}>
            <Text style={[styles.heroMiniVal, { color: palette.heroText }]}>
              {overallStats.activeJarCount} 个
            </Text>
            <Text style={[styles.heroMiniLabel, { color: palette.heroMuted }]}>
              活跃存钱罐
            </Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroMiniStat}>
            <Text style={[styles.heroMiniVal, { color: palette.heroText }]}>
              {overallStats.completedJarCount} 个
            </Text>
            <Text style={[styles.heroMiniLabel, { color: palette.heroMuted }]}>
              已达成目标
            </Text>
          </View>
          <View style={styles.heroDivider} />
          <Pressable
            onPress={() => onQuickDeposit()}
            disabled={jarSummaries.length === 0}
            style={[
              styles.heroCta,
              jarSummaries.length === 0 && { opacity: 0.5 },
            ]}
          >
            <Ionicons name="wallet-outline" size={16} color="#14532D" />
            <Text style={styles.heroCtaText}>快速存入</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? palette.text : palette.surface,
                  borderColor: active ? palette.text : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: active ? palette.background : palette.textSecondary,
                  },
                ]}
              >
                {tab.label} ({counts[tab.key]})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {filteredSummaries.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={styles.emptyIcon}>🏺</Text>
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            {filter === 'active'
              ? '还没有进行中的存钱罐'
              : filter === 'completed'
                ? '还没有已达成的目标'
                : filter === 'archived'
                  ? '暂无已归档的存钱罐'
                  : '创建你的第一个存钱罐吧'}
          </Text>
          <Text style={[styles.emptySub, { color: palette.textMuted }]}>
            设定一个清晰的目标金额与日期，剩下的交给每天的一点点积累。
          </Text>
          {(filter === 'active' || filter === 'all') && (
            <Pressable
              onPress={onCreateJar}
              style={[styles.emptyBtn, { backgroundColor: palette.primary }]}
            >
              <Text style={styles.emptyBtnText}>+ 新建目标存钱罐</Text>
            </Pressable>
          )}
        </View>
      ) : (
        filteredSummaries.map((summary) => (
          <JarCard
            key={summary.jar.id}
            summary={summary}
            palette={palette}
            currencySymbol={currencySymbol}
            hideAmounts={hideAmounts}
            onPress={() => onOpenJar(summary.jar.id)}
            onQuickDeposit={() => onQuickDeposit(summary.jar.id)}
          />
        ))
      )}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    height: 38,
    borderRadius: 12,
  },
  newBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  monthPill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  monthPillText: {
    color: '#ECFDF5',
    fontSize: 11,
    fontWeight: '600',
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginBottom: 14,
  },
  heroProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  heroTargetText: {
    fontSize: 12,
    fontWeight: '500',
  },
  heroPercentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  heroTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 16,
  },
  heroFill: {
    height: '100%',
    backgroundColor: '#86EFAC',
    borderRadius: 999,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroMiniStat: {
    alignItems: 'flex-start',
  },
  heroMiniVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  heroMiniLabel: {
    fontSize: 11,
    marginTop: 1,
  },
  heroDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  heroCtaText: {
    color: '#14532D',
    fontSize: 13,
    fontWeight: '700',
  },
  filterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 6,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  emptyBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
