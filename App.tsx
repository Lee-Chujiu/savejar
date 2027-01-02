import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type {
  AppLanguage,
  EntryType,
  SavingsEntry,
  SavingsJar,
} from './src/types/savings';
import { SavingsProvider, useSavings } from './src/store/SavingsContext';
import { SkyProvider, useSky } from './src/store/SkyContext';
import { useAppFonts } from './src/theme/loadFonts';
import { JarsScreen } from './src/screens/JarsScreen';
import { JarDetailScreen } from './src/screens/JarDetailScreen';
import { LedgerScreen } from './src/screens/LedgerScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { JarFormModal } from './src/components/JarFormModal';
import { EntryModal } from './src/components/EntryModal';
import { ToastBanner, type ToastState } from './src/components/ToastBanner';
import { PreviewStudio } from './src/preview/PreviewStudio';
import { InkHair, InkUnder } from './src/ink/InkPrimitives';
import { InkTabIcon } from './src/ink/InkIllustrations';
import { CoinDropOverlay, PageFadeSlide } from './src/ink/InkMotion';
import { formatMoney } from './src/domain/format';
import { STRINGS } from './src/i18n/translations';

type TabKey = 'jars' | 'ledger' | 'stats' | 'settings';

function MainApp() {
  const fontsLoaded = useAppFonts();
  const {
    ready,
    state,
    palette,
    jarSummaries,
    createJar,
    updateJar,
    addEntry,
    updateEntry,
    updateSettings,
    loadScenario,
  } = useSavings();

  const { override: skyOverride, effectiveNow, setOverride: setSkyOverride } =
    useSky();

  const [activeTab, setActiveTab] = useState<TabKey>('jars');
  const [selectedJarId, setSelectedJarId] = useState<string | null>(null);

  const [jarFormVisible, setJarFormVisible] = useState(false);
  const [editingJar, setEditingJar] = useState<SavingsJar | null>(null);

  const [entryModalVisible, setEntryModalVisible] = useState(false);
  const [entryJarId, setEntryJarId] = useState<string | undefined>(undefined);
  const [entryType, setEntryType] = useState<EntryType>('deposit');
  const [editingEntry, setEditingEntry] = useState<SavingsEntry | null>(null);

  const [coinBurstId, setCoinBurstId] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lang: AppLanguage = state.settings.language ?? 'zh';
  const t = STRINGS[lang];

  // 注入开源手写中文字体（霞鹜文楷 LXGW WenKai Screen）与 Anthropic 同款风格开源英文字体（Source Serif 4 + Plus Jakarta Sans + Caveat）
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    const addStylesheet = (id: string, href: string) => {
      if (document.getElementById(id)) return;
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    };

    addStylesheet(
      'savejar-lxgw-wenkai',
      'https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-web/style.css'
    );
    addStylesheet(
      'savejar-anthropic-open-fonts',
      'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Klee+One:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500;8..60,600&display=swap'
    );

    const addMeta = (name: string, content: string) => {
      if (document.querySelector(`meta[name="${name}"]`)) return;
      const meta = document.createElement('meta');
      meta.name = name;
      meta.content = content;
      document.head.appendChild(meta);
    };
    addMeta('apple-mobile-web-app-capable', 'yes');
    addMeta('apple-mobile-web-app-title', 'SaveJar');
    addMeta('mobile-web-app-capable', 'yes');
    addMeta('theme-color', '#FAF9F5');
  }, []);

  // 按当前语言动态切换全局 Web 字体（跳过矢量图标字体）
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.title =
      lang === 'en'
        ? 'SaveJar · Paper Savings Journal'
        : '攒罐 SaveJar · 纸面攒钱簿';

    const styleId = 'savejar-dynamic-font';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    const baseFont =
      lang === 'en'
        ? '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif'
        : '"LXGW WenKai Screen", "Klee One", "KaiTi", "STKaiti", serif';

    styleEl.textContent = `
      body, #root, #root input, #root textarea, #root button {
        font-family: ${baseFont};
      }
      #root [dir="auto"]:not([style*="ionicons"]):not([style*="font-family"]) {
        font-family: ${baseFont};
      }
    `;
  }, [lang]);

  const showToast = useCallback(
    (message: string, tone: ToastState['tone'] = 'success') => {
      setToast({ message, tone });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        setToast(null);
      }, 2400);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedJarId) {
        setSelectedJarId(null);
        return true;
      }
      if (activeTab !== 'jars') {
        setActiveTab('jars');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedJarId, activeTab]);

  const openCreateJar = () => {
    setEditingJar(null);
    setJarFormVisible(true);
  };

  const openEditJar = (jar: SavingsJar) => {
    setEditingJar(jar);
    setJarFormVisible(true);
  };

  const openEntryModal = (jarId?: string, type: EntryType = 'deposit') => {
    if (state.jars.length === 0) {
      showToast(lang === 'en' ? 'Create a jar first' : '先摆上一只存钱罐吧', 'info');
      openCreateJar();
      return;
    }
    setEditingEntry(null);
    setEntryJarId(jarId);
    setEntryType(type);
    setEntryModalVisible(true);
  };

  const openEditEntry = (entry: SavingsEntry) => {
    setEditingEntry(entry);
    setEntryJarId(entry.jarId);
    setEntryType(entry.type);
    setEntryModalVisible(true);
  };

  const handleJumpScreen = (
    screen: 'jars' | 'detail' | 'ledger' | 'stats' | 'settings'
  ) => {
    if (screen === 'detail') {
      const firstId = state.jars[0]?.id ?? null;
      if (firstId) {
        setSelectedJarId(firstId);
      } else {
        setSelectedJarId(null);
        setActiveTab('jars');
        showToast(
          lang === 'en'
            ? 'No jars yet — load a sample scenario first'
            : '当前还没有罐子，先切回示例场景试试',
          'info'
        );
      }
      return;
    }
    setSelectedJarId(null);
    setActiveTab(screen);
  };

  const handleSelectLanguage = (nextLang: AppLanguage) => {
    if (nextLang === lang) return;
    updateSettings({
      language: nextLang,
      currencySymbol: nextLang === 'en' ? '$' : '¥',
    });
    showToast(
      nextLang === 'en'
        ? 'English Edition · Source Serif 4 + Plus Jakarta Sans'
        : '中文手写版 · 霞鹜文楷',
      'info'
    );
  };

  const handleLoadScenario = (scenario: 'demo' | 'celebrate' | 'empty') => {
    loadScenario(scenario);
    setSelectedJarId(null);
    setActiveTab('jars');
    const msg =
      lang === 'en'
        ? scenario === 'celebrate'
          ? 'Loaded: Goal Reached celebration scene'
          : scenario === 'empty'
            ? 'Loaded: Fresh empty desk'
            : 'Loaded: 3 sample jars'
        : scenario === 'celebrate'
          ? '已切换：含攒满罐子的庆祝场景'
          : scenario === 'empty'
            ? '已切换：全新安装的空状态'
            : '已切换：日常 3 只存钱罐场景';
    showToast(msg, 'info');
  };

  if (!ready || !fontsLoaded) {
    return (
      <View style={[styles.loader, { backgroundColor: palette.bg }]}>
        <ActivityIndicator size="large" color={palette.cta} />
        <Text style={[styles.loaderText, { color: palette.text2 }]}>
          {t.loadingBook}
        </Text>
      </View>
    );
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'jars', label: t.tabs.jars },
    { key: 'ledger', label: t.tabs.ledger },
    { key: 'stats', label: t.tabs.stats },
    { key: 'settings', label: t.tabs.settings },
  ];

  const pageKey = selectedJarId ? `detail_${selectedJarId}` : activeTab;

  const appContent = (
    <SafeAreaView
      style={[styles.appFrame, { backgroundColor: palette.bg }]}
      edges={Platform.OS === 'web' ? [] : ['top', 'bottom']}
    >
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <CoinDropOverlay burstId={coinBurstId} palette={palette} />
      <ToastBanner toast={toast} palette={palette} />

      <View style={styles.screenArea}>
        <PageFadeSlide pageKey={pageKey}>
          {selectedJarId ? (
            <JarDetailScreen
              jarId={selectedJarId}
              onBack={() => setSelectedJarId(null)}
              onEditJar={openEditJar}
              onOpenEntry={(id, type) => openEntryModal(id, type)}
              onEditEntry={openEditEntry}
              onToast={showToast}
            />
          ) : activeTab === 'jars' ? (
            <JarsScreen
              onOpenJar={(id) => setSelectedJarId(id)}
              onCreateJar={openCreateJar}
              onQuickDeposit={(id) => openEntryModal(id, 'deposit')}
            />
          ) : activeTab === 'ledger' ? (
            <LedgerScreen
              onAddEntry={() => openEntryModal(undefined, 'deposit')}
              onEditEntry={openEditEntry}
              onToast={showToast}
            />
          ) : activeTab === 'stats' ? (
            <StatsScreen />
          ) : (
            <SettingsScreen onToast={showToast} />
          )}
        </PageFadeSlide>
      </View>

      {!selectedJarId && (
        <View style={{ backgroundColor: palette.bg }}>
          <InkHair color={palette.text} seed={3} />
          <View style={styles.tabBar}>
            {tabs.map((tab, idx) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={styles.tabItem}
                >
                  <InkTabIcon name={tab.key} active={active} palette={palette} />
                  <Text
                    style={[
                      styles.tabLabel,
                      {
                        color: active ? palette.text : palette.text2,
                        fontWeight: active ? '600' : '400',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                  <InkUnder
                    on={active}
                    width={24}
                    color={palette.accent}
                    seed={idx + 2}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <JarFormModal
        visible={jarFormVisible}
        palette={palette}
        lang={lang}
        currencySymbol={state.settings.currencySymbol}
        editingJar={editingJar}
        onClose={() => setJarFormVisible(false)}
        onSubmit={(values) => {
          if (editingJar) {
            updateJar({
              id: editingJar.id,
              name: values.name,
              icon: values.icon,
              color: values.color,
              targetAmount: values.targetAmount,
              targetDate: values.targetDate,
              note: values.note,
            });
            showToast(
              lang === 'en'
                ? `Updated "${values.name}"`
                : `已改好「${values.name}」`
            );
          } else {
            createJar(values);
            if (values.initialAmount && values.initialAmount > 0) {
              setCoinBurstId((n) => n + 1);
            }
            showToast(
              lang === 'en'
                ? `Added jar "${values.name}"`
                : `摆上了一只新罐子「${values.name}」`
            );
          }
          setJarFormVisible(false);
        }}
      />

      <EntryModal
        visible={entryModalVisible}
        palette={palette}
        lang={lang}
        currencySymbol={state.settings.currencySymbol}
        jarSummaries={jarSummaries}
        initialJarId={entryJarId}
        initialType={entryType}
        editingEntry={editingEntry}
        onClose={() => {
          setEntryModalVisible(false);
          setEditingEntry(null);
        }}
        onSubmit={(values) => {
          const jarName =
            state.jars.find((j) => j.id === values.jarId)?.name ??
            (lang === 'en' ? 'Jar' : '存钱罐');
          const amt = formatMoney(values.amount, state.settings.currencySymbol);
          if (values.id) {
            updateEntry({
              id: values.id,
              jarId: values.jarId,
              type: values.type,
              amount: values.amount,
              date: values.date,
              note: values.note,
            });
            showToast(
              lang === 'en'
                ? `Updated entry (${amt})`
                : `已修改记录（${amt}）`
            );
          } else {
            addEntry(values);
            if (values.type === 'deposit') {
              setCoinBurstId((n) => n + 1);
            }
            showToast(
              lang === 'en'
                ? `${values.type === 'deposit' ? 'Dropped' : 'Withdrew'} ${amt} · ${jarName}`
                : `已向「${jarName}」${values.type === 'deposit' ? '存入' : '取出'} ${amt}`
            );
          }
          setEntryModalVisible(false);
          setEditingEntry(null);
        }}
      />
    </SafeAreaView>
  );

  return (
    <PreviewStudio
      palette={palette}
      lang={lang}
      themeMode={state.settings.themeMode}
      activeScreen={selectedJarId ? 'detail' : activeTab}
      skyOverride={skyOverride}
      skyIsNight={effectiveNow.night}
      onSelectLanguage={handleSelectLanguage}
      onSelectTheme={(mode) => updateSettings({ themeMode: mode })}
      onSetSkyOverride={setSkyOverride}
      onTriggerCoinBurst={() => {
        setCoinBurstId((n) => n + 1);
        showToast(t.coinBurstToast);
      }}
      onLoadScenario={handleLoadScenario}
      onJumpScreen={handleJumpScreen}
    >
      {appContent}
    </PreviewStudio>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SavingsProvider>
        <SkyProvider>
          <MainApp />
        </SkyProvider>
      </SavingsProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appFrame: {
    flex: 1,
    width: '100%',
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 13.5,
  },
  screenArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    paddingTop: 6,
    paddingBottom: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  tabLabel: {
    fontSize: 11,
  },
});
