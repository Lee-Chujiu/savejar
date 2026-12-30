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
import { Ionicons } from '@expo/vector-icons';
import type { EntryType, SavingsJar } from './src/types/savings';
import { SavingsProvider, useSavings } from './src/store/SavingsContext';
import { JarsScreen } from './src/screens/JarsScreen';
import { JarDetailScreen } from './src/screens/JarDetailScreen';
import { LedgerScreen } from './src/screens/LedgerScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { JarFormModal } from './src/components/JarFormModal';
import { EntryModal } from './src/components/EntryModal';
import { ToastBanner, type ToastState } from './src/components/ToastBanner';
import { formatMoney } from './src/domain/format';

type TabKey = 'jars' | 'ledger' | 'stats' | 'settings';

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'jars', label: '存钱罐', icon: 'wallet-outline', activeIcon: 'wallet' },
  {
    key: 'ledger',
    label: '明细',
    icon: 'receipt-outline',
    activeIcon: 'receipt',
  },
  {
    key: 'stats',
    label: '统计',
    icon: 'bar-chart-outline',
    activeIcon: 'bar-chart',
  },
  {
    key: 'settings',
    label: '设置',
    icon: 'settings-outline',
    activeIcon: 'settings',
  },
];

function MainApp() {
  const {
    ready,
    state,
    palette,
    jarSummaries,
    createJar,
    updateJar,
    addEntry,
  } = useSavings();

  const [activeTab, setActiveTab] = useState<TabKey>('jars');
  const [selectedJarId, setSelectedJarId] = useState<string | null>(null);

  const [jarFormVisible, setJarFormVisible] = useState(false);
  const [editingJar, setEditingJar] = useState<SavingsJar | null>(null);

  const [entryModalVisible, setEntryModalVisible] = useState(false);
  const [entryJarId, setEntryJarId] = useState<string | undefined>(undefined);
  const [entryType, setEntryType] = useState<EntryType>('deposit');

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastState['tone'] = 'success') => {
      setToast({ message, tone });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        setToast(null);
      }, 2800);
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
      showToast('请先创建一个存钱罐', 'info');
      openCreateJar();
      return;
    }
    setEntryJarId(jarId);
    setEntryType(type);
    setEntryModalVisible(true);
  };

  if (!ready) {
    return (
      <View style={[styles.loader, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text style={[styles.loaderText, { color: palette.textMuted }]}>
          正在加载本地存钱罐...
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.outerShell,
        { backgroundColor: Platform.OS === 'web' ? palette.surfaceMuted : palette.background },
      ]}
    >
      <SafeAreaView
        style={[
          styles.appFrame,
          { backgroundColor: palette.background, borderColor: palette.border },
        ]}
        edges={['top', 'bottom']}
      >
        <StatusBar style={palette.isDark ? 'light' : 'dark'} />
        <ToastBanner toast={toast} />

        <View style={styles.screenArea}>
          {selectedJarId ? (
            <JarDetailScreen
              jarId={selectedJarId}
              onBack={() => setSelectedJarId(null)}
              onEditJar={openEditJar}
              onOpenEntry={(id, type) => openEntryModal(id, type)}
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
              onToast={showToast}
            />
          ) : activeTab === 'stats' ? (
            <StatsScreen />
          ) : (
            <SettingsScreen onToast={showToast} />
          )}
        </View>

        {!selectedJarId && (
          <View
            style={[
              styles.tabBar,
              {
                backgroundColor: palette.tabBarBg,
                borderTopColor: palette.border,
              },
            ]}
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={styles.tabItem}
                >
                  <Ionicons
                    name={active ? tab.activeIcon : tab.icon}
                    size={21}
                    color={active ? palette.primary : palette.textMuted}
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      {
                        color: active ? palette.primary : palette.textMuted,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <JarFormModal
          visible={jarFormVisible}
          palette={palette}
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
              showToast(`已更新「${values.name}」`);
            } else {
              createJar(values);
              showToast(`已创建存钱罐「${values.name}」`);
            }
            setJarFormVisible(false);
          }}
        />

        <EntryModal
          visible={entryModalVisible}
          palette={palette}
          currencySymbol={state.settings.currencySymbol}
          jarSummaries={jarSummaries}
          initialJarId={entryJarId}
          initialType={entryType}
          onClose={() => setEntryModalVisible(false)}
          onSubmit={(values) => {
            addEntry(values);
            const jarName =
              state.jars.find((j) => j.id === values.jarId)?.name ?? '存钱罐';
            const verb = values.type === 'deposit' ? '存入' : '取出';
            showToast(
              `已向「${jarName}」${verb} ${formatMoney(values.amount, state.settings.currencySymbol)}`
            );
            setEntryModalVisible(false);
          }}
        />
      </SafeAreaView>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SavingsProvider>
        <MainApp />
      </SavingsProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    alignItems: 'center',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 13,
  },
  screenArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
  },
});
