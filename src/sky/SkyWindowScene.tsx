import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
} from 'react-native-svg';
import {
  getFontFamily,
  type AppLanguage,
  type ThemePalette,
} from '../theme/tokens';
import {
  formatDeg,
  getSkyGlassColors,
  type SkyCity,
  type SkyDay,
  type SkyNow,
} from './skyTypes';
import {
  getCityDisplayName,
  getSkyLabel,
  STRINGS,
} from '../i18n/translations';
import { useInkClock } from '../ink/InkMotion';
import {
  buildInkSwellPath,
  buildPenStrokePath,
  type Point,
} from '../ink/inkPath';

interface SkyWindowSceneProps {
  palette: ThemePalette;
  lang: AppLanguage;
  city: SkyCity;
  now: SkyNow;
  today?: SkyDay;
  loading?: boolean;
  isPreviewOverride?: boolean;
  overallProgress: number;
  onOpenSheet: () => void;
}

/**
 * 书桌后的手绘动态天气窗：
 * - 所有窗框、窗棂、窗台、雨丝、罐身线条全部采用「变宽铅笔/墨线多边形」填充（粗细不均，绝非等宽矢量线）
 * - 专门保留约 4 fps（240ms/拍）的「手绘掉帧感」帧重画（3 帧循环手绘笔触抖动），窗外晴雨雪风活起来，窗外的其他 UI 边框保持静谧。
 */
export function SkyWindowScene({
  palette,
  lang,
  city,
  now,
  today,
  loading,
  isPreviewOverride,
  overallProgress,
  onOpenSheet,
}: SkyWindowSceneProps) {
  // 240ms 一拍（~4.1 fps）：非常有味道的手翻书/掉帧定格动画感
  const tick = useInkClock(240, true);
  const boilFrame = tick % 3; // 3 帧手绘笔触循环（经典逐帧微颤）
  const slow = Math.floor(tick / 2);

  const { kind, night } = now;
  const skyColors = getSkyGlassColors(kind, night, palette.isDark);
  const t = STRINGS[lang];
  const displayCity = getCityDisplayName(city.name, lang);
  const displayCond = lang === 'en' ? getSkyLabel(kind, 'en') : now.name;

  // 打雷：约 4.5 秒一轮，亮一下再亮一小下
  const stormCycle = kind === 'storm' ? tick % 19 : -1;
  const isLightning = stormCycle === 5 || stormCycle === 7;
  const activeGlass = isLightning ? skyColors.lit : skyColors.glass;

  // 嫩芽摇曳
  const swayAmp = kind === 'wind' || kind === 'storm' ? 12 : 4.5;
  const swayAngle =
    Math.sin(tick * (kind === 'wind' || kind === 'storm' ? 1.05 : 0.45)) *
    swayAmp;

  // 每 18 拍（约 4.3 秒）落下一枚手绘金币进玻璃罐
  const coinCycle = tick % 18;
  const coinFalling = coinCycle < 5;
  const coinY = coinFalling ? 72 + coinCycle * 12 : 72;
  const coinSplash = coinCycle === 4 || coinCycle === 5;

  // 云朵步进漂移（掉帧感）
  const cloudX1 = ((tick * 4.5) % 188) - 38;
  const cloudX2 = ((tick * 2.8 + 84) % 192) - 42;

  // 罐内水位
  const levelFrac = 0.16 + Math.max(0, Math.min(1, overallProgress)) * 0.62;
  const waterTopY = Math.round(166 - levelFrac * 44);

  // 动态手绘窗框点集（随 boilFrame 轻微重画，呈现手绘定格掉帧感）
  const frameSeed = 21 + boilFrame * 19;
  const windowPts: Point[] = [
    { x: 18, y: 15 },
    { x: 110, y: 12.5 },
    { x: 202, y: 15.5 },
    { x: 203.5, y: 71 },
    { x: 201, y: 126 },
    { x: 110, y: 127.5 },
    { x: 19, y: 125.5 },
    { x: 16.5, y: 71 },
    { x: 18, y: 15 },
    { x: 28, y: 14.2 }, // 首尾微微交叠
  ];
  const windowBorder = buildInkSwellPath(windowPts, 2.9, frameSeed, {
    variance: 0.56,
    head: 0.4,
    tail: 0.25,
  });

  const mullionV = buildPenStrokePath(
    [
      { x: 110, y: 13 },
      { x: 109.2, y: 71 },
      { x: 110.2, y: 126 },
    ],
    2.2,
    frameSeed + 3,
    { wobble: 1.0 }
  );
  const mullionH = buildPenStrokePath(
    [
      { x: 18, y: 71.5 },
      { x: 110, y: 70.6 },
      { x: 201.5, y: 72 },
    ],
    2.1,
    frameSeed + 5,
    { wobble: 1.0 }
  );

  // 窗台变宽手绘框
  const sillPts: Point[] = [
    { x: 8, y: 128 },
    { x: 110, y: 126 },
    { x: 212, y: 128.5 },
    { x: 210, y: 137 },
    { x: 110, y: 135.5 },
    { x: 10, y: 137 },
    { x: 8, y: 128 },
  ];
  const sillBorder = buildInkSwellPath(sillPts, 2.4, frameSeed + 7, {
    variance: 0.5,
  });

  // 玻璃罐手绘轮廓点集（变宽铅笔感）
  const jarPts: Point[] = [
    { x: 90, y: 116 },
    { x: 136, y: 116 },
    { x: 141.5, y: 132 },
    { x: 141, y: 156 },
    { x: 136, y: 168 },
    { x: 113, y: 172.5 },
    { x: 90, y: 168 },
    { x: 85, y: 156 },
    { x: 84.5, y: 132 },
    { x: 90, y: 116 },
    { x: 98, y: 115.6 },
  ];
  const jarBorder = buildInkSwellPath(jarPts, 2.75, 41 + boilFrame * 7, {
    variance: 0.54,
  });

  const rimPts: Point[] = [
    { x: 88, y: 108 },
    { x: 138, y: 108 },
    { x: 138, y: 116 },
    { x: 88, y: 116 },
    { x: 88, y: 108 },
  ];
  const rimBorder = buildInkSwellPath(rimPts, 2.35, 51 + boilFrame * 5, {
    variance: 0.45,
  });

  const displayFont = getFontFamily(lang, 'display');

  return (
    <Pressable
      onPress={onOpenSheet}
      style={({ pressed }) => [styles.wrap, { opacity: pressed ? 0.94 : 1 }]}
      accessibilityLabel={`${displayCity} ${displayCond} ${Math.round(now.temp)}°`}
    >
      {/* 左侧墙面：城市、大字号温度、天气、今日区间 */}
      <View style={styles.wallLeft}>
        <View style={styles.cityRow}>
          <Text style={[styles.cityName, { color: palette.text2 }]}>
            {displayCity}
          </Text>
          {isPreviewOverride && (
            <Text style={[styles.previewTag, { color: palette.accent }]}>
              {t.windowPreviewTag}
            </Text>
          )}
        </View>

        <Text
          style={[
            styles.degText,
            { color: palette.text, fontFamily: displayFont },
          ]}
        >
          {formatDeg(now.temp)}
        </Text>

        <View style={styles.condRow}>
          <Text style={[styles.condName, { color: palette.text }]}>
            {loading && !today ? t.windowLooking : displayCond}
          </Text>
          <Ionicons name="chevron-down" size={14} color={palette.text2} />
        </View>

        {today ? (
          <Text style={[styles.rangeText, { color: palette.text2 }]}>
            {t.rangeTo(formatDeg(today.lo), formatDeg(today.hi))}
          </Text>
        ) : (
          <Text style={[styles.rangeText, { color: palette.text3 }]}>
            {t.windowTapCity}
          </Text>
        )}
      </View>

      {/* 右侧：变宽铅笔手绘天气窗（4fps 掉帧感）+ 桌边玻璃罐 */}
      <View style={styles.windowWrap}>
        <Svg width={218} height={186} viewBox="0 0 220 188">
          <Defs>
            <ClipPath id="windowGlassClip">
              <Path d="M18 15 L202 15.5 L201 126 L19 125.5 Z" />
            </ClipPath>
          </Defs>

          {/* 错位底影 */}
          <Path
            d="M22 18 L206 18.5 L205 129 L23 128.5 Z"
            fill={palette.wash}
          />
          {/* 玻璃底色 */}
          <Path
            d="M18 15 L202 15.5 L201 126 L19 125.5 Z"
            fill={activeGlass}
          />

          {/* 窗外天气动画层 */}
          <G clipPath="url(#windowGlassClip)">
            {/* 白天太阳（晴 / 很热 / 多云） */}
            {(kind === 'sun' || kind === 'hot' || kind === 'cloud') && !night && (
              <G transform={`translate(162, 38)`}>
                <Circle
                  cx="1"
                  cy="1"
                  r={kind === 'hot' ? 16 : 13}
                  fill={kind === 'hot' ? palette.cta : palette.accent}
                  opacity={kind === 'cloud' ? 0.72 : 0.92}
                />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                  const rad = ((deg + boilFrame * 9) * Math.PI) / 180;
                  const r1 = kind === 'hot' ? 19.5 : 16.5;
                  const r2 = r1 + (idx % 2 === 0 ? 6.5 : 4.2);
                  return (
                    <Path
                      key={deg}
                      d={buildPenStrokePath(
                        [
                          { x: Math.cos(rad) * r1, y: Math.sin(rad) * r1 },
                          { x: Math.cos(rad) * r2, y: Math.sin(rad) * r2 },
                        ],
                        2.1,
                        idx + boilFrame * 5,
                        { wobble: 0.4 }
                      )}
                      fill={kind === 'hot' ? palette.cta : palette.accent}
                    />
                  );
                })}
              </G>
            )}

            {/* 夜晚弯月与手绘小星 */}
            {night && (
              <G>
                {(kind === 'sun' || kind === 'cloud' || kind === 'wind') && (
                  <Path
                    d="M164 26 C154 29 151 42 159 49 C166 55 177 52 180 44 C172 47 164 43 163 35 C162 31 163 28 164 26 Z"
                    fill={palette.accent}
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
                      d={buildPenStrokePath(
                        [
                          { x: s.x - 3.5, y: s.y },
                          { x: s.x + 3.5, y: s.y },
                        ],
                        bright ? 1.8 : 1.1,
                        i + boilFrame
                      )}
                      fill={skyColors.skyInk}
                      opacity={bright ? 0.9 : 0.35}
                    />
                  );
                })}
              </G>
            )}

            {/* 很热热浪 */}
            {kind === 'hot' && (
              <G opacity={0.55}>
                {[0, 1, 2].map((i) => {
                  const yOff = 54 + i * 22;
                  const wave = (tick + i) % 2 === 0 ? 4.5 : -4.5;
                  return (
                    <Path
                      key={i}
                      d={buildPenStrokePath(
                        [
                          { x: 30, y: yOff },
                          { x: 70, y: yOff + wave },
                          { x: 110, y: yOff - wave },
                          { x: 174, y: yOff },
                        ],
                        1.9,
                        i + boilFrame * 3
                      )}
                      fill={palette.cta}
                    />
                  );
                })}
              </G>
            )}

            {/* 云朵（带手绘色块 + 错位阴影） */}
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
                  fill={
                    kind === 'gray' || kind === 'rain' || kind === 'storm'
                      ? skyColors.cloudShade
                      : skyColors.cloudFill
                  }
                  opacity={kind === 'sun' ? 0.72 : 0.94}
                />
                {kind !== 'sun' && (
                  <Path
                    d={`M${cloudX2} 40 C${cloudX2 + 4} 28 ${cloudX2 + 24} 26 ${cloudX2 + 32} 33 C${cloudX2 + 40} 26 ${cloudX2 + 58} 30 ${cloudX2 + 58} 41 C${cloudX2 + 65} 43 ${cloudX2 + 62} 52 ${cloudX2 + 52} 52 L${cloudX2 + 8} 52 C${cloudX2} 52 ${cloudX2 - 2} 43 ${cloudX2} 40 Z`}
                    fill={skyColors.cloudFill}
                    opacity={0.82}
                  />
                )}
              </G>
            )}

            {/* 变宽手绘铅笔雨丝 */}
            {(kind === 'drizzle' || kind === 'rain' || kind === 'storm') && (
              <G>
                {Array.from({ length: kind === 'drizzle' ? 7 : 13 }).map(
                  (_, i) => {
                    const baseX = 28 + ((i * 29) % 172);
                    const speed = kind === 'drizzle' ? 14 : 21;
                    const y0 = ((tick * speed + i * 23) % 112) + 14;
                    const len = kind === 'drizzle' ? 10 : 16;
                    const dx = kind === 'storm' ? -6.5 : -3.8;
                    return (
                      <Path
                        key={i}
                        d={buildPenStrokePath(
                          [
                            { x: baseX, y: y0 },
                            { x: baseX + dx, y: y0 + len },
                          ],
                          kind === 'drizzle' ? 1.55 : 2.15,
                          i + boilFrame * 7,
                          { head: 0.2, tail: 0.45, wobble: 0.5 }
                        )}
                        fill={skyColors.skyInk}
                        opacity={0.78}
                      />
                    );
                  }
                )}
              </G>
            )}

            {/* 雷雨闪电 */}
            {isLightning && (
              <Path
                d="M128 18 L111 58 L126 58 L103 107 L139 51 L123 51 Z"
                fill={palette.accent}
              />
            )}

            {/* 飘雪 */}
            {kind === 'snow' && (
              <G>
                {Array.from({ length: 13 }).map((_, i) => {
                  const sway = Math.sin((tick + i * 2) * 0.55) * 6;
                  const x = 24 + ((i * 31) % 174) + sway;
                  const y = ((tick * 8 + i * 19) % 112) + 14;
                  return (
                    <Circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={i % 3 === 0 ? 3.3 : 2.2}
                      fill={skyColors.cloudFill}
                    />
                  );
                })}
                <Path
                  d="M18 122 Q58 114 98 120 T178 117 L204 126 L18 126 Z"
                  fill={skyColors.cloudFill}
                />
              </G>
            )}

            {/* 雾 */}
            {kind === 'fog' && (
              <G opacity={0.72}>
                {[0, 1, 2, 3].map((i) => {
                  const shift = Math.sin(slow * 0.5 + i) * 14;
                  const y = 38 + i * 22;
                  return (
                    <Path
                      key={i}
                      d={buildPenStrokePath(
                        [
                          { x: 16 + shift, y },
                          { x: 108 + shift, y: y - 5 },
                          { x: 204 + shift, y },
                        ],
                        8.5,
                        i + boilFrame,
                        { head: 0.2, tail: 0.2 }
                      )}
                      fill={skyColors.cloudFill}
                    />
                  );
                })}
              </G>
            )}

            {/* 大风手绘风线 */}
            {kind === 'wind' && (
              <G>
                {[0, 1, 2].map((i) => {
                  const offset = ((tick * 22 + i * 62) % 210) - 40;
                  const y = 36 + i * 28;
                  return (
                    <Path
                      key={i}
                      d={buildPenStrokePath(
                        [
                          { x: offset, y },
                          { x: offset + 28, y: y - 6 },
                          { x: offset + 54, y },
                          { x: offset + 61, y: y - 7 },
                        ],
                        2.1,
                        i + boilFrame * 5,
                        { head: 0.15, tail: 0.35 }
                      )}
                      fill={skyColors.skyInk}
                      opacity={0.78}
                    />
                  );
                })}
              </G>
            )}
          </G>

          {/* 变宽手绘木窗框 & 十字窗棂（非等宽 stroke！） */}
          <Path d={windowBorder} fill={palette.text} />
          <Path d={mullionV} fill={palette.text} />
          <Path d={mullionH} fill={palette.text} />

          {/* 窗台底色 + 变宽手绘框 */}
          <Path
            d="M8 128 L212 128.5 L210 137 L10 137 Z"
            fill={palette.surface2}
          />
          <Path d={sillBorder} fill={palette.text} />

          {/* 窗台前玻璃存钱罐 */}
          <G>
            <Ellipse cx="114" cy="176" rx="44" ry="7.5" fill={palette.wash} />

            {/* 落下的小硬币 */}
            {coinFalling && (
              <G transform={`translate(112, ${coinY})`}>
                <Circle cx="1" cy="1" r="6" fill={palette.accent} />
                <Path
                  d={buildInkSwellPath(
                    [
                      { x: -6, y: 0 },
                      { x: 0, y: -6 },
                      { x: 6, y: 0 },
                      { x: 0, y: 6 },
                      { x: -6, y: 0 },
                    ],
                    1.8,
                    boilFrame + 2
                  )}
                  fill={palette.text}
                />
              </G>
            )}

            {/* 落入星芒 */}
            {coinSplash && (
              <G>
                <Path
                  d={buildPenStrokePath(
                    [
                      { x: 96, y: 103 },
                      { x: 88, y: 97 },
                    ],
                    2.0,
                    1
                  )}
                  fill={palette.accent}
                />
                <Path
                  d={buildPenStrokePath(
                    [
                      { x: 129, y: 103 },
                      { x: 136, y: 97 },
                    ],
                    2.0,
                    2
                  )}
                  fill={palette.accent}
                />
              </G>
            )}

            {/* 罐身纸底 */}
            <Path
              d="M90 116 L136 116 C142 126 143 152 138 166 C133 173 93 173 88 166 C83 152 84 126 90 116 Z"
              fill={palette.bg}
              opacity={0.94}
            />

            {/* 罐内积蓄水位与手绘硬币 */}
            <Path
              d={`M87 ${waterTopY} Q112 ${waterTopY - 3} 139 ${waterTopY} C141 152 140 162 136 167 C131 172 95 172 90 167 C86 162 85 152 87 ${waterTopY} Z`}
              fill={palette.tape}
            />
            <Circle cx="102" cy="160" r="6.5" fill={palette.cta} />
            <Circle cx="117" cy="162" r="6" fill="#B88A44" />
            <Circle cx="126" cy="153" r="5.5" fill={palette.accent} />

            {/* 随风摇曳小嫩芽 */}
            <G transform={`translate(128, 114) rotate(${swayAngle})`}>
              <Path
                d="M0 0 C5 -12 18 -15 21 -8 C15 -1 6 1 0 0 Z"
                fill={palette.sage}
              />
              <Path
                d={buildPenStrokePath(
                  [
                    { x: -1, y: 2 },
                    { x: 6, y: -7 },
                    { x: 15, y: -10 },
                  ],
                  1.8,
                  boilFrame + 9
                )}
                fill={palette.text}
              />
            </G>

            {/* 玻璃罐变宽手绘铅笔轮廓 */}
            <Path d={jarBorder} fill={palette.text} />
            <Path
              d="M89 108 L137 108 L137 116 L89 116 Z"
              fill={palette.surface2}
            />
            <Path d={rimBorder} fill={palette.text} />

            {/* 玻璃反光一笔 */}
            <Path
              d={buildPenStrokePath(
                [
                  { x: 93, y: 128 },
                  { x: 91, y: 140 },
                  { x: 93, y: 152 },
                ],
                1.7,
                8
              )}
              fill={palette.text}
              opacity={0.38}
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
    fontSize: 13.5,
    fontWeight: '500',
  },
  previewTag: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  degText: {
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
