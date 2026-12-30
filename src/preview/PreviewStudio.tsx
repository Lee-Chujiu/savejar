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
import { SERIF_FONT, type ThemePalette } from '../theme/tokens';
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
  themeMode: 'system' | 'light' | 'dark';
  activeScreen: string;
  skyOverride: SkyOverride | null;
  skyIsNight: boolean;
  onSelectTheme: (mode: 'light' | 'dark') => void;
  onSetSkyOverride: (override: SkyOverride | null) => void;
  onTriggerCoinBurst: () => void;
  onLoadScenario: (scenario: 'demo' | 'celebrate' | 'empty') => void;
  onJumpScreen: (screen: 'jars' | 'detail' | 'ledger' | 'stats' | 'settings') => void;
  children: React.ReactNode;
}

export function PreviewStudio({
  palette,
  themeMode,
  activeScreen,
  skyOverride,
  skyIsNight,
  onSelectTheme,
  onSetSkyOverride,
  onTriggerCoinBurst,
  onLoadScenario,
  onJumpScreen,
  children,
}: PreviewStudioProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const [device, setDevice] = useState<DevicePreset>('standard');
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

  if (Platform.OS !== 'web' || winW < 820) {
    return <View style={styles.plainFull}>{children}</View>;
  }

  const preset = DEVICES.find((d) => d.key === device) ?? DEVICES[0];
  const deskBg = palette.isDark ? '#141311' : '#EFECE4';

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

  const maxPhoneH = Math.max(600, Math.min(preset.h, winH - 56));

  return (
    <View style={[styles.desk, { backgroundColor: deskBg }]}>
      <View style={styles.stage}>
        {/* 左侧：交互式手机真机外壳 */}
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
              style={[
                styles.phoneScreen,
                { backgroundColor: palette.bg },
              ]}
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

        {/* 右侧：手绘纸面预览控制台 */}
        <ScrollView
          style={styles.panelScroll}
          contentContainerStyle={styles.panelScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <InkBox
            fill={palette.bg}
            line={palette.text}
            strokeWidth={1.6}
            radius={20}
            seed={42}
            shiftX={3}
            shiftY={3.5}
            contentStyle={styles.panelCard}
          >
            <Text style={[styles.panelKicker, { color: palette.text2 }]}>
              SAVEJAR · LIVE PREVIEW STUDIO
            </Text>
            <Text style={[styles.panelTitle, { color: palette.text }]}>
              攒罐桌面预览台
            </Text>
            <Text style={[styles.panelDesc, { color: palette.text2 }]}>
              直接在这里试玩手绘动态效果与实时天气窗。点窗子还能看 7 天预报和搜任意城市。
            </Text>

            <InkHair color={palette.line} seed={3} style={{ marginVertical: 12 }} />

            <Text style={[styles.sectionLabel, { color: palette.text2 }]}>
              窗外天气即时试玩（动态效果）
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
                onPress={() => onLoadScenario('demo')}
              />
              <InkBtn
                label="刚攒满一只罐子（庆祝态）"
                palette={palette}
                small
                onPress={() => onLoadScenario('celebrate')}
              />
              <InkBtn
                label="全新安装的空状态"
                palette={palette}
                small
                onPress={() => onLoadScenario('empty')}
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
                  onPress={() => onJumpScreen(key)}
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
    fontFamily: SERIF_FONT,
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
