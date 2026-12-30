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
import type { SavingsJar } from '../types/savings';
import {
  JAR_COLOR_PRESETS,
  JAR_ICON_PRESETS,
  type ThemePalette,
} from '../theme/tokens';
import {
  addMonthsToDateString,
  getTodayDateString,
  isValidDateString,
} from '../domain/format';

export interface JarFormValues {
  name: string;
  icon: string;
  color: string;
  targetAmount: number;
  initialAmount?: number;
  targetDate?: string;
  note?: string;
}

interface JarFormModalProps {
  visible: boolean;
  palette: ThemePalette;
  currencySymbol: string;
  editingJar?: SavingsJar | null;
  onClose: () => void;
  onSubmit: (values: JarFormValues) => void;
}

const DEADLINE_PRESETS = [
  { label: '1个月', months: 1 },
  { label: '3个月', months: 3 },
  { label: '半年', months: 6 },
  { label: '1年', months: 12 },
];

export function JarFormModal({
  visible,
  palette,
  currencySymbol,
  editingJar,
  onClose,
  onSubmit,
}: JarFormModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(JAR_ICON_PRESETS[0]);
  const [color, setColor] = useState(JAR_COLOR_PRESETS[0]);
  const [targetAmountText, setTargetAmountText] = useState('');
  const [initialAmountText, setInitialAmountText] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (editingJar) {
      setName(editingJar.name);
      setIcon(editingJar.icon);
      setColor(editingJar.color);
      setTargetAmountText(String(editingJar.targetAmount));
      setInitialAmountText('');
      setTargetDate(editingJar.targetDate ?? '');
      setNote(editingJar.note ?? '');
    } else {
      setName('');
      setIcon(JAR_ICON_PRESETS[0]);
      setColor(JAR_COLOR_PRESETS[0]);
      setTargetAmountText('');
      setInitialAmountText('');
      setTargetDate('');
      setNote('');
    }
    setError('');
  }, [visible, editingJar]);

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('请填写存钱罐名称');
      return;
    }
    const target = Number(targetAmountText.replace(/,/g, ''));
    if (!Number.isFinite(target) || target <= 0) {
      setError('请填写大于 0 的目标金额');
      return;
    }
    let initialAmount: number | undefined;
    if (!editingJar && initialAmountText.trim()) {
      const parsedInitial = Number(initialAmountText.replace(/,/g, ''));
      if (!Number.isFinite(parsedInitial) || parsedInitial < 0) {
        setError('初始存入金额格式不正确');
        return;
      }
      if (parsedInitial > 0) initialAmount = parsedInitial;
    }
    const trimmedDate = targetDate.trim();
    if (trimmedDate && !isValidDateString(trimmedDate)) {
      setError('目标日期格式应为 YYYY-MM-DD（例如 2027-06-30）');
      return;
    }

    onSubmit({
      name: trimmedName,
      icon,
      color,
      targetAmount: target,
      initialAmount,
      targetDate: trimmedDate || undefined,
      note: note.trim() || undefined,
    });
  };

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
              {editingJar ? '编辑存钱罐' : '新建目标存钱罐'}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formBody}
          >
            <Text style={[styles.label, { color: palette.textSecondary }]}>
              图标
            </Text>
            <View style={styles.iconGrid}>
              {JAR_ICON_PRESETS.map((emoji) => {
                const selected = icon === emoji;
                return (
                  <Pressable
                    key={emoji}
                    onPress={() => setIcon(emoji)}
                    style={[
                      styles.iconChip,
                      {
                        backgroundColor: selected
                          ? `${color}22`
                          : palette.surfaceMuted,
                        borderColor: selected ? color : 'transparent',
                      },
                    ]}
                  >
                    <Text style={styles.iconEmoji}>{emoji}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: palette.textSecondary }]}>
              主题色
            </Text>
            <View style={styles.colorRow}>
              {JAR_COLOR_PRESETS.map((c) => {
                const selected = color === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    style={[
                      styles.colorDotWrap,
                      {
                        borderColor: selected ? c : 'transparent',
                      },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: c }]} />
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: palette.textSecondary }]}>
              存钱罐名称 *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="例如：应急备用金、日本旅行、换新手机"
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
              目标金额 ({currencySymbol}) *
            </Text>
            <TextInput
              value={targetAmountText}
              onChangeText={setTargetAmountText}
              keyboardType="decimal-pad"
              placeholder="例如：10000"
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

            {!editingJar && (
              <>
                <Text style={[styles.label, { color: palette.textSecondary }]}>
                  初始已有金额 ({currencySymbol})（可选）
                </Text>
                <TextInput
                  value={initialAmountText}
                  onChangeText={setInitialAmountText}
                  keyboardType="decimal-pad"
                  placeholder="0（会自动记为第一笔初始存入）"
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
              </>
            )}

            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                预计达成日期（可选）
              </Text>
              {targetDate ? (
                <Pressable onPress={() => setTargetDate('')}>
                  <Text style={[styles.clearLink, { color: palette.textMuted }]}>
                    清除日期
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.presetRow}>
              {DEADLINE_PRESETS.map((p) => (
                <Pressable
                  key={p.label}
                  onPress={() =>
                    setTargetDate(
                      addMonthsToDateString(getTodayDateString(), p.months)
                    )
                  }
                  style={[
                    styles.presetChip,
                    { backgroundColor: palette.surfaceMuted },
                  ]}
                >
                  <Text style={[styles.presetText, { color: palette.text }]}>
                    {p.label}后
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="YYYY-MM-DD（设置后自动计算每日建议攒钱额）"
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
              心愿备注（可选）
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="写一句鼓励自己的话或资金用途..."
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
              style={[styles.submitBtn, { backgroundColor: color }]}
            >
              <Text style={styles.submitText}>
                {editingJar ? '保存修改' : '创建存钱罐'}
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
  formBody: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearLink: {
    fontSize: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconChip: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 20,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  colorDotWrap: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 999,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  presetText: {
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
