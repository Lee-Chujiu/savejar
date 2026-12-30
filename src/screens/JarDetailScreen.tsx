import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EntryType, SavingsJar } from '../types/savings';
import { useSavings } from '../store/SavingsContext';
import { formatFriendlyDate, formatMoney } from '../domain/format';
import { ConfirmModal } from '../components/ConfirmModal';

interface JarDetailScreenProps {
  jarId: string;
  onBack: () => void;
  onEditJar: (jar: SavingsJar) => void;
  onOpenEntry: (jarId: string, type: EntryType) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function JarDetailScreen({
  jarId,
  onBack,
  onEditJar,
  onOpenEntry,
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
    return (
      <View
        style={[
          styles.notFound,
          { backgroundColor: palette.background },
        ]}
      >
        <Text style={[styles.notFoundText, { color: palette.textSecondary }]}>
          该存钱罐不存在或已被删除
        </Text>
        <Pressable
          onPress={onBack}
          style={[styles.backPill, { backgroundColor: palette.primary }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>返回列表</Text>
        </Pressable>
      </View>
    );
  }

  const { jar } = summary;
  const { currencySymbol, hideAmounts } = state.settings;
  const accentColor = jar.color || palette.primary;

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          { borderBottomColor: palette.border, backgroundColor: palette.surface },
        ]}
      >
        <Pressable onPress={onBack} style={styles.headerBack} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={palette.text} />
          <Text style={[styles.headerBackText, { color: palette.text }]}>
            存钱罐
          </Text>
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => onEditJar(jar)}
            style={[styles.headerIconBtn, { backgroundColor: palette.surfaceMuted }]}
            accessibilityLabel="编辑存钱罐"
          >
            <Ionicons name="create-outline" size={18} color={palette.text} />
          </Pressable>
          <Pressable
            onPress={() => {
              toggleArchiveJar(jar.id);
              onToast(
                jar.status === 'archived' ? '已恢复为活跃存钱罐' : '已归档该存钱罐',
                'info'
              );
            }}
            style={[styles.headerIconBtn, { backgroundColor: palette.surfaceMuted }]}
            accessibilityLabel={jar.status === 'archived' ? '取消归档' : '归档'}
          >
            <Ionicons
              name={jar.status === 'archived' ? 'refresh-outline' : 'archive-outline'}
              size={18}
              color={palette.text}
            />
          </Pressable>
          <Pressable
            onPress={() => setConfirmDeleteJar(true)}
            style={[styles.headerIconBtn, { backgroundColor: palette.dangerSoft }]}
            accessibilityLabel="删除存钱罐"
          >
            <Ionicons name="trash-outline" size={18} color={palette.danger} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.detailHero,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.heroTop}>
            <View
              style={[
                styles.bigIcon,
                { backgroundColor: `${accentColor}1C` },
              ]}
            >
              <Text style={styles.bigIconEmoji}>{jar.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.jarTitle, { color: palette.text }]}>
                {jar.name}
              </Text>
              {jar.note ? (
                <Text style={[styles.jarNote, { color: palette.textSecondary }]}>
                  {jar.note}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.heroNumbers}>
            <View>
              <Text style={[styles.smallLabel, { color: palette.textMuted }]}>
                当前已攒
              </Text>
              <Text style={[styles.hugeAmount, { color: palette.text }]}>
                {formatMoney(summary.savedAmount, currencySymbol, {
                  hidden: hideAmounts,
                })}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.smallLabel, { color: palette.textMuted }]}>
                目标金额
              </Text>
              <Text style={[styles.targetVal, { color: palette.textSecondary }]}>
                {formatMoney(jar.targetAmount, currencySymbol, {
                  hidden: hideAmounts,
                })}
              </Text>
            </View>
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
                  backgroundColor: summary.isCompleted
                    ? palette.accent
                    : accentColor,
                },
              ]}
            />
          </View>

          <View style={styles.progressMeta}>
            <Text style={[styles.progressMetaText, { color: accentColor }]}>
              完成度 {summary.progressPercent}%
            </Text>
            <Text style={[styles.progressMetaText, { color: palette.textMuted }]}>
              {summary.isCompleted
                ? '目标已达成 🎉'
                : `还差 ${formatMoney(summary.remainingAmount, currencySymbol, { hidden: hideAmounts })}`}
            </Text>
          </View>
        </View>

        {summary.isCompleted ? (
          <View
            style={[
              styles.celebrateCard,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <Text style={styles.celebrateEmoji}>🎉</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.celebrateTitle, { color: palette.text }]}>
                恭喜！已达成「{jar.name}」攒钱目标
              </Text>
              <Text
                style={[styles.celebrateSub, { color: palette.textSecondary }]}
              >
                你可以继续追加存款、兑现心愿取出，或在右上角将它归档留念。
              </Text>
            </View>
          </View>
        ) : jar.targetDate ? (
          <View
            style={[
              styles.pacingCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.pacingHeader}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                目标节奏建议
              </Text>
              <Text style={[styles.deadlineText, { color: palette.textMuted }]}>
                预计日期 {jar.targetDate}
              </Text>
            </View>
            {summary.isOverdue ? (
              <Text style={[styles.overdueText, { color: palette.accent }]}>
                已超过原定日期，别有压力——可以点击右上角调整新的目标日期，按自己的节奏慢慢攒。
              </Text>
            ) : (
              <View style={styles.pacingGrid}>
                <View
                  style={[
                    styles.pacingCell,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text style={[styles.pacingVal, { color: palette.text }]}>
                    {summary.daysRemaining} 天
                  </Text>
                  <Text
                    style={[styles.pacingLabel, { color: palette.textMuted }]}
                  >
                    距离截止
                  </Text>
                </View>
                <View
                  style={[
                    styles.pacingCell,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text style={[styles.pacingVal, { color: accentColor }]}>
                    {formatMoney(summary.dailyNeeded ?? 0, currencySymbol, {
                      hidden: hideAmounts,
                    })}
                  </Text>
                  <Text
                    style={[styles.pacingLabel, { color: palette.textMuted }]}
                  >
                    建议每天
                  </Text>
                </View>
                <View
                  style={[
                    styles.pacingCell,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text style={[styles.pacingVal, { color: palette.text }]}>
                    {formatMoney(summary.monthlyNeeded ?? 0, currencySymbol, {
                      hidden: hideAmounts,
                    })}
                  </Text>
                  <Text
                    style={[styles.pacingLabel, { color: palette.textMuted }]}
                  >
                    建议每月
                  </Text>
                </View>
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => onOpenEntry(jar.id, 'deposit')}
            style={[styles.actionBtn, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="add-circle-outline" size={19} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>存入一笔</Text>
          </Pressable>
          <Pressable
            onPress={() => onOpenEntry(jar.id, 'withdraw')}
            style={[
              styles.actionBtn,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons
              name="remove-circle-outline"
              size={19}
              color={palette.danger}
            />
            <Text style={[styles.actionBtnText, { color: palette.danger }]}>
              取出一笔
            </Text>
          </Pressable>
        </View>

        <View style={styles.historyHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            存取记录 ({jarEntries.length})
          </Text>
          <Text style={[styles.historySub, { color: palette.textMuted }]}>
            累计存入{' '}
            {formatMoney(summary.totalDeposits, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>

        {jarEntries.length === 0 ? (
          <View
            style={[
              styles.emptyHistory,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.textMuted, fontSize: 13 }}>
              还没有存取记录，点击上方「存入一笔」开始积累吧。
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.historyList,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            {jarEntries.map((entry, idx) => {
              const isDeposit = entry.type === 'deposit';
              return (
                <View
                  key={entry.id}
                  style={[
                    styles.entryRow,
                    idx > 0 && {
                      borderTopWidth: 1,
                      borderTopColor: palette.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.entryDot,
                      {
                        backgroundColor: isDeposit
                          ? palette.primarySoft
                          : palette.dangerSoft,
                      },
                    ]}
                  >
                    <Ionicons
                      name={isDeposit ? 'arrow-down' : 'arrow-up'}
                      size={15}
                      color={isDeposit ? palette.primary : palette.danger}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.entryNote, { color: palette.text }]}>
                      {entry.note || (isDeposit ? '存入攒钱' : '取出使用')}
                    </Text>
                    <Text
                      style={[styles.entryDate, { color: palette.textMuted }]}
                    >
                      {formatFriendlyDate(entry.date)} · {entry.date}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.entryAmount,
                      { color: isDeposit ? palette.primary : palette.danger },
                    ]}
                  >
                    {formatMoney(
                      isDeposit ? entry.amount : -entry.amount,
                      currencySymbol,
                      { hidden: hideAmounts, signed: true }
                    )}
                  </Text>
                  <Pressable
                    onPress={() => setDeletingEntryId(entry.id)}
                    hitSlop={8}
                    style={styles.deleteIconBtn}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={15}
                      color={palette.textMuted}
                    />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ConfirmModal
        visible={confirmDeleteJar}
        palette={palette}
        title="删除存钱罐"
        message={`确定要删除「${jar.name}」吗？该存钱罐下的 ${jarEntries.length} 条存取记录也会一并删除，且无法撤销。`}
        confirmLabel="确认删除"
        destructive
        onCancel={() => setConfirmDeleteJar(false)}
        onConfirm={() => {
          setConfirmDeleteJar(false);
          deleteJar(jar.id);
          onToast(`已删除「${jar.name}」`, 'info');
          onBack();
        }}
      />

      <ConfirmModal
        visible={Boolean(deletingEntryId)}
        palette={palette}
        title="删除该笔记录"
        message="删除后存钱罐余额会自动重新计算。"
        confirmLabel="删除"
        destructive
        onCancel={() => setDeletingEntryId(null)}
        onConfirm={() => {
          if (deletingEntryId) {
            deleteEntry(deletingEntryId);
            onToast('已删除该笔记录', 'info');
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
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  headerBackText: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  detailHero: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  bigIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigIconEmoji: {
    fontSize: 26,
  },
  jarTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  jarNote: {
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18,
  },
  heroNumbers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  smallLabel: {
    fontSize: 12,
    marginBottom: 3,
  },
  hugeAmount: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  targetVal: {
    fontSize: 16,
    fontWeight: '700',
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMetaText: {
    fontSize: 13,
    fontWeight: '700',
  },
  celebrateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  celebrateEmoji: {
    fontSize: 28,
  },
  celebrateTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  celebrateSub: {
    fontSize: 12,
    lineHeight: 18,
  },
  pacingCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  pacingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  deadlineText: {
    fontSize: 12,
  },
  overdueText: {
    fontSize: 13,
    lineHeight: 19,
  },
  pacingGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  pacingCell: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  pacingVal: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  pacingLabel: {
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
  },
  actionBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historySub: {
    fontSize: 12,
  },
  emptyHistory: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  historyList: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  entryDot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryNote: {
    fontSize: 14,
    fontWeight: '600',
  },
  entryDate: {
    fontSize: 12,
    marginTop: 2,
  },
  entryAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
  deleteIconBtn: {
    paddingLeft: 4,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  notFoundText: {
    fontSize: 15,
  },
  backPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
});
