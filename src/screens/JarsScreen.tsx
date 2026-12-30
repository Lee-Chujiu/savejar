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
import { GAP, SERIF_FONT } from '../theme/tokens';
import { pickHomeSay } from '../say/lines';
import { JarCard } from '../components/JarCard';
import { EmptyJarArt, HeroJarArt } from '../ink/InkIllustrations';
import {
  InkBox,
  InkBtn,
  InkChip,
  InkProgressBar,
  InkSayBubble,
  InkSec,
} from '../ink/InkPrimitives';

type FilterTab = 'active' | 'completed' | 'archived' | 'all';

interface JarsScreenProps {
  onOpenJar: (jarId: string) => void;
  onCreateJar: () => void;
  onQuickDeposit: (jarId?: string) => void;
}

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'active', label: '正在攒' },
  { key: 'completed', label: '攒够了' },
  { key: 'archived', label: '已收起' },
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

  const sayLine = useMemo(
    () =>
      pickHomeSay({
        totalSaved: overallStats.totalSaved,
        completedCount: overallStats.completedJarCount,
        activeCount: overallStats.activeJarCount,
      }),
    [
      overallStats.totalSaved,
      overallStats.completedJarCount,
      overallStats.activeJarCount,
    ]
  );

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
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* 仿 family-menu TopBar：左侧大衬线标题 + 右侧手绘罐子插画 */}
        <View style={styles.topHeader}>
          <View style={styles.topLeft}>
            <View style={styles.kickerRow}>
              <Text style={[styles.kicker, { color: palette.text2 }]}>
                SAVEJAR · 纸面攒钱簿
              </Text>
              <Pressable
                onPress={() => updateSettings({ hideAmounts: !hideAmounts })}
                hitSlop={8}
                accessibilityLabel={hideAmounts ? '显示金额' : '隐藏金额'}
              >
                <Ionicons
                  name={hideAmounts ? 'eye-off-outline' : 'eye-outline'}
                  size={17}
                  color={palette.text2}
                />
              </Pressable>
            </View>
            <Text style={[styles.pageTitle, { color: palette.text }]}>
              攒罐
            </Text>
          </View>
          <HeroJarArt palette={palette} size={102} />
        </View>

        {/* 手绘对话气泡：罐子轻轻对你说一句话 */}
        <View style={styles.sayWrap}>
          <InkSayBubble text={sayLine} palette={palette} seed={5} />
        </View>

        {/* 纸面总账卡片（替代冷冰冰的深色金融卡片） */}
        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={1.7}
          radius={18}
          seed={2}
          bow={1.4}
          shiftX={2.6}
          shiftY={3}
          style={styles.ledgerWrap}
          contentStyle={styles.ledgerInner}
        >
          <View style={styles.ledgerTop}>
            <Text style={[styles.ledgerLabel, { color: palette.text2 }]}>
              手头一共攒下
            </Text>
            <InkBox
              fill={palette.wash}
              radius={10}
              seed={7}
              shiftX={0}
              shiftY={0}
              contentStyle={styles.monthBadge}
            >
              <Text style={[styles.monthText, { color: palette.text }]}>
                本月{' '}
                {formatMoney(overallStats.thisMonthNet, currencySymbol, {
                  hidden: hideAmounts,
                  signed: true,
                })}
              </Text>
            </InkBox>
          </View>

          <Text style={[styles.totalAmount, { color: palette.text }]}>
            {formatMoney(overallStats.totalSaved, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>

          <InkProgressBar
            progress={overallStats.overallProgress}
            color={palette.cta}
            palette={palette}
            height={11}
            seed={9}
          />

          <View style={styles.ledgerBottom}>
            <Text style={[styles.ledgerSub, { color: palette.text2 }]}>
              总目标{' '}
              {formatMoney(overallStats.totalTarget, currencySymbol, {
                hidden: hideAmounts,
              })}{' '}
              · {Math.round(overallStats.overallProgress * 100)}%
            </Text>
            <InkBtn
              label="快速存一笔"
              palette={palette}
              accent
              small
              disabled={jarSummaries.length === 0}
              onPress={() => onQuickDeposit()}
            />
          </View>
        </InkBox>

        <InkSec
          title="手头的罐子"
          right={`${overallStats.activeJarCount} 只在攒 · ${overallStats.completedJarCount} 只攒够`}
          palette={palette}
          seed={4}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_TABS.map((tab) => (
            <InkChip
              key={tab.key}
              label={`${tab.label} ${counts[tab.key]}`}
              on={filter === tab.key}
              palette={palette}
              onPress={() => setFilter(tab.key)}
            />
          ))}
        </ScrollView>

        {filteredSummaries.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyJarArt palette={palette} size={132} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              {filter === 'active'
                ? '桌面上还没有正在攒的罐子'
                : filter === 'completed'
                  ? '还没攒满第一只罐子，慢慢来'
                  : filter === 'archived'
                    ? '没有收起来的旧罐子'
                    : '摆上你的第一只存钱罐吧'}
            </Text>
            <Text style={[styles.emptySub, { color: palette.text2 }]}>
              写一个心愿、定一个舒服的数目，剩下的交给时间。
            </Text>
            {(filter === 'active' || filter === 'all') && (
              <InkBtn
                label="摆一只新的存钱罐"
                palette={palette}
                primary
                onPress={onCreateJar}
              />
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

      {/* 仿 family-menu 右下角手绘赤陶圆钮 FAB */}
      <Pressable
        onPress={onCreateJar}
        accessibilityLabel="新建存钱罐"
        style={({ pressed }) => [
          styles.fabWrap,
          { transform: [{ scale: pressed ? 0.94 : 1 }] },
        ]}
      >
        <InkBox
          kind="disc"
          fill={palette.cta}
          line={palette.text}
          strokeWidth={2.2}
          bow={2.2}
          shiftX={2.8}
          shiftY={3.2}
          seed={4}
          style={styles.fabDisc}
          contentStyle={styles.fabDisc}
        >
          <Ionicons name="add" size={28} color={palette.onCta} />
        </InkBox>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: GAP.page,
    paddingTop: 14,
    paddingBottom: 96,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  topLeft: {
    flex: 1,
    paddingBottom: 6,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  kicker: {
    fontSize: 11.5,
    letterSpacing: 1.4,
    fontWeight: '500',
  },
  pageTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 38,
    fontWeight: '500',
    lineHeight: 44,
  },
  sayWrap: {
    alignItems: 'flex-end',
    marginTop: 2,
    marginBottom: 18,
  },
  ledgerWrap: {
    marginBottom: 4,
  },
  ledgerInner: {
    padding: 18,
  },
  ledgerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  ledgerLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  monthBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  monthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  totalAmount: {
    fontFamily: SERIF_FONT,
    fontSize: 34,
    fontWeight: '600',
    letterSpacing: -0.6,
    marginBottom: 12,
  },
  ledgerBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  ledgerSub: {
    fontSize: 12.5,
    flex: 1,
  },
  filterRow: {
    gap: 10,
    paddingVertical: 4,
    paddingBottom: 16,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 20,
  },
  fabWrap: {
    position: 'absolute',
    right: 20,
    bottom: 18,
  },
  fabDisc: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
