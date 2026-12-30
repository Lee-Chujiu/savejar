import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { EntryType, JarSummary } from '../types/savings';
import {
  DEPOSIT_NOTE_PRESETS,
  WITHDRAW_NOTE_PRESETS,
  type ThemePalette,
} from '../theme/tokens';
import {
  addDaysToDateString,
  formatMoney,
  getTodayDateString,
  isValidDateString,
  roundMoney,
} from '../domain/format';

export interface EntryFormValues {
  jarId: string;
  type: EntryType;
  amount: number;
  date: string;
  note?: string;
}

interface EntryModalProps {
  visible: boolean;
  palette: ThemePalette;
  currencySymbol: string;
  jarSummaries: JarSummary[];
  initialJarId?: string;
  initialType?: EntryType;
  onClose: () => void;
  onSubmit: (values: EntryFormValues) => void;
}

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

export function EntryModal({
  visible,
  palette,
  currencySymbol,
  jarSummaries,
  initialJarId,
  initialType = 'deposit',
  onClose,
  onSubmit,
}: EntryModalProps) {
  const activeJars = jarSummaries.filter((s) => s.jar.status === 'active');
  const selectableJars = activeJars.length > 0 ? activeJars : jarSummaries;

  const [type, setType] = useState<EntryType>(initialType);
  const [selectedJarId, setSelectedJarId] = useState<string>('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setType(initialType);
    const preferred =
      initialJarId && selectableJars.some((s) => s.jar.id === initialJarId)
        ? initialJarId
        : selectableJars[0]?.jar.id ?? '';
    setSelectedJarId(preferred);
    setAmountText('');
    setDate(getTodayDateString());
    setNote('');
    setError('');
  }, [visible, initialJarId, initialType, jarSummaries.length]);

  const currentJarSummary = selectableJars.find(
    (s) => s.jar.id === selectedJarId
  );

  const handleQuickAdd = (delta: number) => {
    const current = Number(amountText.replace(/,/g, ''));
    const next = roundMoney((Number.isFinite(current) ? current : 0) + delta);
    setAmountText(String(next));
  };

  const handleSave = () => {
    if (!selectedJarId) {
      setError('请先创建一个存钱罐');
      return;
    }
    const parsed = Number(amountText.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('请输入大于 0 的金额');
      return;
    }
    const trimmedDate = date.trim();
    if (!isValidDateString(trimmedDate)) {
      setError('日期格式应为 YYYY-MM-DD');
      return;
    }

    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    onSubmit({
      jarId: selectedJarId,
      type,
      amount: roundMoney(parsed),
      date: trimmedDate,
      note: note.trim() || undefined,
    });
  };

  const isDeposit = type === 'deposit';
  const notePresets = isDeposit ? DEPOSIT_NOTE_PRESETS : WITHDRAW_NOTE_PRESETS;
  const accent = isDeposit ? palette.primary : palette.danger;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>
              {isDeposit ? '存入一笔' : '取出一笔'}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View
              style={[
                styles.segmentWrap,
                { backgroundColor: palette.surfaceMuted },
              ]}
            >
              <Pressable
                onPress={() => setType('deposit')}
                style={[
                  styles.segmentBtn,
                  isDeposit && { backgroundColor: palette.primary },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: isDeposit ? '#FFFFFF' : palette.textSecondary },
                  ]}
                >
                  + 存入攒钱
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setType('withdraw')}
                style={[
                  styles.segmentBtn,
                  !isDeposit && { backgroundColor: palette.danger },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: !isDeposit ? '#FFFFFF' : palette.textSecondary },
                  ]}
                >
                  - 取出使用
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.label, { color: palette.textSecondary }]}>
              选择存钱罐
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.jarChips}
            >
              {selectableJars.map((summary) => {
                const selected = summary.jar.id === selectedJarId;
                return (
                  <Pressable
                    key={summary.jar.id}
                    onPress={() => setSelectedJarId(summary.jar.id)}
                    style={[
                      styles.jarChip,
                      {
                        backgroundColor: selected
                          ? `${summary.jar.color}20`
                          : palette.surfaceMuted,
                        borderColor: selected
                          ? summary.jar.color
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text style={styles.jarChipIcon}>{summary.jar.icon}</Text>
                    <Text
                      style={[
                        styles.jarChipText,
                        { color: selected ? palette.text : palette.textSecondary },
                      ]}
                    >
                      {summary.jar.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.amountHeaderRow}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                金额 ({currencySymbol})
              </Text>
              {currentJarSummary && (
                <Text style={[styles.balanceHint, { color: palette.textMuted }]}>
                  当前已攒{' '}
                  {formatMoney(currentJarSummary.savedAmount, currencySymbol)}
                </Text>
              )}
            </View>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.amountInput,
                {
                  color: accent,
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                },
              ]}
            />

            <View style={styles.quickRow}>
              {QUICK_AMOUNTS.map((val) => (
                <Pressable
                  key={val}
                  onPress={() => handleQuickAdd(val)}
                  style={[
                    styles.quickChip,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text style={[styles.quickChipText, { color: palette.text }]}>
                    +{val}
                  </Text>
                </Pressable>
              ))}
              {isDeposit &&
                currentJarSummary &&
                currentJarSummary.remainingAmount > 0 && (
                  <Pressable
                    onPress={() =>
                      setAmountText(String(currentJarSummary.remainingAmount))
                    }
                    style={[
                      styles.quickChip,
                      { backgroundColor: palette.accentSoft },
                    ]}
                  >
                    <Text
                      style={[styles.quickChipText, { color: palette.accent }]}
                    >
                      补齐剩余 ({currentJarSummary.remainingAmount})
                    </Text>
                  </Pressable>
                )}
            </View>

            <View style={styles.dateHeaderRow}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                日期
              </Text>
              <View style={styles.dateQuickBtns}>
                <Pressable
                  onPress={() => setDate(getTodayDateString())}
                  style={[
                    styles.dateQuickBtn,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text
                    style={[styles.dateQuickText, { color: palette.textSecondary }]}
                  >
                    今天
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    setDate(addDaysToDateString(getTodayDateString(), -1))
                  }
                  style={[
                    styles.dateQuickBtn,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text
                    style={[styles.dateQuickText, { color: palette.textSecondary }]}
                  >
                    昨天
                  </Text>
                </Pressable>
              </View>
            </View>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  color: palette.text,
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                },
              ]}
            />

            <Text style={[styles.label, { color: palette.textSecondary }]}>
              备注（可选）
            </Text>
            <View style={styles.quickRow}>
              {notePresets.map((tag) => (
                <Pressable
                  key={tag}
                  onPress={() => setNote(tag)}
                  style={[
                    styles.quickChip,
                    {
                      backgroundColor:
                        note === tag ? `${accent}20` : palette.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.quickChipText,
                      { color: note === tag ? accent : palette.textSecondary },
                    ]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="记录一下这笔钱的来源或用途..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  color: palette.text,
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                },
              ]}
            />

            {error ? (
              <Text style={[styles.errorText, { color: palette.danger }]}>
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSave}
              style={[styles.submitBtn, { backgroundColor: accent }]}
            >
              <Text style={styles.submitText}>
                {isDeposit ? '确认存入' : '确认取出'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
  },
  jarChips: {
    gap: 8,
    paddingBottom: 4,
  },
  jarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  jarChipIcon: {
    fontSize: 16,
  },
  jarChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  amountHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceHint: {
    fontSize: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  amountInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 26,
    fontWeight: '800',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateQuickBtns: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
    marginBottom: 8,
  },
  dateQuickBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dateQuickText: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  errorText: {
    fontSize: 13,
    marginTop: 10,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    paddingHorizontal: 20,
  },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
