import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EntryType, SavingsEntry, SavingsJar } from '../types/savings';
import { useSavings } from '../store/SavingsContext';
import { formatFriendlyDate, formatMoney } from '../domain/format';
import { GAP, getFontFamily } from '../theme/tokens';
import { ConfirmModal } from '../components/ConfirmModal';
import { hashSeed } from '../ink/inkPath';
import {
  InkBox,
  InkBtn,
  InkGlyphDisc,
  InkHair,
  InkProgressBar,
  InkSec,
} from '../ink/InkPrimitives';

interface JarDetailScreenProps {
  jarId: string;
  onBack: () => void;
  onEditJar: (jar: SavingsJar) => void;
  onOpenEntry: (jarId: string, type: EntryType) => void;
  onEditEntry: (entry: SavingsEntry) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function JarDetailScreen({
  jarId,
  onBack,
  onEditJar,
  onOpenEntry,
  onEditEntry,
  onToast,
}: JarDetailScreenProps) {
  const {
    state,
    palette,
    jarSummaries,
    toggleArchiveJar,
    deleteJar,
    deleteEntry,
  } = useSavings();

  const [confirmDeleteJar, setConfirmDeleteJar] = useState(false);
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);

  const summary = jarSummaries.find((s) => s.jar.id === jarId);

  const jarEntries = useMemo(() => {
    return state.entries
      .filter((e) => e.jarId === jarId)
      .sort((a, b) =>
        b.date === a.date
          ? b.createdAt.localeCompare(a.createdAt)
          : b.date.localeCompare(a.date)
      );
  }, [state.entries, jarId]);

  if (!summary) {
    const isEn = state.settings.language === 'en';
    return (
      <View style={[styles.notFound, { backgroundColor: palette.bg }]}>
        <Text style={[styles.notFoundText, { color: palette.text2 }]}>
          {isEn ? 'Jar not found' : '这只罐子找不到了'}
        </Text>
        <InkBtn
          label={isEn ? 'Back to desk' : '回到桌面'}
          palette={palette}
          primary
          onPress={onBack}
        />
      </View>
    );
  }

  const { jar } = summary;
  const { currencySymbol, hideAmounts, language: lang } = state.settings;
  const isEn = lang === 'en';
  const displayFont = getFontFamily(lang, 'display');
  const pigment = jar.color || palette.sage;
  const seed = hashSeed(jar.id);

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.headerBack} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={palette.text} />
          <Text
            style={[
              styles.headerBackText,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {isEn ? 'Jars' : '攒罐'}
          </Text>
        </Pressable>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => onEditJar(jar)}
            accessibilityLabel="编辑存钱罐"
          >
            <InkBox
              kind="disc"
              fill={palette.soft}
              line={palette.text}
              strokeWidth={1.4}
              seed={1}
              shiftX={1}
              shiftY={1}
              style={styles.iconDisc}
              contentStyle={styles.iconDisc}
            >
              <Ionicons name="create-outline" size={17} color={palette.text} />
            </InkBox>
          </Pressable>
          <Pressable
            onPress={() => {
              toggleArchiveJar(jar.id);
              onToast(
                isEn
                  ? jar.status === 'archived'
                    ? 'Restored to desk'
                    : 'Tucked away in archive'
                  : jar.status === 'archived'
                    ? '又摆回桌面了'
                    : '先收进抽屉了',
                'info'
              );
            }}
            accessibilityLabel={jar.status === 'archived' ? '取消归档' : '归档'}
          >
            <InkBox
              kind="disc"
              fill={palette.soft}
              line={palette.text}
              strokeWidth={1.4}
              seed={2}
              shiftX={1}
              shiftY={1}
              style={styles.iconDisc}
              contentStyle={styles.iconDisc}
            >
              <Ionicons
                name={
                  jar.status === 'archived'
                    ? 'refresh-outline'
                    : 'archive-outline'
                }
                size={17}
                color={palette.text}
              />
            </InkBox>
          </Pressable>
          <Pressable
            onPress={() => setConfirmDeleteJar(true)}
            accessibilityLabel="删除存钱罐"
          >
            <InkBox
              kind="disc"
              fill={palette.dangerSoft}
              line={palette.danger}
              strokeWidth={1.4}
              seed={3}
              shiftX={1}
              shiftY={1}
              style={styles.iconDisc}
              contentStyle={styles.iconDisc}
            >
              <Ionicons name="trash-outline" size={17} color={palette.danger} />
            </InkBox>
          </Pressable>
        </View>
      </View>

      <InkHair color={palette.line} seed={6} style={{ marginHorizontal: GAP.page }} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <InkBox
          fill={palette.surface}
          line={palette.text}
          strokeWidth={1.7}
          radius={18}
          seed={seed}
          shiftX={2.5}
          shiftY={3}
          contentStyle={styles.heroInner}
        >
          <View style={styles.heroTop}>
            <InkGlyphDisc
              glyph={jar.icon}
              color={pigment}
              palette={palette}
              lang={lang}
              size={52}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.jarTitle,
                  { color: palette.text, fontFamily: displayFont },
                ]}
              >
                {jar.name}
              </Text>
              {jar.note ? (
                <Text style={[styles.jarNote, { color: palette.text2 }]}>
                  {jar.note}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.heroNumbers}>
            <View>
              <Text style={[styles.smallLabel, { color: palette.text2 }]}>
                {isEn ? 'Saved' : '罐里已有'}
              </Text>
              <Text
                style={[
                  styles.hugeAmount,
                  { color: palette.text, fontFamily: displayFont },
                ]}
              >
                {formatMoney(summary.savedAmount, currencySymbol, {
                  hidden: hideAmounts,
                })}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.smallLabel, { color: palette.text2 }]}>
                {isEn ? 'Goal' : '目标'}
              </Text>
              <Text
                style={[
                  styles.targetVal,
                  { color: palette.text2, fontFamily: displayFont },
                ]}
              >
                {formatMoney(jar.targetAmount, currencySymbol, {
                  hidden: hideAmounts,
                })}
              </Text>
            </View>
          </View>

          <InkProgressBar
            progress={summary.progress}
            color={summary.isCompleted ? palette.accent : pigment}
            palette={palette}
            height={11}
            seed={seed + 2}
          />

          <View style={styles.progressMeta}>
            <Text style={[styles.progressMetaText, { color: pigment }]}>
              {isEn ? `${summary.progressPercent}% funded` : `完成 ${summary.progressPercent}%`}
            </Text>
            <Text style={[styles.progressMetaText, { color: palette.text2 }]}>
              {summary.isCompleted
                ? isEn
                  ? 'Goal reached'
                  : '目标已经攒够啦'
                : isEn
                  ? `${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })} to go`
                  : `还差 ${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })}`}
            </Text>
          </View>
        </InkBox>

        {summary.isCompleted ? (
          <InkBox
            fill={palette.tape}
            line={palette.text}
            strokeWidth={1.7}
            radius={15}
            seed={seed + 10}
            shiftX={1.5}
            shiftY={2}
            style={{ marginTop: 14 }}
            contentStyle={styles.noteBanner}
          >
            <Text
              style={[
                styles.bannerTitle,
                { color: palette.text, fontFamily: displayFont },
              ]}
            >
              {isEn ? `"${jar.name}" is fully funded` : `「${jar.name}」已经攒满啦`}
            </Text>
            <Text style={[styles.bannerSub, { color: palette.text2 }]}>
              {isEn
                ? 'Enjoy your wish whenever you are ready, or tuck this jar away in the archive.'
                : '去把心愿兑现吧，或者点右上角把它收进抽屉留作纪念。'}
            </Text>
          </InkBox>
        ) : jar.targetDate ? (
          <InkBox
            fill={palette.surface2}
            radius={16}
            seed={seed + 8}
            shiftX={0}
            shiftY={0}
            style={{ marginTop: 14 }}
            contentStyle={styles.pacingInner}
          >
            <View style={styles.pacingHeader}>
              <Text style={[styles.pacingTitle, { color: palette.text }]}>
                {isEn ? 'Suggested pace' : '按自己的节奏来'}
              </Text>
              <Text style={[styles.deadlineText, { color: palette.text2 }]}>
                {isEn ? `Target ${jar.targetDate}` : `预计 ${jar.targetDate}`}
              </Text>
            </View>
            {summary.isOverdue ? (
              <Text style={[styles.overdueText, { color: palette.text2 }]}>
                {isEn
                  ? 'Past your original target date — no pressure, adjust the date anytime.'
                  : '过了原先写下的日期也没关系，点右上角改个新日期，接着慢慢攒。'}
              </Text>
            ) : (
              <View style={styles.pacingGrid}>
                <View style={styles.pacingCell}>
                  <Text
                    style={[
                      styles.pacingVal,
                      { color: palette.text, fontFamily: displayFont },
                    ]}
                  >
                    {summary.daysRemaining} {isEn ? 'd' : '天'}
                  </Text>
                  <Text style={[styles.pacingLabel, { color: palette.text2 }]}>
                    {isEn ? 'Left' : '还剩'}
                  </Text>
                </View>
                <View style={styles.pacingCell}>
                  <Text
                    style={[
                      styles.pacingVal,
                      { color: palette.cta, fontFamily: displayFont },
                    ]}
                  >
                    {formatMoney(summary.dailyNeeded ?? 0, currencySymbol, {
                      hidden: hideAmounts,
                    })}
                  </Text>
                  <Text style={[styles.pacingLabel, { color: palette.text2 }]}>
                    {isEn ? 'Per day' : '每天约放'}
                  </Text>
                </View>
                <View style={styles.pacingCell}>
                  <Text
                    style={[
                      styles.pacingVal,
                      { color: palette.text, fontFamily: displayFont },
                    ]}
                  >
                    {formatMoney(summary.monthlyNeeded ?? 0, currencySymbol, {
                      hidden: hideAmounts,
                    })}
                  </Text>
                  <Text style={[styles.pacingLabel, { color: palette.text2 }]}>
                    {isEn ? 'Per month' : '每月约放'}
                  </Text>
                </View>
              </View>
            )}
          </InkBox>
        ) : null}

        <View style={styles.actionRow}>
          <InkBtn
            label={isEn ? 'Drop in' : '往里存一笔'}
            palette={palette}
            accent
            big
            onPress={() => onOpenEntry(jar.id, 'deposit')}
            style={{ flex: 1.3 }}
          />
          <InkBtn
            label={isEn ? 'Withdraw' : '取出一笔'}
            palette={palette}
            big
            onPress={() => onOpenEntry(jar.id, 'withdraw')}
            style={{ flex: 1 }}
          />
        </View>

        <InkSec
          title={isEn ? 'Jar ledger' : '这只罐子的账'}
          right={isEn ? `${jarEntries.length} entries` : `共 ${jarEntries.length} 笔`}
          palette={palette}
          seed={seed + 5}
        />

        {jarEntries.length === 0 ? (
          <Text style={[styles.emptyHistory, { color: palette.text2 }]}>
            {isEn
              ? 'No entries yet — tap "Drop in" above to start.'
              : '还没往里放过钱，点上面「往里存一笔」听个响吧。'}
          </Text>
        ) : (
          jarEntries.map((entry, idx) => {
            const isDeposit = entry.type === 'deposit';
            return (
              <View key={entry.id}>
                <Pressable
                  onPress={() => onEditEntry(entry)}
                  style={({ pressed }) => [
                    styles.entryRow,
                    { opacity: pressed ? 0.72 : 1 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.entryNote, { color: palette.text }]}>
                      {entry.note ||
                        (isDeposit
                          ? isEn
                            ? 'Deposit'
                            : '存入一笔'
                          : isEn
                            ? 'Withdrawal'
                            : '取出一笔')}
                    </Text>
                    <Text style={[styles.entryDate, { color: palette.text2 }]}>
                      {formatFriendlyDate(entry.date, undefined, lang)} · {entry.date}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.entryAmount,
                      {
                        color: isDeposit ? palette.sage : palette.danger,
                        fontFamily: displayFont,
                      },
                    ]}
                  >
                    {formatMoney(
                      isDeposit ? entry.amount : -entry.amount,
                      currencySymbol,
                      { hidden: hideAmounts, signed: true }
                    )}
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onEditEntry(entry);
                    }}
                    hitSlop={8}
                    style={{ paddingLeft: 8 }}
                  >
                    <Ionicons
                      name="create-outline"
                      size={15}
                      color={palette.text2}
                    />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setDeletingEntryId(entry.id);
                    }}
                    hitSlop={8}
                    style={{ paddingLeft: 6 }}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={15}
                      color={palette.text3}
                    />
                  </Pressable>
                </Pressable>
                {idx < jarEntries.length - 1 && (
                  <InkHair color={palette.line} seed={idx + 1} />
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      <ConfirmModal
        visible={confirmDeleteJar}
        palette={palette}
        title={isEn ? 'Delete this jar?' : '删掉这只罐子？'}
        message={
          isEn
            ? `"${jar.name}" and its ${jarEntries.length} entries will be permanently removed.`
            : `「${jar.name}」和里面的 ${jarEntries.length} 笔记录都会一起清掉，删了就没法找回来了。`
        }
        confirmLabel={isEn ? 'Delete' : '删掉'}
        cancelLabel={isEn ? 'Cancel' : '再想想'}
        destructive
        onCancel={() => setConfirmDeleteJar(false)}
        onConfirm={() => {
          setConfirmDeleteJar(false);
          deleteJar(jar.id);
          onToast(
            isEn ? `Deleted "${jar.name}"` : `已删掉「${jar.name}」`,
            'info'
          );
          onBack();
        }}
      />

      <ConfirmModal
        visible={Boolean(deletingEntryId)}
        palette={palette}
        title={isEn ? 'Remove this entry?' : '抹掉这笔记录？'}
        message={
          isEn
            ? 'The jar balance will automatically recalculate.'
            : '删掉之后，罐子里的余额会自动重新算好。'
        }
        confirmLabel={isEn ? 'Delete' : '删掉'}
        cancelLabel={isEn ? 'Cancel' : '再想想'}
        destructive
        onCancel={() => setDeletingEntryId(null)}
        onConfirm={() => {
          if (deletingEntryId) {
            deleteEntry(deletingEntryId);
            onToast(isEn ? 'Entry removed' : '已抹掉这笔记录', 'info');
          }
          setDeletingEntryId(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: GAP.page - 4,
    paddingVertical: 12,
  },
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  headerBackText: {
    fontSize: 17,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconDisc: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: GAP.page,
    paddingTop: 16,
    paddingBottom: 36,
  },
  heroInner: {
    padding: 18,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  jarTitle: {
    fontSize: 22,
    fontWeight: '600',
  },
  jarNote: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 19,
  },
  heroNumbers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  smallLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  hugeAmount: {
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.6,
  },
  targetVal: {
    fontSize: 16,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  progressMetaText: {
    fontSize: 13,
    fontWeight: '600',
  },
  noteBanner: {
    padding: 14,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  bannerSub: {
    fontSize: 13,
    lineHeight: 19,
  },
  pacingInner: {
    padding: 16,
  },
  pacingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pacingTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  deadlineText: {
    fontSize: 12,
  },
  overdueText: {
    fontSize: 13,
    lineHeight: 20,
  },
  pacingGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pacingCell: {
    flex: 1,
    alignItems: 'center',
  },
  pacingVal: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 2,
  },
  pacingLabel: {
    fontSize: 11.5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  emptyHistory: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  entryNote: {
    fontSize: 15,
    fontWeight: '500',
  },
  entryDate: {
    fontSize: 12,
    marginTop: 3,
  },
  entryAmount: {
    fontSize: 17,
    fontWeight: '600',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  notFoundText: {
    fontSize: 16,
  },
});
