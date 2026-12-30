import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ThemePalette } from '../theme/tokens';

/**
 * 低帧率手绘节拍器（对齐 family-menu 的 InkFrames / ReelClock，约 6 fps）
 * 只驱动局部 SVG 重绘，营造纸上手翻画本的呼吸感。
 */
export function useInkClock(intervalMs = 165, active = true): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setTick((t) => (t + 1) % 10000);
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, active]);

  return tick;
}

/**
 * 按下微颤 3 帧（对齐 family-menu 的 InkPulse）：
 * 轻点按钮或卡片时，手绘墨线重新落笔 3 拍再落定，有明显的纸笔手感。
 */
export function useInkPulse(): {
  pulseFrame: number;
  triggerPulse: () => void;
} {
  const [pulseFrame, setPulseFrame] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const triggerPulse = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    let step = 1;
    setPulseFrame(1);
    timerRef.current = setInterval(() => {
      step += 1;
      if (step > 3) {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        setPulseFrame(0);
      } else {
        setPulseFrame(step);
      }
    }, 105);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return { pulseFrame, triggerPulse };
}

/**
 * 分步画过去（对齐 family-menu 的 StepTo）：
 * 进度条和选中红线变化时，分几格一笔一笔画到目标值。
 */
export function useStepValue(
  target: number,
  steps = 4,
  initialFrom?: number
): number {
  const [value, setValue] = useState(initialFrom ?? target);
  const currentRef = useRef(initialFrom ?? target);

  useEffect(() => {
    if (Math.abs(currentRef.current - target) < 0.002) {
      currentRef.current = target;
      setValue(target);
      return;
    }
    const start = currentRef.current;
    let k = 0;
    const id = setInterval(() => {
      k += 1;
      const next =
        k >= steps ? target : start + ((target - start) * k) / steps;
      currentRef.current = next;
      setValue(next);
      if (k >= steps) {
        clearInterval(id);
      }
    }, 68);
    return () => clearInterval(id);
  }, [target, steps]);

  return value;
}

/**
 * 切页时的轻柔纸面淡入与微幅上移（220ms easeOutCubic，对齐 family-menu PaperPage）
 */
export function PageFadeSlide({
  pageKey,
  children,
}: {
  pageKey: string;
  children: React.ReactNode;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    opacity.setValue(0.15);
    translateY.setValue(10);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [pageKey, opacity, translateY]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity,
        transform: [{ translateY }],
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * 存入成功时的手绘投币欢庆动画：几枚暖陶/暖赭硬币伴着墨线星芒轻轻落进画面
 */
export function CoinDropOverlay({
  burstId,
  palette,
}: {
  burstId: number;
  palette: ThemePalette;
}) {
  const [visible, setVisible] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (burstId <= 0) return;
    setVisible(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 860,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
    });
  }, [burstId, progress]);

  if (!visible) return null;

  const coins = [
    { left: '34%', dx: -24, peak: -26, drop: 110, color: palette.cta, delay: 0 },
    { left: '48%', dx: 6, peak: -42, drop: 132, color: '#B88A44', delay: 0.08 },
    { left: '61%', dx: 26, peak: -18, drop: 105, color: palette.accent, delay: 0.14 },
  ];

  return (
    <View pointerEvents="none" style={styles.burstLayer}>
      {coins.map((c, idx) => {
        const translateY = progress.interpolate({
          inputRange: [0, 0.25, 1],
          outputRange: [0, c.peak, c.drop],
        });
        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, c.dx],
        });
        const opacity = progress.interpolate({
          inputRange: [0, 0.12, 0.72, 1],
          outputRange: [0, 1, 1, 0],
        });
        const scale = progress.interpolate({
          inputRange: [0, 0.2, 0.8, 1],
          outputRange: [0.6, 1.12, 0.96, 0.7],
        });

        return (
          <Animated.View
            key={idx}
            style={[
              styles.coinNode,
              {
                left: c.left as `${number}%`,
                opacity,
                transform: [{ translateX }, { translateY }, { scale }],
              },
            ]}
          >
            <Svg width={36} height={36} viewBox="0 0 36 36">
              <Circle
                cx="19.5"
                cy="19.5"
                r="11.5"
                fill={c.color}
              />
              <Circle
                cx="18"
                cy="18"
                r="11.5"
                fill="none"
                stroke={palette.text}
                strokeWidth="2"
              />
              <Path
                d="M18 12.5 L18 23.5 M14.5 16.5 L21.5 16.5 M14.5 19.5 L21.5 19.5"
                stroke={palette.onCta}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              {/* 几笔小星芒 */}
              <Path
                d="M5 9 L9 11 M28 7 L31 5 M30 28 L33 30"
                stroke={palette.accent}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  burstLayer: {
    position: 'absolute',
    top: 120,
    left: 0,
    right: 0,
    height: 220,
    zIndex: 90,
  },
  coinNode: {
    position: 'absolute',
    top: 0,
  },
});
