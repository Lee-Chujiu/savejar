import React, { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getFontFamily,
  type AppLanguage,
  type ThemePalette,
} from '../theme/tokens';
import {
  SKY_LABELS,
  type SkyKind,
  type SkyOverride,
} from '../sky/skyTypes';
import { InkBox, InkBtn, InkChip, InkHair } from '../ink/InkPrimitives';

type DevicePreset = 'standard' | 'compact' | 'large' | 'full';

const DEVICES: { key: DevicePreset; label: string; w: number; h: number }[] = [
  { key: 'standard', label: '标准 390', w: 390, h: 800 },
  { key: 'compact', label: '小屏 360', w: 360, h: 740 },
  { key: 'large', label: '大屏 430', w: 430, h: 840 },
  { key: 'full', label: '整页铺开', w: 0, h: 0 },
];

const WEATHER_PREVIEW_LIST: SkyKind[] = [
  'sun',
  'cloud',
  'drizzle',
  'rain',
  'storm',
  'snow',
  'wind',
  'fog',
  'hot',
];

export interface PreviewStudioProps {
  palette: ThemePalette;
  lang: AppLanguage;
  themeMode: 'system' | 'light' | 'dark';
  activeScreen: string;
  skyOverride: SkyOverride | null;
  skyIsNight: boolean;
  onSelectLanguage: (lang: AppLanguage) => void;
  onSelectTheme: (mode: 'light' | 'dark') => void;
  onSetSkyOverride: (override: SkyOverride | null) => void;
  onTriggerCoinBurst: () => void;
  onLoadScenario: (scenario: 'demo' | 'celebrate' | 'empty') => void;
  onJumpScreen: (
    screen: 'jars' | 'detail' | 'ledger' | 'stats' | 'settings'
  ) => void;
  children: React.ReactNode;
}

export function PreviewStudio({
  palette,
  lang,
  themeMode,
  activeScreen,
  skyOverride,
  skyIsNight,
  onSelectLanguage,
  onSelectTheme,
  onSetSkyOverride,
  onTriggerCoinBurst,
  onLoadScenario,
  onJumpScreen,
  children,
}: PreviewStudioProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const [device, setDevice] = useState<DevicePreset>('standard');
  const [compactPanelOpen, setCompactPanelOpen] = useState(false);
  const [clock, setClock] = useState('09:41');

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const updateClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setClock(`${hh}:${mm}`);
    };
    updateClock();
    const t = setInterval(updateClock, 30000);
    return () => clearInterval(t);
  }, []);

  // 原生 Android / iOS 真机直接全屏展示 App
  if (Platform.OS !== 'web') {
    return <View style={styles.plainFull}>{children}</View>;
  }

  // 真实手机浏览器（< 600px 且未显式携带 ?preview=1）直接全屏展示纯净 App，方便朋友当 PWA 使用
  const forcePreview =
    typeof window !== 'undefined' &&
    window.location.search.includes('preview=1');
  if (winW < 600 && !forcePreview) {
    return <View style={styles.plainFull}>{children}</View>;
  }

  const preset = DEVICES.find((d) => d.key === device) ?? DEVICES[0];
  const deskBg = palette.isDark ? '#141311' : '#EFECE4';
  const isWideDesktop = winW >= 880;

  const controlsBody = (
    <InkBox
      fill={palette.bg}
      line={palette.text}
      strokeWidth={1.6}
      radius={20}
      seed={42}
      shiftX={2.5}
      shiftY={3}
      contentStyle={styles.panelCard}
    >
      <Text style={[styles.panelKicker, { color: palette.text2 }]}>
        SAVEJAR · LIVE PREVIEW STUDIO
      </Text>
      <Text
        style={[
          styles.panelTitle,
          { color: palette.text, fontFamily: getFontFamily(lang, 'display') },
        ]}
      >
        {lang === 'en' ? 'SaveJar Preview Studio' : '攒罐桌面预览台'}
      </Text>
      <Text style={[styles.panelDesc, { color: palette.text2 }]}>
        {lang === 'en'
          ? 'Try the animated sky window, static pencil ink borders, and switch between English (Source Serif 4 + Plus Jakarta Sans) and handwritten Chinese.'
          : '窗外是 4fps 手绘掉帧天气窗，其余边框为静态变宽铅笔线。可一键切换中文手写版（霞鹜文楷）与英文版（Anthropic 同款风格开源字体）。'}
      </Text>

      <InkHair color={palette.line} seed={3} style={{ marginVertical: 12 }} />

      <Text style={[styles.sectionLabel, { color: palette.text2 }]}>
        {lang === 'en' ? 'Language & Typography' : '语言与字体风格'}
      </Text>
      <View style={styles.chipRow}>
        <InkChip
          label="中文 · 霞鹜文楷手写"
          on={lang === 'zh'}
          palette={palette}
          onPress={() => onSelectLanguage('zh')}
        />
        <InkChip
          label="English · Anthropic Serif"
          on={lang === 'en'}
          palette={palette}
          onPress={() => onSelectLanguage('en')}
        />
      </View>

      <Text style={[styles.sectionLabel, { color: palette.text2 }]}>
        {lang === 'en' ? 'Window Weather (Live Stop-Motion)' : '窗外天气即时试玩（掉帧动态）'}
      </Text>
      <View style={styles.chipRow}>
        <InkChip
          label="真实城市天气"
          on={skyOverride === null}
          palette={palette}
          onPress={() => {
            onJumpScreen('jars');
            onSetSkyOverride(null);
          }}
        />
        <InkChip
          label={skyIsNight ? '🌙 夜晚' : '☀️ 白天'}
          on={Boolean(skyOverride?.night)}
          palette={palette}
          onPress={() => {
            onJumpScreen('jars');
            onSetSkyOverride({
              kind: skyOverride?.kind ?? 'sun',
              night: !skyIsNight,
            });
          }}
        />
        {WEATHER_PREVIEW_LIST.map((k) => (
          <InkChip
            key={k}
            label={SKY_LABELS[k]}
            on={skyOverride?.kind === k}
            palette={palette}
            onPress={() => {
              onJumpScreen('jars');
              onSetSkyOverride({
                kind: k,
                night: skyOverride?.night ?? false,
              });
            }}
          />
        ))}
      </View>

      <View style={{ marginTop: 10 }}>
        <InkBtn
          label="丢一把手绘金币（试看投币动效）"
          palette={palette}
          accent
          small
          onPress={() => {
            onJumpScreen('jars');
            setCompactPanelOpen(false);
            onTriggerCoinBurst();
          }}
        />
      </View>

      <InkHair color={palette.line} seed={6} style={{ marginVertical: 14 }} />

      <Text style={[styles.sectionLabel, { color: palette.text2 }]}>
        纸面主题 & 机型尺寸
      </Text>
      <View style={styles.chipRow}>
        <InkChip
          label="浅色纸面"
          on={!palette.isDark || themeMode === 'light'}
          palette={palette}
          onPress={() => onSelectTheme('light')}
        />
        <InkChip
          label="暖黑纸面"
          on={palette.isDark || themeMode === 'dark'}
          palette={palette}
          onPress={() => onSelectTheme('dark')}
        />
        {DEVICES.map((d) => (
          <InkChip
            key={d.key}
            label={d.label}
            on={device === d.key}
            palette={palette}
            onPress={() => setDevice(d.key)}
          />
        ))}
      </View>

      <Text style={[styles.sectionLabel, { color: palette.text2 }]}>
        一键切换演示场景
      </Text>
      <View style={styles.scenarioCol}>
        <InkBtn
          label="日常攒钱（3 只示例罐子）"
          palette={palette}
          small
          onPress={() => {
            onLoadScenario('demo');
            setCompactPanelOpen(false);
          }}
        />
        <InkBtn
          label="刚攒满一只罐子（庆祝态）"
          palette={palette}
          small
          onPress={() => {
            onLoadScenario('celebrate');
            setCompactPanelOpen(false);
          }}
        />
        <InkBtn
          label="全新安装的空状态"
          palette={palette}
          small
          onPress={() => {
            onLoadScenario('empty');
            setCompactPanelOpen(false);
          }}
        />
      </View>

      <Text style={[styles.sectionLabel, { color: palette.text2 }]}>
        快捷直达页面
      </Text>
      <View style={styles.chipRow}>
        {(
          [
            ['jars', '攒罐首页'],
            ['detail', '罐子详情'],
            ['ledger', '明细'],
            ['stats', '光景统计'],
            ['settings', '设置与备份'],
          ] as const
        ).map(([key, label]) => (
          <InkChip
            key={key}
            label={label}
            on={activeScreen === key}
            palette={palette}
            onPress={() => {
              onJumpScreen(key);
              setCompactPanelOpen(false);
            }}
          />
        ))}
      </View>

      <InkHair color={palette.line} seed={9} style={{ marginVertical: 14 }} />

      <View style={styles.linkRow}>
        <Pressable
          onPress={() =>
            void Linking.openURL('https://github.com/Lee-Chujiu/savejar')
          }
        >
          <Text style={[styles.linkText, { color: palette.text }]}>
            GitHub 源码 ↗
          </Text>
        </Pressable>
        <Pressable
          onPress={() =>
            void Linking.openURL(
              'https://github.com/Lee-Chujiu/savejar/releases'
            )
          }
        >
          <Text style={[styles.linkText, { color: palette.cta }]}>
            固定签名 APK ↗
          </Text>
        </Pressable>
      </View>
    </InkBox>
  );

  if (device === 'full') {
    return (
      <View style={[styles.plainFull, { backgroundColor: deskBg }]}>
        <View style={styles.fullTopBar}>
          <InkBtn
            label="回到手机壳预览"
            palette={palette}
            small
            onPress={() => setDevice('standard')}
          />
        </View>
        <View style={styles.fullCenterWrap}>{children}</View>
      </View>
    );
  }

  // 中窄屏 / 分屏浏览器模式：顶部常驻快捷预览条 + 下方自适应手机壳
  if (!isWideDesktop) {
    const useFrame = winW >= 430;
    const frameW = Math.min(preset.w, winW - 28);
    return (
      <View style={[styles.compactRoot, { backgroundColor: deskBg }]}>
        {/* 顶部预览控制条 */}
        <View
          style={[
            styles.compactBar,
            {
              backgroundColor: palette.bg,
              borderBottomColor: palette.line,
            },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.compactBarRow}
          >
            <Pressable
              onPress={() => setCompactPanelOpen((v) => !v)}
              style={[
                styles.compactPill,
                {
                  backgroundColor: compactPanelOpen
                    ? palette.cta
                    : palette.btn,
                },
              ]}
            >
              <Ionicons
                name={compactPanelOpen ? 'close' : 'options-outline'}
                size={14}
                color={compactPanelOpen ? palette.onCta : palette.btnInk}
              />
              <Text
                style={[
                  styles.compactPillText,
                  {
                    color: compactPanelOpen ? palette.onCta : palette.btnInk,
                  },
                ]}
              >
                {compactPanelOpen ? '收起预览台' : '预览台控制台'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onSelectLanguage(lang === 'zh' ? 'en' : 'zh')}
              style={[
                styles.compactPill,
                { backgroundColor: palette.tape },
              ]}
            >
              <Text style={[styles.compactPillText, { color: palette.text }]}>
                {lang === 'zh' ? '切英文版 EN' : '切中文版 中'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onJumpScreen('jars');
                onSetSkyOverride({ kind: 'storm', night: false });
              }}
              style={[
                styles.compactPill,
                {
                  backgroundColor:
                    skyOverride?.kind === 'storm'
                      ? palette.tape
                      : palette.soft,
                },
              ]}
            >
              <Text style={[styles.compactPillText, { color: palette.text }]}>
                ⛈ 雷雨
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onJumpScreen('jars');
                onSetSkyOverride({ kind: 'snow', night: false });
              }}
              style={[
                styles.compactPill,
                {
                  backgroundColor:
                    skyOverride?.kind === 'snow'
                      ? palette.tape
                      : palette.soft,
                },
              ]}
            >
              <Text style={[styles.compactPillText, { color: palette.text }]}>
                ❄ 下雪
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onJumpScreen('jars');
                onSetSkyOverride({
                  kind: skyOverride?.kind ?? 'sun',
                  night: !skyIsNight,
                });
              }}
              style={[
                styles.compactPill,
                {
                  backgroundColor: skyIsNight ? palette.tape : palette.soft,
                },
              ]}
            >
              <Text style={[styles.compactPillText, { color: palette.text }]}>
                {skyIsNight ? '☀ 白天' : '🌙 夜晚'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onJumpScreen('jars');
                onTriggerCoinBurst();
              }}
              style={[
                styles.compactPill,
                { backgroundColor: palette.cta },
              ]}
            >
              <Text style={[styles.compactPillText, { color: palette.onCta }]}>
                丢金币
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                onSelectTheme(palette.isDark ? 'light' : 'dark')
              }
              style={[
                styles.compactPill,
                { backgroundColor: palette.soft },
              ]}
            >
              <Text style={[styles.compactPillText, { color: palette.text }]}>
                {palette.isDark ? '浅色纸' : '暖黑纸'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>

        {compactPanelOpen ? (
          <ScrollView
            style={styles.compactDrawer}
            contentContainerStyle={styles.compactDrawerContent}
          >
            {controlsBody}
          </ScrollView>
        ) : useFrame ? (
          <View style={styles.compactPhoneWrap}>
            <View
              style={[
                styles.phoneChassisCompact,
                {
                  width: frameW + 16,
                  backgroundColor: palette.isDark ? '#2B2A27' : '#232220',
                  borderColor: palette.isDark ? '#45433E' : '#3C3A36',
                },
              ]}
            >
              <View
                style={[styles.phoneScreenCompact, { backgroundColor: palette.bg }]}
              >
                <View
                  style={[styles.statusBar, { backgroundColor: palette.bg }]}
                >
                  <Text style={[styles.statusTime, { color: palette.text }]}>
                    {clock}
                  </Text>
                  <View style={styles.island} />
                  <View style={styles.statusIcons}>
                    <Ionicons name="wifi" size={13} color={palette.text} />
                    <Ionicons
                      name="battery-full"
                      size={15}
                      color={palette.text}
                    />
                  </View>
                </View>
                <View style={styles.appSlot}>{children}</View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.appSlot}>{children}</View>
        )}
      </View>
    );
  }

  // 宽屏桌面模式（>= 880px）：左侧手机真机壳 + 右侧手绘控制台
  const maxPhoneH = Math.max(600, Math.min(preset.h, winH - 56));

  return (
    <View style={[styles.desk, { backgroundColor: deskBg }]}>
      <View style={styles.stage}>
        <View style={styles.phoneColumn}>
          <View
            style={[
              styles.phoneChassis,
              {
                width: preset.w + 20,
                height: maxPhoneH + 20,
                backgroundColor: palette.isDark ? '#2B2A27' : '#232220',
                borderColor: palette.isDark ? '#45433E' : '#3C3A36',
              },
            ]}
          >
            <View
              style={[styles.phoneScreen, { backgroundColor: palette.bg }]}
            >
              <View
                style={[styles.statusBar, { backgroundColor: palette.bg }]}
              >
                <Text style={[styles.statusTime, { color: palette.text }]}>
                  {clock}
                </Text>
                <View style={styles.island} />
                <View style={styles.statusIcons}>
                  <Ionicons name="wifi" size={13} color={palette.text} />
                  <Ionicons
                    name="battery-full"
                    size={15}
                    color={palette.text}
                  />
                </View>
              </View>

              <View style={styles.appSlot}>{children}</View>

              <View
                style={[styles.homeBarWrap, { backgroundColor: palette.bg }]}
              >
                <View
                  style={[
                    styles.homeBar,
                    {
                      backgroundColor: palette.isDark
                        ? 'rgba(240,238,230,0.3)'
                        : 'rgba(25,25,24,0.22)',
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.panelScroll}
          contentContainerStyle={styles.panelScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {controlsBody}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plainFull: {
    flex: 1,
  },
  fullTopBar: {
    position: 'absolute',
    top: 12,
    right: 16,
    zIndex: 20,
  },
  fullCenterWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  compactRoot: {
    flex: 1,
  },
  compactBar: {
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  compactBarRow: {
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
  },
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  compactPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  compactDrawer: {
    flex: 1,
  },
  compactDrawerContent: {
    padding: 16,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  compactPhoneWrap: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  phoneChassisCompact: {
    flex: 1,
    borderRadius: 38,
    borderWidth: 2,
    padding: 8,
    shadowColor: '#191918',
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },
  phoneScreenCompact: {
    flex: 1,
    borderRadius: 30,
    overflow: 'hidden',
  },
  desk: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 18,
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 34,
    maxWidth: 1000,
    width: '100%',
    flex: 1,
  },
  phoneColumn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneChassis: {
    borderRadius: 48,
    borderWidth: 2,
    padding: 10,
    shadowColor: '#191918',
    shadowOpacity: 0.22,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 14 },
  },
  phoneScreen: {
    flex: 1,
    borderRadius: 38,
    overflow: 'hidden',
  },
  statusBar: {
    height: 36,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusTime: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  island: {
    width: 88,
    height: 20,
    borderRadius: 99,
    backgroundColor: '#141413',
  },
  statusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appSlot: {
    flex: 1,
  },
  homeBarWrap: {
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeBar: {
    width: 118,
    height: 4.5,
    borderRadius: 99,
  },
  panelScroll: {
    flex: 1,
    maxWidth: 390,
    maxHeight: 820,
  },
  panelScrollContent: {
    paddingVertical: 8,
    paddingRight: 6,
  },
  panelCard: {
    padding: 20,
  },
  panelKicker: {
    fontSize: 11,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  panelTitle: {
    fontSize: 25,
    fontWeight: '600',
    marginBottom: 6,
  },
  panelDesc: {
    fontSize: 13,
    lineHeight: 20,
  },
  sectionLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  scenarioCol: {
    gap: 8,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
