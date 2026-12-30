import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
} from 'react-native-svg';
import { SERIF_FONT, type ThemePalette } from '../theme/tokens';
import {
  formatDeg,
  getSkyGlassColors,
  type SkyCity,
  type SkyDay,
  type SkyNow,
} from './skyTypes';
import { useInkClock } from '../ink/InkMotion';

interface SkyWindowSceneProps {
  palette: ThemePalette;
  city: SkyCity;
  now: SkyNow;
  today?: SkyDay;
  loading?: boolean;
  isPreviewOverride?: boolean;
  overallProgress: number; // 0..1 控制桌边玻璃罐的水位高低
  onOpenSheet: () => void;
}

/**
 * 书桌后面的那一扇手绘天气窗（致敬 family-menu/app/lib/sky/window.dart + scene.dart）
 * 左墙写城市与温度，右窗外按 6 fps 手绘节奏演播实时晴雨雪风与昼夜；
 * 窗台前摆着你的玻璃存钱罐，嫩芽随风轻摆、硬币不时落进罐里。
 */
export function SkyWindowScene({
  palette,
  city,
  now,
  today,
  loading,
  isPreviewOverride,
  overallProgress,
  onOpenSheet,
}: SkyWindowSceneProps) {
  const tick = useInkClock(165, true);
  const slow = Math.floor(tick / 2);

  const { kind, night } = now;
  const skyColors = getSkyGlassColors(kind, night, palette.isDark);

  // 打雷：约 4.5 秒一轮，闪一下再闪一小下（与 family-menu 节奏一致）
  const stormCycle = kind === 'storm' ? tick % 28 : -1;
  const isLightning = stormCycle === 7 || stormCycle === 10;
  const activeGlass = isLightning ? skyColors.lit : skyColors.glass;

  // 手绘微颤偏移（2 拍轻颤）
  const jx = (slow % 2 === 0 ? 0 : 0.45) * (kind === 'wind' || kind === 'storm' ? 1.8 : 0.8);
  const jy = slow % 3 === 0 ? 0.35 : -0.2;

  // 嫩芽摇曳角度（刮风或雷雨时摇得更欢）
  const swayAmp = kind === 'wind' || kind === 'storm' ? 11 : 4;
  const swayAngle = Math.sin(tick * (kind === 'wind' || kind === 'storm' ? 0.9 : 0.35)) * swayAmp;

  // 每 24 拍（约 4 秒）有一枚小硬币落进玻璃罐
  const coinCycle = tick % 24;
  const coinFalling = coinCycle < 6;
  const coinY = coinFalling ? 72 + coinCycle * 11 : 72;
  const coinSplash = coinCycle === 5 || coinCycle === 6;

  // 云朵漂移
  const cloudX1 = ((slow * 2.2) % 185) - 35;
  const cloudX2 = ((slow * 1.4 + 85) % 190) - 40;

  // 玻璃罐里的水位（随总进度 15% ~ 78% 变化）
  const levelFrac = 0.16 + Math.max(0, Math.min(1, overallProgress)) * 0.62;
  const waterTopY = Math.round(166 - levelFrac * 44);

  return (
    <Pressable
      onPress={onOpenSheet}
      style={({ pressed }) => [
        styles.wrap,
        { opacity: pressed ? 0.94 : 1 },
      ]}
      accessibilityLabel={`${city.name}，${now.name}，${Math.round(now.temp)}度，点击查看七天天气`}
    >
      {/* 左侧墙面：城市名、大衬线温度、天气名、今日温差 */}
      <View style={styles.wallLeft}>
        <View style={styles.cityRow}>
          <Text style={[styles.cityName, { color: palette.text2 }]}>
            {city.name}
          </Text>
          {isPreviewOverride && (
            <Text style={[styles.previewTag, { color: palette.accent }]}>
              试看
            </Text>
          )}
        </View>

        <Text style={[styles.degText, { color: palette.text }]}>
          {formatDeg(now.temp)}
        </Text>

        <View style={styles.condRow}>
          <Text style={[styles.condName, { color: palette.text }]}>
            {loading && !today ? '看窗外…' : now.name}
          </Text>
          <Ionicons
            name="chevron-down"
            size={14}
            color={palette.text2}
          />
        </View>

        {today ? (
          <Text style={[styles.rangeText, { color: palette.text2 }]}>
            {formatDeg(today.lo)} 到 {formatDeg(today.hi)}
          </Text>
        ) : (
          <Text style={[styles.rangeText, { color: palette.text3 }]}>
            点这里换城市
          </Text>
        )}
      </View>

      {/* 右侧：手绘木框天气窗 + 窗前书桌上的玻璃存钱罐 */}
      <View style={styles.windowWrap}>
        <Svg width={218} height={186} viewBox="0 0 220 188">
          <Defs>
            <ClipPath id="windowGlassClip">
              <Path d="M18 14 Q112 10 202 15 Q204 72 201 126 Q112 128 19 125 Q16 70 18 14 Z" />
            </ClipPath>
          </Defs>

          {/* 窗框外的淡纸影（错位套色感） */}
          <Path
            d="M21 17 Q115 13 205 18 Q207 75 204 129 Q115 131 22 128 Q19 73 21 17 Z"
            fill={palette.wash}
          />

          {/* 窗玻璃底色 */}
          <Path
            d="M18 14 Q112 10 202 15 Q204 72 201 126 Q112 128 19 125 Q16 70 18 14 Z"
            fill={activeGlass}
          />

          {/* 窗外天气动画层（裁切在玻璃内） */}
          <G clipPath="url(#windowGlassClip)">
            {/* 晴天或很热：白天画暖阳，夜里画弯月与眨眼星星 */}
            {(kind === 'sun' || kind === 'hot' || kind === 'cloud') && !night && (
              <G transform={`translate(${162 + jx}, ${38 + jy})`}>
                <Circle
                  cx="0"
                  cy="0"
                  r={kind === 'hot' ? 16 : 13}
                  fill={kind === 'hot' ? palette.cta : palette.accent}
                  opacity={kind === 'cloud' ? 0.72 : 0.92}
                />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                  const rad = ((deg + (slow % 4) * 6) * Math.PI) / 180;
                  const r1 = kind === 'hot' ? 20 : 17;
                  const r2 = r1 + (idx % 2 === 0 ? 6 : 4);
                  return (
                    <Line
                      key={deg}
                      x1={Math.cos(rad) * r1}
                      y1={Math.sin(rad) * r1}
                      x2={Math.cos(rad) * r2}
                      y2={Math.sin(rad) * r2}
                      stroke={kind === 'hot' ? palette.cta : palette.accent}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                  );
                })}
              </G>
            )}

            {/* 夜晚：手绘弯月 + 眨眼小星 */}
            {night && (
              <G>
                {(kind === 'sun' || kind === 'cloud' || kind === 'wind') && (
                  <Path
                    d="M164 26 C154 29 151 42 159 49 C166 55 177 52 180 44 C172 47 164 43 163 35 C162 31 163 28 164 26 Z"
                    fill={palette.accent}
                    stroke={skyColors.skyInk}
                    strokeWidth="1.4"
                  />
                )}
                {[
                  { x: 42, y: 32, p: 0 },
                  { x: 76, y: 46, p: 1 },
                  { x: 118, y: 28, p: 2 },
                  { x: 140, y: 54, p: 1 },
                  { x: 60, y: 74, p: 0 },
                ].map((s, i) => {
                  const bright = (slow + s.p) % 3 !== 0;
                  return (
                    <Path
                      key={i}
                      d={`M${s.x - 3} ${s.y} L${s.x + 3} ${s.y} M${s.x} ${s.y - 3} L${s.x} ${s.y + 3}`}
                      stroke={skyColors.skyInk}
                      strokeWidth={bright ? 1.6 : 1}
                      opacity={bright ? 0.9 : 0.35}
                      strokeLinecap="round"
                    />
                  );
                })}
              </G>
            )}

            {/* 很热：微微波动的热浪线 */}
            {kind === 'hot' && (
              <G opacity={0.55}>
                {[0, 1, 2].map((i) => {
                  const yOff = 54 + i * 22;
                  const wave = (tick + i) % 2 === 0 ? 4 : -4;
                  return (
                    <Path
                      key={i}
                      d={`M32 ${yOff} Q68 ${yOff + wave} 104 ${yOff} T176 ${yOff}`}
                      fill="none"
                      stroke={palette.cta}
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  );
                })}
              </G>
            )}

            {/* 云朵（多云、阴天、雨雪雷都飘手绘云） */}
            {(kind === 'cloud' ||
              kind === 'gray' ||
              kind === 'drizzle' ||
              kind === 'rain' ||
              kind === 'storm' ||
              kind === 'snow' ||
              kind === 'sun') && (
              <G>
                <Path
                  d={`M${cloudX1} 54 C${cloudX1 + 4} 40 ${cloudX1 + 22} 38 ${cloudX1 + 28} 44 C${cloudX1 + 36} 36 ${cloudX1 + 56} 40 ${cloudX1 + 56} 52 C${cloudX1 + 64} 54 ${cloudX1 + 62} 65 ${cloudX1 + 52} 65 L${cloudX1 + 8} 65 C${cloudX1 - 2} 65 ${cloudX1 - 4} 56 ${cloudX1} 54 Z`}
                  fill={kind === 'gray' || kind === 'rain' || kind === 'storm' ? skyColors.cloudShade : skyColors.cloudFill}
                  stroke={skyColors.skyInk}
                  strokeWidth="1.5"
                  opacity={kind === 'sun' ? 0.72 : 0.94}
                />
                {kind !== 'sun' && (
                  <Path
                    d={`M${cloudX2} 40 C${cloudX2 + 4} 28 ${cloudX2 + 24} 26 ${cloudX2 + 32} 33 C${cloudX2 + 40} 26 ${cloudX2 + 58} 30 ${cloudX2 + 58} 41 C${cloudX2 + 65} 43 ${cloudX2 + 62} 52 ${cloudX2 + 52} 52 L${cloudX2 + 8} 52 C${cloudX2} 52 ${cloudX2 - 2} 43 ${cloudX2} 40 Z`}
                    fill={skyColors.cloudFill}
                    stroke={skyColors.skyInk}
                    strokeWidth="1.4"
                    opacity={0.86}
                  />
                )}
              </G>
            )}

            {/* 雨丝（小雨 / 大雨 / 雷雨） */}
            {(kind === 'drizzle' || kind === 'rain' || kind === 'storm') && (
              <G>
                {Array.from({ length: kind === 'drizzle' ? 8 : 15 }).map((_, i) => {
                  const baseX = 26 + ((i * 29) % 176);
                  const speed = kind === 'drizzle' ? 11 : 17;
                  const y0 = ((tick * speed + i * 23) % 116) + 12;
                  const len = kind === 'drizzle' ? 9 : 15;
                  return (
                    <Line
                      key={i}
                      x1={baseX}
                      y1={y0}
                      x2={baseX - (kind === 'storm' ? 6 : 3.5)}
                      y2={y0 + len}
                      stroke={skyColors.skyInk}
                      strokeWidth={kind === 'drizzle' ? 1.3 : 1.75}
                      strokeLinecap="round"
                      opacity={0.72}
                    />
                  );
                })}
              </G>
            )}

            {/* 雷雨闪电 */}
            {isLightning && (
              <Path
                d="M128 18 L112 58 L126 58 L104 106 L138 52 L123 52 Z"
                fill={palette.accent}
                stroke={skyColors.skyInk}
                strokeWidth="1.4"
              />
            )}

            {/* 飘雪 */}
            {kind === 'snow' && (
              <G>
                {Array.from({ length: 14 }).map((_, i) => {
                  const sway = Math.sin((tick + i * 2) * 0.45) * 6;
                  const x = 24 + ((i * 31) % 174) + sway;
                  const y = ((tick * 6 + i * 19) % 114) + 14;
                  return (
                    <Circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={i % 3 === 0 ? 3.2 : 2.2}
                      fill={skyColors.cloudFill}
                      stroke={skyColors.skyInk}
                      strokeWidth="0.9"
                    />
                  );
                })}
                {/* 窗底积了一点小雪边 */}
                <Path
                  d="M18 122 Q58 114 98 120 T178 117 L204 126 L18 126 Z"
                  fill={skyColors.cloudFill}
                />
              </G>
            )}

            {/* 雾气丝带 */}
            {kind === 'fog' && (
              <G opacity={0.72}>
                {[0, 1, 2, 3].map((i) => {
                  const shift = Math.sin(slow * 0.4 + i) * 14;
                  const y = 38 + i * 22;
                  return (
                    <Path
                      key={i}
                      d={`M${20 + shift} ${y} Q90 ${y - 6} 140 ${y} T${205 + shift} ${y}`}
                      fill="none"
                      stroke={skyColors.cloudFill}
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                  );
                })}
              </G>
            )}

            {/* 大风风线 */}
            {kind === 'wind' && (
              <G>
                {[0, 1, 2].map((i) => {
                  const offset = ((tick * 16 + i * 62) % 210) - 40;
                  const y = 36 + i * 28;
                  return (
                    <Path
                      key={i}
                      d={`M${offset} ${y} Q${offset + 28} ${y - 6} ${offset + 52} ${y} C${offset + 62} ${y + 2} ${offset + 62} ${y - 10} ${offset + 52} ${y - 9}`}
                      fill="none"
                      stroke={skyColors.skyInk}
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      opacity={0.75}
                    />
                  );
                })}
              </G>
            )}
          </G>

          {/* 手绘木窗框与十字窗棂 */}
          <Path
            d={`M18 14 Q112 ${10 + jy} 202 15 Q204 72 201 126 Q112 ${128 - jy} 19 125 Q16 70 18 14 Z`}
            fill="none"
            stroke={palette.text}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Line
            x1={110 + jx * 0.4}
            y1={13}
            x2={109}
            y2={126}
            stroke={palette.text}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <Line
            x1={18}
            y1={72}
            x2={202}
            y2={71 + jy * 0.4}
            stroke={palette.text}
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* 窗台横板 */}
          <Path
            d="M8 128 Q110 124 212 128 L210 137 Q110 134 10 137 Z"
            fill={palette.surface2}
            stroke={palette.text}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* 窗台前摆着的玻璃存钱罐（水位随攒钱总进度变化 + 嫩芽摇曳 + 定时投币） */}
          <G transform="translate(0, 0)">
            {/* 桌面底影 */}
            <Ellipse cx="114" cy="176" rx="44" ry="7.5" fill={palette.wash} />

            {/* 正在落下的小硬币 */}
            {coinFalling && (
              <G transform={`translate(112, ${coinY})`}>
                <Circle cx="1" cy="1" r="6" fill={palette.accent} />
                <Circle
                  cx="0"
                  cy="0"
                  r="6"
                  fill="none"
                  stroke={palette.text}
                  strokeWidth="1.6"
                />
              </G>
            )}

            {/* 落入瞬间的两笔小星芒 */}
            {coinSplash && (
              <G>
                <Path
                  d="M95 104 L89 99 M129 104 L135 99 M112 96 L112 90"
                  stroke={palette.accent}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </G>
            )}

            {/* 罐身错位底色 */}
            <Path
              d="M90 116 L136 116 C142 126 143 152 138 166 C133 173 93 173 88 166 C83 152 84 126 90 116 Z"
              fill={palette.bg}
              opacity={0.92}
            />

            {/* 罐内暖色积蓄水位与几枚小硬币 */}
            <Path
              d={`M87 ${waterTopY} Q112 ${waterTopY - 3 + jy} 139 ${waterTopY} C141 152 140 162 136 167 C131 172 95 172 90 167 C86 162 85 152 87 ${waterTopY} Z`}
              fill={palette.tape}
            />
            <Circle cx="102" cy="160" r="6.5" fill={palette.cta} />
            <Circle cx="117" cy="162" r="6" fill="#B88A44" />
            <Circle cx="126" cy="153" r="5.5" fill={palette.accent} />
            <Circle cx="102" cy="159.5" r="6.5" fill="none" stroke={palette.text} strokeWidth="1.4" />
            <Circle cx="117" cy="161.5" r="6" fill="none" stroke={palette.text} strokeWidth="1.4" />

            {/* 罐口探出的摇曳小嫩芽 */}
            <G
              transform={`translate(128, 114) rotate(${swayAngle})`}
            >
              <Path
                d="M0 0 C5 -12 18 -15 21 -8 C15 -1 6 1 0 0 Z"
                fill={palette.sage}
              />
              <Path
                d="M-1 2 C2 -6 8 -10 15 -10"
                fill="none"
                stroke={palette.text}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </G>

            {/* 玻璃罐手绘墨线外框 */}
            <Path
              d="M90 116 L136 116 C142 126 143 152 138 166 C133 173 93 173 88 166 C83 152 84 126 90 116 Z"
              fill="none"
              stroke={palette.text}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* 罐口木边 */}
            <Rect
              x="89"
              y="108"
              width="48"
              height="8"
              rx="4"
              fill={palette.surface2}
              stroke={palette.text}
              strokeWidth="2"
            />
            {/* 玻璃反光 */}
            <Path
              d="M93 128 C91 136 91 144 93 151"
              fill="none"
              stroke={palette.text}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity={0.4}
            />
          </G>
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 4,
  },
  wallLeft: {
    flex: 1,
    paddingRight: 4,
    justifyContent: 'center',
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  cityName: {
    fontSize: 13,
    fontWeight: '500',
  },
  previewTag: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  degText: {
    fontFamily: SERIF_FONT,
    fontSize: 44,
    fontWeight: '500',
    lineHeight: 50,
    letterSpacing: -1,
  },
  condRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  condName: {
    fontSize: 15,
    fontWeight: '500',
  },
  rangeText: {
    fontSize: 12,
    marginTop: 4,
  },
  windowWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
