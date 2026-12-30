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
import { SERIF_FONT, type ThemePalette } from '../theme/tokens';
import {
  buildInkBrushPath,
  buildInkDiscPath,
  buildInkLoopPath,
  buildInkRingPath,
  buildInkRulePath,
  buildInkUnderPath,
  hashSeed,
} from './inkPath';
import { useInkPulse, useStepValue } from './InkMotion';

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
 * 手绘纸墨容器：一块轻微错位的底色 + 一圈手绘墨线，不再画呆板的机器圆角矩形。
 */
export function InkBox({
  children,
  fill,
  line,
  strokeWidth = 1.65,
  radius = 15,
  seed = 1,
  bow = 1.35,
  shiftX = 2.2,
  shiftY = 2.5,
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
      {w > 4 && h > 4 && (
        <Svg
          pointerEvents="none"
          width={w + 8}
          height={h + 8}
          viewBox={`-3 -3 ${w + 8} ${h + 8}`}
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
                  d={buildInkDiscPath(Math.min(w, h), seed, bow)}
                  fill="none"
                  stroke={line}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
            </>
          ) : (
            <>
              {fill ? (
                <Path
                  d={buildInkRingPath(w, h, radius, seed + 11, bow, 1.5)}
                  fill={fill}
                  transform={`translate(${shiftX}, ${shiftY})`}
                />
              ) : null}
              {line ? (
                <Path
                  d={buildInkRingPath(w, h, radius, seed, bow, 1.5)}
                  fill="none"
                  stroke={line}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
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

/** 一道手画的细分割线 */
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
      style={[{ height: 6, justifyContent: 'center' }, style]}
    >
      {w > 8 && (
        <Svg width={w} height={6} viewBox={`0 0 ${w} 6`}>
          <Path
            d={buildInkRulePath(w, seed)}
            fill="none"
            stroke={color}
            strokeWidth={1.15}
            strokeLinecap="round"
            opacity={0.75}
          />
        </Svg>
      )}
    </View>
  );
}

/** 分区小标：字小、色淡，一道手画的细线延伸到右边（对齐 family-menu 的 Sec） */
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

/** 标签底下一笔赤陶手绘短线：切过来时分 3 格画出来 */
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
  if (frac <= 0.05) return <View style={{ height: 6 }} />;
  const drawW = Math.max(8, Math.round(width * frac));
  return (
    <Svg width={width} height={6} viewBox={`0 0 ${width} 6`}>
      <Path
        d={buildInkUnderPath(drawW, seed)}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** 手绘按钮：按下时墨线跟着微颤 3 帧（InkPulse） */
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
  const { pulseFrame, triggerPulse } = useInkPulse();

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
  const seed = hashSeed(label) + pulseFrame * 17;

  return (
    <Pressable
      onPressIn={() => {
        if (!disabled) triggerPulse();
      }}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={({ pressed }) => [
        style,
        {
          transform: [{ scale: pressed ? 0.965 : 1 }],
          opacity: disabled ? 0.6 : 1,
        },
      ]}
    >
      <InkBox
        kind={isBrush ? 'brush' : 'box'}
        fill={fill}
        line={isBrush || disabled ? undefined : danger ? palette.danger : palette.text}
        strokeWidth={big ? 1.8 : 1.5}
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
            letterSpacing: big ? 0.4 : 0.1,
          }}
        >
          {label}
        </Text>
      </InkBox>
    </Pressable>
  );
}

/** 纸片标签：选中时外面用赤陶橙笔画一圈，点按微颤 3 帧 */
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
  const { pulseFrame, triggerPulse } = useInkPulse();
  const seed = hashSeed(label) + pulseFrame * 13;

  return (
    <Pressable
      onPressIn={triggerPulse}
      onPress={onPress}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) {
          setSize({ w: width, h: height });
        }
      }}
      style={({ pressed }) => [
        styles.chipWrap,
        { transform: [{ scale: pressed ? 0.955 : 1 }] },
      ]}
    >
      <InkBox
        fill={palette.soft}
        radius={16}
        seed={seed}
        shiftX={0}
        shiftY={0}
        bow={1.3}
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
      {on && size.w > 4 && size.h > 4 && (
        <Svg
          pointerEvents="none"
          width={size.w + 8}
          height={size.h + 8}
          viewBox={`-4 -4 ${size.w + 8} ${size.h + 8}`}
          style={styles.chipLoop}
        >
          <Path
            d={buildInkLoopPath(size.w, size.h, seed + 5)}
            fill="none"
            stroke={palette.accent}
            strokeWidth={2.15}
            strokeLinecap="round"
          />
        </Svg>
      )}
    </Pressable>
  );
}

/** 罐子印记圆徽：一块大地色颜料 + 微微错位的墨线圈 + 居中暖米衬线字 */
export function InkGlyphDisc({
  glyph,
  color,
  palette,
  size = 44,
}: {
  glyph: string;
  color: string;
  palette: ThemePalette;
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
        strokeWidth={Math.max(1.4, size * 0.045)}
        bow={size * 0.04}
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
            fontFamily: SERIF_FONT,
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

/** 手绘进度条：初次出现或存入变动时，分 4 拍一笔笔刷到目标进度（StepTo） */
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
      style={{ height: height + 4, justifyContent: 'center' }}
    >
      {w > 10 && (
        <Svg width={w} height={height + 4} viewBox={`0 0 ${w} ${height + 4}`}>
          <Path
            d={buildInkRingPath(w, height + 2, height / 2, seed + 2, 0.7, 1)}
            fill={palette.surface2}
          />
          {fillW >= 6 && (
            <Path
              d={buildInkBrushPath(Math.max(14, fillW), height, seed)}
              fill={color}
              transform="translate(0, 1.5)"
            />
          )}
          <Path
            d={buildInkRingPath(w, height + 2, height / 2, seed, 0.65, 1)}
            fill="none"
            stroke={palette.pen}
            strokeWidth={1.1}
            opacity={0.7}
          />
        </Svg>
      )}
    </View>
  );
}

/** 手绘说话气泡：尾巴指着窗前的存钱罐 */
export function InkSayBubble({
  text,
  palette,
  seed = 3,
}: {
  text: string;
  palette: ThemePalette;
  seed?: number;
}) {
  return (
    <View style={styles.bubbleOuter}>
      <Svg
        width={18}
        height={11}
        viewBox="0 0 18 11"
        style={styles.bubbleTail}
      >
        <Path
          d="M2 11 Q8 5 14 1 Q12 7 15 11"
          fill={palette.bg}
          stroke={palette.text}
          strokeWidth={1.55}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <InkBox
        fill={palette.bg}
        line={palette.text}
        strokeWidth={1.55}
        radius={14}
        seed={seed + text.length}
        shiftX={0}
        shiftY={0}
        bow={1.2}
        contentStyle={styles.bubbleInner}
      >
        <Text
          style={{
            fontFamily: SERIF_FONT,
            fontSize: 14,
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
    top: -3,
    left: -3,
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
    letterSpacing: 1.1,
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
    top: -4,
    left: -4,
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
