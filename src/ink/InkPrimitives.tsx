import React, { useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getFontFamily, type AppLanguage, type ThemePalette } from '../theme/tokens';
import {
  buildInkBoxBorderPath,
  buildInkBrushPath,
  buildInkDiscBorderPath,
  buildInkDiscPath,
  buildInkLoopPath,
  buildInkRingPath,
  buildInkRulePath,
  buildInkUnderPath,
  buildPenStrokePath,
  hashSeed,
} from './inkPath';
import { useStepValue } from './InkMotion';

interface InkBoxProps {
  children?: React.ReactNode;
  fill?: string;
  line?: string;
  strokeWidth?: number;
  radius?: number;
  seed?: number;
  bow?: number;
  shiftX?: number;
  shiftY?: number;
  kind?: 'box' | 'brush' | 'disc';
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * 静态变宽铅笔/墨水手绘容器：
 * 一块轻微错位的底色 + 一圈「粗细不均、右下吃墨重、左上轻、首尾交叠」的填充墨线。
 */
export function InkBox({
  children,
  fill,
  line,
  strokeWidth = 2.0,
  radius = 15,
  seed = 1,
  bow = 1.85,
  shiftX = 2.4,
  shiftY = 2.8,
  kind = 'box',
  style,
  contentStyle,
}: InkBoxProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) {
      setSize({ w: width, h: height });
    }
  };

  const w = size.w;
  const h = size.h;

  return (
    <View onLayout={onLayout} style={[styles.boxWrap, style]}>
      {w > 6 && h > 6 && (
        <Svg
          pointerEvents="none"
          width={w + 10}
          height={h + 10}
          viewBox={`-4 -4 ${w + 10} ${h + 10}`}
          style={styles.svgOverlay}
        >
          {kind === 'brush' && fill ? (
            <Path d={buildInkBrushPath(w, h, seed)} fill={fill} />
          ) : kind === 'disc' ? (
            <>
              {fill ? (
                <Path
                  d={buildInkDiscPath(Math.min(w, h), seed + 11, bow)}
                  fill={fill}
                  transform={`translate(${shiftX}, ${shiftY})`}
                />
              ) : null}
              {line ? (
                <Path
                  d={buildInkDiscBorderPath(
                    Math.min(w, h),
                    strokeWidth,
                    seed,
                    bow
                  )}
                  fill={line}
                />
              ) : null}
            </>
          ) : (
            <>
              {fill ? (
                <Path
                  d={buildInkRingPath(w, h, radius, seed + 11, bow, 2.5)}
                  fill={fill}
                  transform={`translate(${shiftX}, ${shiftY})`}
                />
              ) : null}
              {line ? (
                <Path
                  d={buildInkBoxBorderPath(
                    w,
                    h,
                    strokeWidth,
                    radius,
                    seed,
                    bow,
                    2.5
                  )}
                  fill={line}
                />
              ) : null}
            </>
          )}
        </Svg>
      )}
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

/** 变宽手绘铅笔细分割线（两头尖、中间略重、自然弯曲） */
export function InkHair({
  color,
  seed = 1,
  style,
}: {
  color: string;
  seed?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [w, setW] = useState(0);
  return (
    <View
      onLayout={(e) => {
        const nw = e.nativeEvent.layout.width;
        if (Math.abs(nw - w) > 2) setW(nw);
      }}
      style={[{ height: 7, justifyContent: 'center' }, style]}
    >
      {w > 12 && (
        <Svg width={w} height={7} viewBox={`0 0 ${w} 7`}>
          <Path d={buildInkRulePath(w, seed)} fill={color} opacity={0.78} />
        </Svg>
      )}
    </View>
  );
}

/** 分区小标：字小、色淡，一道变宽手画细线延伸到右边 */
export function InkSec({
  title,
  right,
  palette,
  seed = 3,
  style,
}: {
  title: string;
  right?: string;
  palette: ThemePalette;
  seed?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.secRow, style]}>
      <Text style={[styles.secTitle, { color: palette.text2 }]}>{title}</Text>
      <View style={{ flex: 1 }}>
        <InkHair color={palette.pen} seed={seed} />
      </View>
      {right ? (
        <Text style={[styles.secRight, { color: palette.text2 }]}>{right}</Text>
      ) : null}
    </View>
  );
}

/** 标签底下一笔赤陶变宽手绘短线 */
export function InkUnder({
  on,
  width = 28,
  color,
  seed = 2,
}: {
  on: boolean;
  width?: number;
  color: string;
  seed?: number;
}) {
  const frac = useStepValue(on ? 1 : 0, 3);
  if (frac <= 0.05) return <View style={{ height: 7 }} />;
  const drawW = Math.max(10, Math.round(width * frac));
  return (
    <Svg width={width} height={7} viewBox={`0 0 ${width} 7`}>
      <Path d={buildInkUnderPath(drawW, seed)} fill={color} />
    </Svg>
  );
}

/** 静态手绘按钮：不再抖动，保留柔和按压手感与变宽铅笔勾边 / 刷子底 */
export function InkBtn({
  label,
  palette,
  onPress,
  accent = false,
  primary = false,
  danger = false,
  small = false,
  big = false,
  disabled = false,
  style,
}: {
  label: string;
  palette: ThemePalette;
  onPress?: () => void;
  accent?: boolean;
  primary?: boolean;
  danger?: boolean;
  small?: boolean;
  big?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const fill = disabled
    ? palette.surface2
    : danger
      ? palette.dangerSoft
      : accent
        ? palette.cta
        : primary
          ? palette.btn
          : palette.soft;
  const fg = disabled
    ? palette.text2
    : danger
      ? palette.danger
      : accent
        ? palette.onCta
        : primary
          ? palette.btnInk
          : palette.text;
  const isBrush = !disabled && !danger && (accent || primary);
  const seed = hashSeed(label);

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={({ pressed }) => [
        style,
        {
          transform: [{ scale: pressed ? 0.97 : 1 }],
          opacity: disabled ? 0.6 : 1,
        },
      ]}
    >
      <InkBox
        kind={isBrush ? 'brush' : 'box'}
        fill={fill}
        line={
          isBrush || disabled ? undefined : danger ? palette.danger : palette.text
        }
        strokeWidth={big ? 2.1 : 1.75}
        radius={big ? 15 : 12}
        seed={seed}
        shiftX={1.6}
        shiftY={1.8}
        contentStyle={{
          paddingHorizontal: small ? 14 : big ? 22 : 18,
          paddingVertical: small ? 8 : big ? 14 : 11,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            color: fg,
            fontSize: big ? 15 : small ? 13 : 14,
            fontWeight: accent || primary ? '600' : '500',
            letterSpacing: big ? 0.3 : 0.1,
          }}
        >
          {label}
        </Text>
      </InkBox>
    </Pressable>
  );
}

/** 纸片标签：静态手绘，选中时外面用赤陶变宽笔圈一圈 */
export function InkChip({
  label,
  on,
  palette,
  onPress,
}: {
  label: string;
  on: boolean;
  palette: ThemePalette;
  onPress: () => void;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const seed = hashSeed(label);

  return (
    <Pressable
      onPress={onPress}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) {
          setSize({ w: width, h: height });
        }
      }}
      style={({ pressed }) => [
        styles.chipWrap,
        { transform: [{ scale: pressed ? 0.96 : 1 }] },
      ]}
    >
      <InkBox
        fill={palette.soft}
        radius={16}
        seed={seed}
        shiftX={0}
        shiftY={0}
        bow={1.4}
        contentStyle={styles.chipInner}
      >
        <Text
          style={{
            fontSize: 13,
            color: palette.text,
            fontWeight: on ? '600' : '400',
          }}
        >
          {label}
        </Text>
      </InkBox>
      {on && size.w > 6 && size.h > 6 && (
        <Svg
          pointerEvents="none"
          width={size.w + 10}
          height={size.h + 10}
          viewBox={`-5 -5 ${size.w + 10} ${size.h + 10}`}
          style={styles.chipLoop}
        >
          <Path d={buildInkLoopPath(size.w, size.h, seed + 5)} fill={palette.accent} />
        </Svg>
      )}
    </Pressable>
  );
}

/** 罐子印记圆徽：大地色颜料 + 变宽墨线圈 + 居中文字 */
export function InkGlyphDisc({
  glyph,
  color,
  palette,
  lang = 'zh',
  size = 44,
}: {
  glyph: string;
  color: string;
  palette: ThemePalette;
  lang?: AppLanguage;
  size?: number;
}) {
  const seed = hashSeed(glyph || '罐');
  const display = glyph.trim() || '罐';
  return (
    <View style={{ width: size, height: size }}>
      <InkBox
        kind="disc"
        fill={color}
        line={palette.text}
        strokeWidth={Math.max(1.75, size * 0.05)}
        bow={size * 0.045}
        shiftX={size * 0.04}
        shiftY={size * 0.05}
        seed={seed}
        style={{ width: size, height: size }}
        contentStyle={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: getFontFamily(lang, 'display'),
            fontSize: size * 0.44,
            color: palette.onCta,
            fontWeight: '600',
            lineHeight: size * 0.56,
          }}
        >
          {display}
        </Text>
      </InkBox>
    </View>
  );
}

/** 手绘进度条：底下一道变宽铅笔细轨 + 上面一刷子颜料分步画过去 */
export function InkProgressBar({
  progress,
  color,
  palette,
  height = 10,
  seed = 1,
}: {
  progress: number;
  color: string;
  palette: ThemePalette;
  height?: number;
  seed?: number;
}) {
  const [w, setW] = useState(0);
  const clamped = Math.max(0, Math.min(1, progress));
  const animatedProgress = useStepValue(clamped, 5, 0);
  const fillW = Math.round(w * animatedProgress);

  return (
    <View
      onLayout={(e) => {
        const nw = e.nativeEvent.layout.width;
        if (Math.abs(nw - w) > 1) setW(nw);
      }}
      style={{ height: height + 6, justifyContent: 'center' }}
    >
      {w > 12 && (
        <Svg width={w} height={height + 6} viewBox={`0 0 ${w} ${height + 6}`}>
          <Path
            d={buildInkRingPath(w, height + 3, height / 2, seed + 2, 0.9, 1.5)}
            fill={palette.surface2}
          />
          {fillW >= 6 && (
            <Path
              d={buildInkBrushPath(Math.max(16, fillW), height, seed)}
              fill={color}
              transform="translate(0, 2)"
            />
          )}
          <Path
            d={buildInkBoxBorderPath(
              w,
              height + 3,
              1.35,
              height / 2,
              seed,
              0.85,
              1.5
            )}
            fill={palette.pen}
            opacity={0.78}
          />
        </Svg>
      )}
    </View>
  );
}

/** 手绘说话气泡：变宽铅笔框 + 手写感对话尾巴 */
export function InkSayBubble({
  text,
  palette,
  lang = 'zh',
  seed = 3,
}: {
  text: string;
  palette: ThemePalette;
  lang?: AppLanguage;
  seed?: number;
}) {
  return (
    <View style={styles.bubbleOuter}>
      <Svg width={20} height={12} viewBox="0 0 20 12" style={styles.bubbleTail}>
        <Path
          d={buildPenStrokePath(
            [
              { x: 3, y: 11 },
              { x: 10, y: 5 },
              { x: 15, y: 1 },
            ],
            1.8,
            seed + 1
          )}
          fill={palette.text}
        />
        <Path
          d={buildPenStrokePath(
            [
              { x: 15, y: 1 },
              { x: 13.5, y: 7 },
              { x: 16, y: 11 },
            ],
            1.7,
            seed + 2
          )}
          fill={palette.text}
        />
      </Svg>
      <InkBox
        fill={palette.bg}
        line={palette.text}
        strokeWidth={1.85}
        radius={14}
        seed={seed + text.length}
        shiftX={0}
        shiftY={0}
        bow={1.6}
        contentStyle={styles.bubbleInner}
      >
        <Text
          style={{
            fontFamily: getFontFamily(lang, 'hand'),
            fontSize: lang === 'en' ? 16 : 14.5,
            lineHeight: 22,
            color: palette.text,
          }}
        >
          {text}
        </Text>
      </InkBox>
    </View>
  );
}

const styles = StyleSheet.create({
  boxWrap: {
    position: 'relative',
  },
  svgOverlay: {
    position: 'absolute',
    top: -4,
    left: -4,
  },
  secRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 26,
    marginBottom: 14,
  },
  secTitle: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.9,
  },
  secRight: {
    fontSize: 12,
  },
  chipWrap: {
    position: 'relative',
  },
  chipInner: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipLoop: {
    position: 'absolute',
    top: -5,
    left: -5,
  },
  bubbleOuter: {
    position: 'relative',
    paddingTop: 9,
  },
  bubbleTail: {
    position: 'absolute',
    top: 1,
    right: 68,
    zIndex: 2,
  },
  bubbleInner: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});
