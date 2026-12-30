import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '../theme/tokens';
import { InkBox } from '../ink/InkPrimitives';

export interface ToastState {
  message: string;
  tone?: 'success' | 'error' | 'info';
}

interface ToastBannerProps {
  toast: ToastState | null;
  palette: ThemePalette;
}

export function ToastBanner({ toast, palette }: ToastBannerProps) {
  if (!toast) return null;

  const fill = toast.tone === 'error' ? palette.cta : palette.btn;
  const fg = toast.tone === 'error' ? palette.onCta : palette.btnInk;

  return (
    <View style={styles.wrapper} pointerEvents="none">
      <InkBox
        fill={fill}
        radius={15}
        seed={toast.message.length + 7}
        shiftX={0}
        shiftY={0}
        bow={1.8}
        contentStyle={styles.pill}
      >
        <Text style={[styles.text, { color: fg }]}>{toast.message}</Text>
      </InkBox>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 84,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    maxWidth: 380,
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
});
