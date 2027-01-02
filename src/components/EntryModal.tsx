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
import * as Haptics from 'expo-haptics';
import type {
  AppLanguage,
  EntryType,
  JarSummary,
  SavingsEntry,
} from '../types/savings';
import {
  DEPOSIT_NOTE_PRESETS,
  getFontFamily,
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
import {
  InkBox,
  InkBtn,
  InkChip,
  InkHair,
} from '../ink/InkPrimitives';

export interface EntryFormValues {
  id?: string;
  jarId: string;
  type: EntryType;
  amount: number;
  date: string;
  note?: string;
}

interface EntryModalProps {
  visible: boolean;
  palette: ThemePalette;
  lang?: AppLanguage;
  currencySymbol: string;
  jarSummaries: JarSummary[];
  initialJarId?: string;
  initialType?: EntryType;
  editingEntry?: SavingsEntry | null;
  onClose: () => void;
  onSubmit: (values: EntryFormValues) => void;
}

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];
const EN_DEPOSIT_NOTES = [
  'Paycheck',
  'Skipped coffee',
  'Spare change',
  'Side gig',
  'Sold item',
  'Transfer',
];
const EN_WITHDRAW_NOTES = [
  'Goal reached',
  'Short-term use',
  'Emergency',
  'Moved to jar',
];

export function EntryModal({
  visible,
  palette,
  lang = 'zh',
  currencySymbol,
  jarSummaries,
  initialJarId,
  initialType = 'deposit',
  editingEntry,
  onClose,
  onSubmit,
}: EntryModalProps) {
  const isEn = lang === 'en';
  const displayFont = getFontFamily(lang, 'display');
  const activeJars = jarSummaries.filter((s) => s.jar.status === 'active');
  const selectableJars =
    editingEntry || activeJars.length === 0 ? jarSummaries : activeJars;

  const [type, setType] = useState<EntryType>(initialType);
  const [selectedJarId, setSelectedJarId] = useState<string>('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (editingEntry) {
      setType(editingEntry.type);
      setSelectedJarId(editingEntry.jarId);
      setAmountText(String(editingEntry.amount));
      setDate(editingEntry.date);
      setNote(editingEntry.note ?? '');
    } else {
      setType(initialType);
      const preferred =
        initialJarId && selectableJars.some((s) => s.jar.id === initialJarId)
          ? initialJarId
          : selectableJars[0]?.jar.id ?? '';
      setSelectedJarId(preferred);
      setAmountText('');
      setDate(getTodayDateString());
      setNote('');
    }
    setError('');
  }, [visible, initialJarId, initialType, editingEntry, jarSummaries.length]);

  const currentJarSummary = selectableJars.find(
    (s) => s.jar.id === selectedJarId
  );

  // 计算当前存钱罐可用于取出的真实余额（如果正在编辑同一只罐子的记录，先还原该笔原影响）
  const availableBalance = (() => {
    if (!currentJarSummary) return 0;
    let bal = currentJarSummary.savedAmount;
    if (editingEntry && editingEntry.jarId === selectedJarId) {
      bal =
        editingEntry.type === 'deposit'
          ? roundMoney(bal - editingEntry.amount)
          : roundMoney(bal + editingEntry.amount);
    }
    return Math.max(0, roundMoney(bal));
  })();

  const handleQuickAdd = (delta: number) => {
    const current = Number(amountText.replace(/,/g, ''));
    const next = roundMoney((Number.isFinite(current) ? current : 0) + delta);
    setAmountText(String(next));
    setError('');
  };

  const handleSave = () => {
    if (!selectedJarId) {
      setError(isEn ? 'Please create a jar first' : '先摆上一只存钱罐吧');
      return;
    }
    const parsed = Number(amountText.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(isEn ? 'Enter an amount greater than 0' : '填一个大于 0 的数字');
      return;
    }
    const rounded = roundMoney(parsed);
    if (type === 'withdraw' && rounded > availableBalance) {
      const maxStr = formatMoney(availableBalance, currencySymbol);
      setError(
        isEn
          ? `Cannot withdraw more than available balance (${maxStr})`
          : `最多可取出 ${maxStr}（不能超过罐子当前余额）`
      );
      return;
    }
    const trimmedDate = date.trim();
    if (!isValidDateString(trimmedDate)) {
      setError(
        isEn ? 'Date must be in YYYY-MM-DD format' : '日期格式应为 YYYY-MM-DD'
      );
      return;
    }

    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    onSubmit({
      id: editingEntry?.id,
      jarId: selectedJarId,
      type,
      amount: rounded,
      date: trimmedDate,
      note: note.trim() || undefined,
    });
  };

  const isDeposit = type === 'deposit';
  const notePresets = isEn
    ? isDeposit
      ? EN_DEPOSIT_NOTES
      : EN_WITHDRAW_NOTES
    : isDeposit
      ? DEPOSIT_NOTE_PRESETS
      : WITHDRAW_NOTE_PRESETS;

  const modalTitle = editingEntry
    ? isEn
      ? 'Edit entry'
      : '修改这笔记录'
    : isEn
      ? isDeposit
        ? 'Drop into a jar'
        : 'Withdraw from a jar'
      : isDeposit
        ? '往罐里存一笔'
        : '从罐里取一笔';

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
            { backgroundColor: palette.bg, borderColor: palette.text },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: palette.pen }]} />
          </View>
          <Text
            style={[
              styles.title,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {modalTitle}
          </Text>
          <InkHair
            color={palette.line}
            seed={8}
            style={{ marginHorizontal: 22 }}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View style={styles.modeRow}>
              <InkChip
                label={isEn ? 'Deposit' : '存入攒钱'}
                on={isDeposit}
                palette={palette}
                onPress={() => {
                  setType('deposit');
                  setError('');
                }}
              />
              <InkChip
                label={isEn ? 'Withdraw' : '取出使用'}
                on={!isDeposit}
                palette={palette}
                onPress={() => {
                  setType('withdraw');
                  setError('');
                }}
              />
            </View>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? 'Choose jar' : '哪一只罐子'}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {selectableJars.map((summary) => (
                <InkChip
                  key={summary.jar.id}
                  label={`${summary.jar.icon} · ${summary.jar.name}`}
                  on={summary.jar.id === selectedJarId}
                  palette={palette}
                  onPress={() => {
                    setSelectedJarId(summary.jar.id);
                    setError('');
                  }}
                />
              ))}
            </ScrollView>

            <View style={styles.amountHeaderRow}>
              <Text style={[styles.label, { color: palette.text2 }]}>
                {isEn ? `Amount (${currencySymbol})` : `金额 (${currencySymbol})`}
              </Text>
              {currentJarSummary && (
                <Text style={[styles.balanceHint, { color: palette.text2 }]}>
                  {isEn
                    ? isDeposit
                      ? 'Saved '
                      : 'Available '
                    : isDeposit
                      ? '罐里已有 '
                      : '最多可取 '}
                  {formatMoney(
                    isDeposit ? currentJarSummary.savedAmount : availableBalance,
                    currencySymbol
                  )}
                </Text>
              )}
            </View>
            <InkBox
              fill={palette.surface}
              line={palette.text}
              strokeWidth={1.85}
              radius={14}
              seed={14}
              shiftX={1.5}
              shiftY={1.5}
            >
              <TextInput
                value={amountText}
                onChangeText={(v) => {
                  setAmountText(v);
                  setError('');
                }}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={palette.text3}
                style={[
                  styles.amountInput,
                  {
                    color: isDeposit ? palette.cta : palette.danger,
                    fontFamily: displayFont,
                  },
                ]}
              />
            </InkBox>

            <View style={styles.quickRow}>
              {QUICK_AMOUNTS.map((val) => (
                <Pressable
                  key={val}
                  onPress={() => handleQuickAdd(val)}
                  style={({ pressed }) => ({
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  })}
                >
                  <InkBox
                    fill={palette.soft}
                    radius={12}
                    seed={val}
                    shiftX={0}
                    shiftY={0}
                    contentStyle={styles.quickChipInner}
                  >
                    <Text style={[styles.quickChipText, { color: palette.text }]}>
                      +{val}
                    </Text>
                  </InkBox>
                </Pressable>
              ))}

              {isDeposit &&
                currentJarSummary &&
                currentJarSummary.remainingAmount > 0 && (
                  <Pressable
                    onPress={() => {
                      setAmountText(String(currentJarSummary.remainingAmount));
                      setError('');
                    }}
                  >
                    <InkBox
                      fill={palette.tape}
                      radius={12}
                      seed={99}
                      shiftX={0}
                      shiftY={0}
                      contentStyle={styles.quickChipInner}
                    >
                      <Text
                        style={[styles.quickChipText, { color: palette.text }]}
                      >
                        {isEn
                          ? `Fill remaining (${currentJarSummary.remainingAmount})`
                          : `刚好凑满 (${currentJarSummary.remainingAmount})`}
                      </Text>
                    </InkBox>
                  </Pressable>
                )}

              {!isDeposit && availableBalance > 0 && (
                <Pressable
                  onPress={() => {
                    setAmountText(String(availableBalance));
                    setError('');
                  }}
                >
                  <InkBox
                    fill={palette.dangerSoft}
                    radius={12}
                    seed={97}
                    shiftX={0}
                    shiftY={0}
                    contentStyle={styles.quickChipInner}
                  >
                    <Text
                      style={[styles.quickChipText, { color: palette.danger }]}
                    >
                      {isEn
                        ? `Withdraw all (${availableBalance})`
                        : `全部取出 (${availableBalance})`}
                    </Text>
                  </InkBox>
                </Pressable>
              )}
            </View>

            <View style={styles.dateHeaderRow}>
              <Text style={[styles.label, { color: palette.text2 }]}>
                {isEn ? 'Date' : '日期'}
              </Text>
              <View style={styles.dateQuickBtns}>
                <Pressable onPress={() => setDate(getTodayDateString())}>
                  <Text
                    style={[
                      styles.dateLink,
                      {
                        color:
                          date === getTodayDateString()
                            ? palette.cta
                            : palette.text2,
                      },
                    ]}
                  >
                    {isEn ? 'Today' : '今天'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    setDate(addDaysToDateString(getTodayDateString(), -1))
                  }
                >
                  <Text
                    style={[
                      styles.dateLink,
                      {
                        color:
                          date === addDaysToDateString(getTodayDateString(), -1)
                            ? palette.cta
                            : palette.text2,
                      },
                    ]}
                  >
                    {isEn ? 'Yesterday' : '昨天'}
                  </Text>
                </Pressable>
              </View>
            </View>
            <InkBox
              fill={palette.surface}
              line={palette.pen}
              strokeWidth={1.5}
              radius={12}
              seed={22}
              shiftX={0}
              shiftY={0}
            >
              <TextInput
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={palette.text3}
                style={[styles.input, { color: palette.text }]}
              />
            </InkBox>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? 'Note (optional)' : '顺手记一句（可选）'}
            </Text>
            <View style={styles.quickRow}>
              {notePresets.map((tag) => (
                <InkChip
                  key={tag}
                  label={tag}
                  on={note === tag}
                  palette={palette}
                  onPress={() => setNote(tag)}
                />
              ))}
            </View>
            <InkBox
              fill={palette.surface}
              line={palette.pen}
              strokeWidth={1.5}
              radius={12}
              seed={28}
              shiftX={0}
              shiftY={0}
              style={{ marginTop: 8 }}
            >
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={
                  isEn
                    ? 'e.g. Skipped coffee, paycheck leftover...'
                    : '比如：省下外卖、工资结余...'
                }
                placeholderTextColor={palette.text3}
                style={[styles.input, { color: palette.text }]}
              />
            </InkBox>

            {error ? (
              <Text style={[styles.errorText, { color: palette.danger }]}>
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <InkBtn
              label={isEn ? 'Cancel' : '取消'}
              palette={palette}
              big
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <InkBtn
              label={
                editingEntry
                  ? isEn
                    ? 'Save changes'
                    : '保存修改'
                  : isEn
                    ? isDeposit
                      ? 'Drop in'
                      : 'Withdraw'
                    : isDeposit
                      ? '放进罐里'
                      : '确认取出'
              }
              palette={palette}
              big
              accent={isDeposit}
              danger={!isDeposit}
              onPress={handleSave}
              style={{ flex: 1.4 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25,25,24,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    paddingTop: 10,
  },
  handleWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
    opacity: 0.45,
  },
  title: {
    fontSize: 21,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  body: {
    paddingHorizontal: 22,
    paddingBottom: 16,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: {
    gap: 10,
    paddingVertical: 3,
  },
  amountHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceHint: {
    fontSize: 12,
    marginTop: 14,
    marginBottom: 8,
  },
  amountInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 28,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  quickChipInner: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickChipText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  dateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateQuickBtns: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 14,
    marginBottom: 8,
  },
  dateLink: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  errorText: {
    fontSize: 13,
    marginTop: 10,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    paddingHorizontal: 22,
  },
});
