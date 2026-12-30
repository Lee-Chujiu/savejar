import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export interface ToastState {
  message: string;
  tone?: 'success' | 'error' | 'info';
}

interface ToastBannerProps {
  toast: ToastState | null;
}

export function ToastBanner({ toast }: ToastBannerProps) {
  if (!toast) return null;

  const bg =
    toast.tone === 'error'
      ? '#991B1B'
      : toast.tone === 'info'
        ? '#1E293B'
        : '#14532D';

  return (
    <View style={styles.wrapper} pointerEvents="none">
      <View style={[styles.pill, { backgroundColor: bg }]}>
        <Text style={styles.text}>{toast.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 56,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    maxWidth: 420,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
