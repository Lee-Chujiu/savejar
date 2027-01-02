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
import { GAP, getFontFamily } from '../theme/tokens';
import { STRINGS } from '../i18n/translations';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  InkBox,
  InkBtn,
  InkChip,
  InkGlyphDisc,
  InkHair,
  InkSec,
} from '../ink/InkPrimitives';

interface LedgerScreenProps {
  onAddEntry: () => void;
  onEditEntry: (entry: SavingsEntry) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function LedgerScreen({
  onAddEntry,
  onEditEntry,
  onToast,
}: LedgerScreenProps) {
  const { state, palette, deleteEntry } = useSavings();
  const [typeFilter, setTypeFilter] = useState<'all' | EntryType>('all');
  const [jarFilter, setJarFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { currencySymbol, hideAmounts, language: lang } = state.settings;
  const t = STRINGS[lang];
  const displayFont = getFontFamily(lang, 'display');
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
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.kicker, { color: palette.text2 }]}>
            {t.ledgerSub(state.entries.length)}
          </Text>
          <Text
            style={[
              styles.title,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {t.ledgerTitle}
          </Text>
        </View>
        <InkBtn
          label={t.recordBtn}
          palette={palette}
          accent
          small
          disabled={state.jars.length === 0}
          onPress={onAddEntry}
        />
      </View>

      <InkBox
        fill={palette.surface}
        line={palette.pen}
        strokeWidth={1.6}
        radius={13}
        seed={10}
        shiftX={0}
        shiftY={0}
        style={{ marginBottom: 14 }}
        contentStyle={styles.searchInner}
      >
        <Ionicons name="search-outline" size={17} color={palette.text2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.searchPlaceholder}
          placeholderTextColor={palette.text3}
          style={[styles.searchInput, { color: palette.text }]}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={17} color={palette.text2} />
          </Pressable>
        ) : null}
      </InkBox>

      <View style={styles.typeRow}>
        <InkChip
          label={t.allTypes}
          on={typeFilter === 'all'}
          palette={palette}
          onPress={() => setTypeFilter('all')}
        />
        <InkChip
          label={t.onlyDeposit}
          on={typeFilter === 'deposit'}
          palette={palette}
          onPress={() => setTypeFilter('deposit')}
        />
        <InkChip
          label={t.onlyWithdraw}
          on={typeFilter === 'withdraw'}
          palette={palette}
          onPress={() => setTypeFilter('withdraw')}
        />
      </View>

      {state.jars.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.jarFilterRow}
        >
          <InkChip
            label={t.allJars}
            on={jarFilter === 'all'}
            palette={palette}
            onPress={() => setJarFilter('all')}
          />
          {state.jars.map((jar) => (
            <InkChip
              key={jar.id}
              label={`${jar.icon} · ${jar.name}`}
              on={jarFilter === jar.id}
              palette={palette}
              onPress={() => setJarFilter(jar.id)}
            />
          ))}
        </ScrollView>
      )}

      {grouped.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text
            style={[
              styles.emptyTitle,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {t.ledgerEmpty}
          </Text>
          <Text style={[styles.emptySub, { color: palette.text2 }]}>
            {t.ledgerEmptySub}
          </Text>
        </View>
      ) : (
        grouped.map((group, gIdx) => (
          <View key={group.date}>
            <InkSec
              title={`${formatFriendlyDate(group.date, undefined, lang)} · ${group.date}`}
              right={formatMoney(group.net, currencySymbol, {
                hidden: hideAmounts,
                signed: true,
              })}
              palette={palette}
              seed={gIdx + 2}
              style={{ marginTop: gIdx === 0 ? 12 : 22, marginBottom: 4 }}
            />
            {group.items.map((entry, idx) => {
              const jar = jarMap.get(entry.jarId);
              const isDeposit = entry.type === 'deposit';
              return (
                <View key={entry.id}>
                  <Pressable
                    onPress={() => onEditEntry(entry)}
                    style={({ pressed }) => [
                      styles.row,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}
                  >
                    <InkGlyphDisc
                      glyph={jar?.icon ?? (lang === 'en' ? 'J' : '罐')}
                      color={jar?.color ?? palette.sage}
                      palette={palette}
                      lang={lang}
                      size={36}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.rowTitle,
                          { color: palette.text, fontFamily: displayFont },
                        ]}
                      >
                        {jar?.name ?? (lang === 'en' ? 'Jar' : '存钱罐')}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: palette.text2 }]}
                        numberOfLines={1}
                      >
                        {entry.note ||
                          (isDeposit
                            ? lang === 'en'
                              ? 'Deposit'
                              : '存入一笔'
                            : lang === 'en'
                              ? 'Withdrawal'
                              : '取出一笔')}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.rowAmount,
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
                      style={{ paddingLeft: 6 }}
                      accessibilityLabel="edit entry"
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
                        setDeletingId(entry.id);
                      }}
                      hitSlop={8}
                      style={{ paddingLeft: 4 }}
                      accessibilityLabel="delete entry"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={palette.text3}
                      />
                    </Pressable>
                  </Pressable>
                  {idx < group.items.length - 1 && (
                    <InkHair color={palette.line} seed={idx + 5} />
                  )}
                </View>
              );
            })}
          </View>
        ))
      )}

      <ConfirmModal
        visible={Boolean(deletingId)}
        palette={palette}
        title={lang === 'en' ? 'Remove this entry?' : '抹掉这笔记录？'}
        message={
          lang === 'en'
            ? 'Your jar balance and stats will recalculate automatically.'
            : '删掉之后，对应存钱罐的余额和统计都会自动重新算好。'
        }
        confirmLabel={lang === 'en' ? 'Delete' : '删掉'}
        cancelLabel={lang === 'en' ? 'Cancel' : '再想想'}
        destructive
        onCancel={() => setDeletingId(null)}
        onConfirm={() => {
          if (deletingId) {
            deleteEntry(deletingId);
            onToast(lang === 'en' ? 'Entry removed' : '已抹掉这笔记录', 'info');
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
    paddingHorizontal: GAP.page,
    paddingTop: 18,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  kicker: {
    fontSize: 12,
    marginBottom: 4,
  },
  title: {
    fontSize: 34,
    fontWeight: '500',
    lineHeight: 40,
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  jarFilterRow: {
    gap: 10,
    paddingVertical: 3,
    paddingBottom: 10,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  rowAmount: {
    fontSize: 17,
    fontWeight: '600',
  },
});
