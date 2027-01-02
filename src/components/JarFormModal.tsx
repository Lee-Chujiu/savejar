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
import type { AppLanguage, SavingsJar } from '../types/savings';
import {
  getFontFamily,
  JAR_COLOR_PRESETS,
  JAR_GLYPH_PRESETS,
  type ThemePalette,
} from '../theme/tokens';
import {
  addMonthsToDateString,
  getTodayDateString,
  isValidDateString,
} from '../domain/format';
import {
  InkBox,
  InkBtn,
  InkChip,
  InkGlyphDisc,
  InkHair,
} from '../ink/InkPrimitives';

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
  lang?: AppLanguage;
  currencySymbol: string;
  editingJar?: SavingsJar | null;
  onClose: () => void;
  onSubmit: (values: JarFormValues) => void;
}

const DEADLINE_PRESETS_ZH = [
  { label: '1个月后', months: 1 },
  { label: '3个月后', months: 3 },
  { label: '半年后', months: 6 },
  { label: '1年后', months: 12 },
];

const DEADLINE_PRESETS_EN = [
  { label: '1 mo', months: 1 },
  { label: '3 mos', months: 3 },
  { label: '6 mos', months: 6 },
  { label: '1 yr', months: 12 },
];

const EN_GLYPH_PRESETS = ['R', 'T', 'L', 'H', 'C', 'S', 'G', 'P', 'F', 'B', 'M', 'D', 'W', 'A', 'K', 'J'];

export function JarFormModal({
  visible,
  palette,
  lang = 'zh',
  currencySymbol,
  editingJar,
  onClose,
  onSubmit,
}: JarFormModalProps) {
  const isEn = lang === 'en';
  const displayFont = getFontFamily(lang, 'display');
  const glyphPresets = isEn ? EN_GLYPH_PRESETS : JAR_GLYPH_PRESETS;
  const deadlinePresets = isEn ? DEADLINE_PRESETS_EN : DEADLINE_PRESETS_ZH;
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(JAR_GLYPH_PRESETS[0]);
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
      setIcon(glyphPresets[0]);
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
      setError(isEn ? 'Please name your savings jar' : '先给这只存钱罐起个名字吧');
      return;
    }
    const target = Number(targetAmountText.replace(/,/g, ''));
    if (!Number.isFinite(target) || target <= 0) {
      setError(isEn ? 'Target amount must be greater than 0' : '目标金额需要大于 0');
      return;
    }
    let initialAmount: number | undefined;
    if (!editingJar && initialAmountText.trim()) {
      const parsedInitial = Number(initialAmountText.replace(/,/g, ''));
      if (!Number.isFinite(parsedInitial) || parsedInitial < 0) {
        setError(isEn ? 'Invalid starting balance' : '初始存入金额格式不对');
        return;
      }
      if (parsedInitial > 0) initialAmount = parsedInitial;
    }
    const trimmedDate = targetDate.trim();
    if (trimmedDate && !isValidDateString(trimmedDate)) {
      setError(
        isEn
          ? 'Date must be YYYY-MM-DD (e.g. 2027-06-30)'
          : '日期格式应为 YYYY-MM-DD（如 2027-06-30）'
      );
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
            { backgroundColor: palette.bg, borderColor: palette.text },
          ]}
        >
          <View style={styles.handleWrap}>
            <View
              style={[styles.handle, { backgroundColor: palette.pen }]}
            />
          </View>
          <Text
            style={[
              styles.title,
              { color: palette.text, fontFamily: displayFont },
            ]}
          >
            {isEn
              ? editingJar
                ? 'Edit jar'
                : 'New savings jar'
              : editingJar
                ? '改一改这只罐子'
                : '摆一只新的存钱罐'}
          </Text>
          <InkHair color={palette.line} seed={4} style={{ marginHorizontal: 22 }} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formBody}
          >
            <View style={styles.previewRow}>
              <InkGlyphDisc
                glyph={icon}
                color={color}
                palette={palette}
                lang={lang}
                size={54}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.previewName,
                    { color: palette.text, fontFamily: displayFont },
                  ]}
                >
                  {name.trim() || (isEn ? 'Name your wish jar' : '给心愿起个名字')}
                </Text>
                <Text style={[styles.previewSub, { color: palette.text2 }]}>
                  {isEn
                    ? 'Pick an earthy pigment and stamp letter'
                    : '挑一个顺眼的大地色和单字印记'}
                </Text>
              </View>
            </View>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? 'Pigment' : '颜料色'}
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
                        borderColor: selected ? palette.text : 'transparent',
                      },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: c }]} />
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? 'Stamp letter' : '罐身印字'}
            </Text>
            <View style={styles.glyphGrid}>
              {glyphPresets.map((g) => {
                const selected = icon === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => setIcon(g)}
                    style={({ pressed }) => ({
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    })}
                  >
                    <InkBox
                      kind="disc"
                      fill={selected ? color : palette.soft}
                      line={selected ? palette.text : undefined}
                      strokeWidth={1.7}
                      seed={g.charCodeAt(0)}
                      shiftX={selected ? 1.5 : 0}
                      shiftY={selected ? 1.5 : 0}
                      style={styles.glyphBtn}
                      contentStyle={styles.glyphInner}
                    >
                      <Text
                        style={{
                          fontFamily: displayFont,
                          fontSize: 16,
                          color: selected ? palette.onCta : palette.text,
                          fontWeight: '600',
                        }}
                      >
                        {g}
                      </Text>
                    </InkBox>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? 'Jar name *' : '存钱罐叫什么 *'}
            </Text>
            <InkBox
              fill={palette.surface}
              line={palette.pen}
              strokeWidth={1.5}
              radius={12}
              seed={12}
              shiftX={0}
              shiftY={0}
            >
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={
                  isEn
                    ? 'e.g. Rainy Day Fund, Kyoto Trip, New Laptop'
                    : '比如：应急备用金、秋日远行、换新电脑'
                }
                placeholderTextColor={palette.text3}
                style={[styles.input, { color: palette.text }]}
              />
            </InkBox>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? `Target amount (${currencySymbol}) *` : `想攒多少 (${currencySymbol}) *`}
            </Text>
            <InkBox
              fill={palette.surface}
              line={palette.pen}
              strokeWidth={1.5}
              radius={12}
              seed={15}
              shiftX={0}
              shiftY={0}
            >
              <TextInput
                value={targetAmountText}
                onChangeText={setTargetAmountText}
                keyboardType="decimal-pad"
                placeholder={isEn ? 'e.g. 2500' : '例如 10000'}
                placeholderTextColor={palette.text3}
                style={[styles.input, { color: palette.text }]}
              />
            </InkBox>

            {!editingJar && (
              <>
                <Text style={[styles.label, { color: palette.text2 }]}>
                  {isEn
                    ? `Starting balance (${currencySymbol}) (optional)`
                    : `手头已经有了多少 (${currencySymbol})（可选）`}
                </Text>
                <InkBox
                  fill={palette.surface}
                  line={palette.pen}
                  strokeWidth={1.5}
                  radius={12}
                  seed={18}
                  shiftX={0}
                  shiftY={0}
                >
                  <TextInput
                    value={initialAmountText}
                    onChangeText={setInitialAmountText}
                    keyboardType="decimal-pad"
                    placeholder={
                      isEn
                        ? 'Recorded as your first deposit automatically'
                        : '填了会顺手记为第一笔「初始存入」'
                    }
                    placeholderTextColor={palette.text3}
                    style={[styles.input, { color: palette.text }]}
                  />
                </InkBox>
              </>
            )}

            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: palette.text2 }]}>
                {isEn ? 'Target date (optional)' : '预计什么时候攒够（可选）'}
              </Text>
              {targetDate ? (
                <Pressable onPress={() => setTargetDate('')}>
                  <Text style={[styles.clearLink, { color: palette.text2 }]}>
                    {isEn ? 'Clear' : '清空日期'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.presetRow}>
              {deadlinePresets.map((p) => {
                const candidate = addMonthsToDateString(
                  getTodayDateString(),
                  p.months
                );
                return (
                  <InkChip
                    key={p.label}
                    label={p.label}
                    on={targetDate === candidate}
                    palette={palette}
                    onPress={() => setTargetDate(candidate)}
                  />
                );
              })}
            </View>
            <InkBox
              fill={palette.surface}
              line={palette.pen}
              strokeWidth={1.5}
              radius={12}
              seed={21}
              shiftX={0}
              shiftY={0}
            >
              <TextInput
                value={targetDate}
                onChangeText={setTargetDate}
                placeholder={
                  isEn
                    ? 'YYYY-MM-DD (calculates daily saving pace)'
                    : 'YYYY-MM-DD（填好会自动算每天该放多少）'
                }
                placeholderTextColor={palette.text3}
                style={[styles.input, { color: palette.text }]}
              />
            </InkBox>

            <Text style={[styles.label, { color: palette.text2 }]}>
              {isEn ? 'Note to self (optional)' : '写一句给自己的话（可选）'}
            </Text>
            <InkBox
              fill={palette.surface}
              line={palette.pen}
              strokeWidth={1.5}
              radius={12}
              seed={25}
              shiftX={0}
              shiftY={0}
            >
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={
                  isEn
                    ? 'e.g. Save first, buy calmly without debt'
                    : '比如：攒够再买，拆箱才踏实'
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
                isEn
                  ? editingJar
                    ? 'Save changes'
                    : 'Create jar'
                  : editingJar
                    ? '保存修改'
                    : '摆上桌面'
              }
              palette={palette}
              big
              accent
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
  formBody: {
    paddingHorizontal: 22,
    paddingBottom: 16,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 12,
    marginBottom: 4,
  },
  previewName: {
    fontSize: 18,
    fontWeight: '600',
  },
  previewSub: {
    fontSize: 12,
    marginTop: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 14,
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearLink: {
    fontSize: 12,
    marginTop: 14,
    marginBottom: 8,
    textDecorationLine: 'underline',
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
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 999,
  },
  glyphGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  glyphBtn: {
    width: 38,
    height: 38,
  },
  glyphInner: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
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
