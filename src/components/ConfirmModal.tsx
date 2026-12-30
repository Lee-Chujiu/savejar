import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SERIF_FONT, type ThemePalette } from '../theme/tokens';
import { InkBox, InkBtn } from '../ink/InkPrimitives';

interface ConfirmModalProps {
  visible: boolean;
  palette: ThemePalette;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  palette,
  title,
  message,
  confirmLabel = '确定',
  cancelLabel = '再想想',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <InkBox
          fill={palette.sheet}
          line={palette.text}
          strokeWidth={1.8}
          radius={18}
          seed={19}
          shiftX={2.5}
          shiftY={3}
          style={styles.cardWrap}
          contentStyle={styles.card}
        >
          <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.message, { color: palette.text2 }]}>
            {message}
          </Text>
          <View style={styles.actions}>
            <InkBtn
              label={cancelLabel}
              palette={palette}
              onPress={onCancel}
              small
              style={{ flex: 1 }}
            />
            <InkBtn
              label={confirmLabel}
              palette={palette}
              onPress={onConfirm}
              primary={!destructive}
              danger={destructive}
              small
              style={{ flex: 1 }}
            />
          </View>
        </InkBox>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25,25,24,0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 360,
  },
  card: {
    padding: 22,
  },
  title: {
    fontFamily: SERIF_FONT,
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
});
