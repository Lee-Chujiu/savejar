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
import { useSky } from '../store/SkyContext';
import { formatMoney } from '../domain/format';
import { GAP, getFontFamily } from '../theme/tokens';
import { STRINGS } from '../i18n/translations';
import { pickHomeSay } from '../say/lines';
import { JarCard } from '../components/JarCard';
import { EmptyJarArt } from '../ink/InkIllustrations';
import { SkyWindowScene } from '../sky/SkyWindowScene';
import { SkySheetModal } from '../sky/SkySheetModal';
import { ConfirmModal } from '../components/ConfirmModal';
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

export function JarsScreen({
  onOpenJar,
  onCreateJar,
  onQuickDeposit,
}: JarsScreenProps) {
  const {
    state,
    palette,
    jarSummaries,
    overallStats,
    updateSettings,
    clearAllData,
  } = useSavings();
  const { city, forecast, effectiveNow, override, loading } = useSky();

  const [filter, setFilter] = useState<FilterTab>('active');
  const [skySheetOpen, setSkySheetOpen] = useState(false);
  const [confirmClearSample, setConfirmClearSample] = useState(false);

  const isPureSample =
    state.jars.length > 0 &&
    state.jars.every((j) =>
      ['jar_emergency', 'jar_travel', 'jar_device', 'jar_camera'].includes(j.id)
    ) &&
    state.entries.every(
      (e) => e.id.startsWith('entry_demo_') || e.id.startsWith('entry_cel_')
    );

  const { currencySymbol, hideAmounts, language: lang } = state.settings;
  const t = STRINGS[lang];
  const displayFont = getFontFamily(lang, 'display');

  const filterTabs: { key: FilterTab; label: string }[] = [
    { key: 'active', label: t.filters.active },
    { key: 'completed', label: t.filters.completed },
    { key: 'archived', label: t.filters.archived },
    { key: 'all', label: t.filters.all },
  ];

  const sayLine = useMemo(
    () =>
      pickHomeSay({
        totalSaved: overallStats.totalSaved,
        completedCount: overallStats.completedJarCount,
        activeCount: overallStats.activeJarCount,
        weatherKind: effectiveNow.kind,
        isNight: effectiveNow.night,
        lang,
      }),
    [
      overallStats.totalSaved,
      overallStats.completedJarCount,
      overallStats.activeJarCount,
      effectiveNow.kind,
      effectiveNow.night,
      lang,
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
        <View style={styles.brandRow}>
          <Text
            style={[
              styles.brandTitle,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {t.brandTitle}
          </Text>
          <View style={styles.brandRight}>
            <Text style={[styles.brandSub, { color: palette.text2 }]}>
              {t.brandSub}
            </Text>
            <Pressable
              onPress={() => updateSettings({ hideAmounts: !hideAmounts })}
              hitSlop={8}
              accessibilityLabel="toggle privacy"
            >
              <Ionicons
                name={hideAmounts ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={palette.text2}
              />
            </Pressable>
          </View>
        </View>

        <SkyWindowScene
          palette={palette}
          lang={lang}
          city={city}
          now={effectiveNow}
          today={forecast?.days?.[0]}
          loading={loading}
          isPreviewOverride={Boolean(override)}
          overallProgress={overallStats.overallProgress}
          onOpenSheet={() => setSkySheetOpen(true)}
        />

        <View style={styles.sayWrap}>
          <InkSayBubble text={sayLine} palette={palette} lang={lang} seed={5} />
        </View>

        {/* 静态手绘变宽铅笔框总账卡片 */}
        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={2.25}
          radius={18}
          seed={2}
          bow={2.0}
          shiftX={2.8}
          shiftY={3.2}
          style={styles.ledgerWrap}
          contentStyle={styles.ledgerInner}
        >
          <View style={styles.ledgerTop}>
            <Text style={[styles.ledgerLabel, { color: palette.text2 }]}>
              {t.savedSoFar}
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
                {t.thisMonth}{' '}
                {formatMoney(overallStats.thisMonthNet, currencySymbol, {
                  hidden: hideAmounts,
                  signed: true,
                })}
              </Text>
            </InkBox>
          </View>

          <Text
            style={[
              styles.totalAmount,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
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
              {t.totalGoal}{' '}
              {formatMoney(overallStats.totalTarget, currencySymbol, {
                hidden: hideAmounts,
              })}{' '}
              · {Math.round(overallStats.overallProgress * 100)}%
            </Text>
            <InkBtn
              label={t.quickDeposit}
              palette={palette}
              accent
              small
              disabled={jarSummaries.length === 0}
              onPress={() => onQuickDeposit()}
            />
          </View>
        </InkBox>

        <InkSec
          title={t.jarsSection}
          right={t.activeCount(
            overallStats.activeJarCount,
            overallStats.completedJarCount
          )}
          palette={palette}
          seed={4}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filterTabs.map((tab) => (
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
            <Text
              style={[
                styles.emptyTitle,
                { color: palette.text, fontFamily: displayFont },
              ]}
            >
              {filter === 'active'
                ? t.emptyActive
                : filter === 'completed'
                  ? t.emptyCompleted
                  : filter === 'archived'
                    ? t.emptyArchived
                    : t.emptyAll}
            </Text>
            <Text style={[styles.emptySub, { color: palette.text2 }]}>
              {t.emptySub}
            </Text>
            {(filter === 'active' || filter === 'all') && (
              <InkBtn
                label={t.createFirstJar}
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
              lang={lang}
              currencySymbol={currencySymbol}
              hideAmounts={hideAmounts}
              onPress={() => onOpenJar(summary.jar.id)}
              onQuickDeposit={() => onQuickDeposit(summary.jar.id)}
            />
          ))
        )}

        {isPureSample && (
          <Pressable
            onPress={() => setConfirmClearSample(true)}
            style={({ pressed }) => [
              styles.sampleHintWrap,
              { opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <InkBox
              fill={palette.soft}
              line={palette.pen}
              strokeWidth={1.3}
              radius={14}
              seed={77}
              shiftX={0}
              shiftY={0}
              contentStyle={styles.sampleHintInner}
            >
              <Text style={[styles.sampleHintText, { color: palette.text2 }]}>
                {lang === 'en'
                  ? 'Viewing sample jars — tap here to start your own clean ledger'
                  : '当前是示例罐子 · 点这里一键清空，开始记自己的第一笔'}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={15}
                color={palette.text2}
              />
            </InkBox>
          </Pressable>
        )}
      </ScrollView>

      {/* 静态手绘赤陶圆钮 FAB */}
      <Pressable
        onPress={onCreateJar}
        accessibilityLabel="new jar"
        style={({ pressed }) => [
          styles.fabWrap,
          { transform: [{ scale: pressed ? 0.94 : 1 }] },
        ]}
      >
        <InkBox
          kind="disc"
          fill={palette.cta}
          line={palette.text}
          strokeWidth={2.5}
          bow={2.3}
          shiftX={3}
          shiftY={3.4}
          seed={4}
          style={styles.fabDisc}
          contentStyle={styles.fabDisc}
        >
          <Ionicons name="add" size={28} color={palette.onCta} />
        </InkBox>
      </Pressable>

      <SkySheetModal
        visible={skySheetOpen}
        palette={palette}
        lang={lang}
        onClose={() => setSkySheetOpen(false)}
      />

      <ConfirmModal
        visible={confirmClearSample}
        palette={palette}
        title={lang === 'en' ? 'Clear sample jars?' : '清空示例存钱罐？'}
        message={
          lang === 'en'
            ? 'This removes the 3 sample jars so you can start your own clean savings journal.'
            : '将清空这几只示例存钱罐，方便你从零开始记录自己的第一笔攒钱。'
        }
        confirmLabel={lang === 'en' ? 'Start fresh' : '清空并开始'}
        cancelLabel={lang === 'en' ? 'Keep looking' : '先逛逛'}
        onCancel={() => setConfirmClearSample(false)}
        onConfirm={() => {
          setConfirmClearSample(false);
          clearAllData();
        }}
      />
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
    paddingTop: 10,
    paddingBottom: 96,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '500',
  },
  brandRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandSub: {
    fontSize: 12,
    letterSpacing: 0.6,
  },
  sayWrap: {
    alignItems: 'flex-end',
    marginTop: -6,
    marginBottom: 16,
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
  sampleHintWrap: {
    marginTop: 6,
    marginBottom: 8,
  },
  sampleHintInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  sampleHintText: {
    fontSize: 12.5,
    flex: 1,
  },
});
