import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EntryType, SavingsEntry } from '../types/savings';
import { useSavings } from '../store/SavingsContext';
import { formatFriendlyDate, formatMoney, roundMoney } from '../domain/format';
import { ConfirmModal } from '../components/ConfirmModal';

interface LedgerScreenProps {
  onAddEntry: () => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function LedgerScreen({ onAddEntry, onToast }: LedgerScreenProps) {
  const { state, palette, deleteEntry } = useSavings();
  const [typeFilter, setTypeFilter] = useState<'all' | EntryType>('all');
  const [jarFilter, setJarFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { currencySymbol, hideAmounts } = state.settings;
  const jarMap = useMemo(
    () => new Map(state.jars.map((j) => [j.id, j])),
    [state.jars]
  );

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = state.entries
      .filter((entry) => {
        if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
        if (jarFilter !== 'all' && entry.jarId !== jarFilter) return false;
        if (q) {
          const jarName = jarMap.get(entry.jarId)?.name.toLowerCase() ?? '';
          const note = (entry.note ?? '').toLowerCase();
          return jarName.includes(q) || note.includes(q) || entry.date.includes(q);
        }
        return true;
      })
      .sort((a, b) =>
        b.date === a.date
          ? b.createdAt.localeCompare(a.createdAt)
          : b.date.localeCompare(a.date)
      );

    const groups: { date: string; net: number; items: SavingsEntry[] }[] = [];
    for (const entry of filtered) {
      const last = groups[groups.length - 1];
      const delta = entry.type === 'deposit' ? entry.amount : -entry.amount;
      if (last && last.date === entry.date) {
        last.items.push(entry);
        last.net = roundMoney(last.net + delta);
      } else {
        groups.push({ date: entry.date, net: roundMoney(delta), items: [entry] });
      }
    }
    return groups;
  }, [state.entries, typeFilter, jarFilter, query, jarMap]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: palette.text }]}>攒钱明细</Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            共 {state.entries.length} 笔存取记录
          </Text>
        </View>
        <Pressable
          onPress={onAddEntry}
          disabled={state.jars.length === 0}
          style={[
            styles.addBtn,
            { backgroundColor: palette.primary },
            state.jars.length === 0 && { opacity: 0.5 },
          ]}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>记一笔</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.searchBox,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Ionicons name="search-outline" size={17} color={palette.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="搜索备注、存钱罐或日期..."
          placeholderTextColor={palette.textMuted}
          style={[styles.searchInput, { color: palette.text }]}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={17} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.typeRow}>
        {(
          [
            { key: 'all', label: '全部类型' },
            { key: 'deposit', label: '仅存入' },
            { key: 'withdraw', label: '仅取出' },
          ] as const
        ).map((item) => {
          const active = typeFilter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTypeFilter(item.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.text : palette.surface,
                  borderColor: active ? palette.text : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? palette.background : palette.textSecondary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {state.jars.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.jarFilterRow}
        >
          <Pressable
            onPress={() => setJarFilter('all')}
            style={[
              styles.chip,
              {
                backgroundColor:
                  jarFilter === 'all' ? palette.primarySoft : palette.surface,
                borderColor:
                  jarFilter === 'all' ? palette.primary : palette.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color:
                    jarFilter === 'all'
                      ? palette.primary
                      : palette.textSecondary,
                },
              ]}
            >
              全部存钱罐
            </Text>
          </Pressable>
          {state.jars.map((jar) => {
            const active = jarFilter === jar.id;
            return (
              <Pressable
                key={jar.id}
                onPress={() => setJarFilter(jar.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? `${jar.color}1E`
                      : palette.surface,
                    borderColor: active ? jar.color : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? jar.color : palette.textSecondary },
                  ]}
                >
                  {jar.icon} {jar.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {grouped.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={styles.emptyIcon}>🧾</Text>
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            没有符合条件的记录
          </Text>
          <Text style={[styles.emptySub, { color: palette.textMuted }]}>
            调整筛选条件或记录一笔新的攒钱吧。
          </Text>
        </View>
      ) : (
        grouped.map((group) => (
          <View key={group.date} style={styles.groupBlock}>
            <View style={styles.groupHeader}>
              <Text style={[styles.groupDate, { color: palette.textSecondary }]}>
                {formatFriendlyDate(group.date)} · {group.date}
              </Text>
              <Text
                style={[
                  styles.groupNet,
                  {
                    color:
                      group.net >= 0 ? palette.primary : palette.danger,
                  },
                ]}
              >
                日净变动{' '}
                {formatMoney(group.net, currencySymbol, {
                  hidden: hideAmounts,
                  signed: true,
                })}
              </Text>
            </View>

            <View
              style={[
                styles.groupCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {group.items.map((entry, idx) => {
                const jar = jarMap.get(entry.jarId);
                const isDeposit = entry.type === 'deposit';
                return (
                  <View
                    key={entry.id}
                    style={[
                      styles.row,
                      idx > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: palette.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.rowIcon,
                        {
                          backgroundColor: `${jar?.color ?? palette.primary}1A`,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 18 }}>{jar?.icon ?? '💰'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: palette.text }]}>
                        {jar?.name ?? '存钱罐'}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: palette.textMuted }]}
                        numberOfLines={1}
                      >
                        {entry.note || (isDeposit ? '存入攒钱' : '取出使用')}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.rowAmount,
                        {
                          color: isDeposit ? palette.primary : palette.danger,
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
                      onPress={() => setDeletingId(entry.id)}
                      hitSlop={8}
                      style={{ paddingLeft: 4 }}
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
          </View>
        ))
      )}

      <ConfirmModal
        visible={Boolean(deletingId)}
        palette={palette}
        title="删除记录"
        message="删除后对应存钱罐的余额和统计会自动更新。"
        confirmLabel="删除"
        destructive
        onCancel={() => setDeletingId(null)}
        onConfirm={() => {
          if (deletingId) {
            deleteEntry(deletingId);
            onToast('已删除该笔记录', 'info');
          }
          setDeletingId(null);
        }}
      />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    height: 38,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  jarFilterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
  },
  groupBlock: {
    marginBottom: 14,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  groupDate: {
    fontSize: 12,
    fontWeight: '700',
  },
  groupNet: {
    fontSize: 12,
    fontWeight: '700',
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  rowAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
});
