import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AppLanguage, ThemeMode, WebDavConfig } from '../types/savings';
import { useSavings } from '../store/SavingsContext';
import { CURRENCY_OPTIONS, GAP, getFontFamily } from '../theme/tokens';
import { STRINGS } from '../i18n/translations';
import {
  exportEntriesToCsv,
  parseAndValidateBackup,
  serializeBackup,
} from '../domain/backup';
import { getTodayDateString } from '../domain/format';
import {
  exportTextFile,
  pickJsonBackupFile,
} from '../services/fileExport';
import {
  downloadBackupFromWebDav,
  testWebDavConnection,
  uploadBackupToWebDav,
  WEBDAV_PRESETS,
} from '../services/webdav';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  InkBox,
  InkBtn,
  InkChip,
  InkHair,
  InkSec,
} from '../ink/InkPrimitives';

interface SettingsScreenProps {
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SettingsScreen({ onToast }: SettingsScreenProps) {
  const {
    state,
    palette,
    webDavConfig,
    updateSettings,
    importBackupJson,
    resetToSampleData,
    clearAllData,
    updateWebDavConfig,
  } = useSavings();

  const [davForm, setDavForm] = useState<WebDavConfig>(webDavConfig);
  const [showPassword, setShowPassword] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [davStatus, setDavStatus] = useState<string>('');
  const [davHint, setDavHint] = useState<string>(WEBDAV_PRESETS[0].hint);

  const [pendingImport, setPendingImport] = useState<{
    source: string;
    rawJson: string;
    jarCount: number;
    entryCount: number;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setDavForm(webDavConfig);
  }, [webDavConfig]);

  const handleExportJson = async () => {
    try {
      setBusyAction('export_json');
      const json = serializeBackup(state);
      const filename = `savejar-backup-${getTodayDateString()}.json`;
      const msg = await exportTextFile(filename, json, 'application/json');
      onToast(msg, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导出失败', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      setBusyAction('export_csv');
      const csv = exportEntriesToCsv(state.jars, state.entries);
      const filename = `savejar-entries-${getTodayDateString()}.csv`;
      const msg = await exportTextFile(filename, csv, 'text/csv');
      onToast(msg, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导出 CSV 失败', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePickImportJson = async () => {
    try {
      const picked = await pickJsonBackupFile();
      if (!picked) return;
      const validated = parseAndValidateBackup(picked.content);
      setPendingImport({
        source: `本地文件「${picked.filename}」`,
        rawJson: picked.content,
        jarCount: validated.data.jars.length,
        entryCount: validated.data.entries.length,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : '备份文件解析失败', 'error');
    }
  };

  const handleSaveDav = async () => {
    await updateWebDavConfig(davForm);
    onToast('WebDAV 配置已留在本地', 'success');
  };

  const handleTestDav = async () => {
    try {
      setBusyAction('dav_test');
      setDavStatus('');
      await updateWebDavConfig(davForm);
      const message = await testWebDavConnection(davForm);
      setDavStatus(message);
      onToast(message, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '连接测试失败';
      setDavStatus(msg);
      onToast(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadDav = async () => {
    try {
      setBusyAction('dav_upload');
      setDavStatus('');
      const json = serializeBackup(state);
      await uploadBackupToWebDav(davForm, json);
      const syncedConfig: WebDavConfig = {
        ...davForm,
        lastSyncedAt: new Date().toISOString(),
        lastSyncDirection: 'upload',
      };
      await updateWebDavConfig(syncedConfig);
      setDavStatus('备份已稳稳传到 WebDAV');
      onToast('已上传最新备份到 WebDAV', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '上传备份失败';
      setDavStatus(msg);
      onToast(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadDav = async () => {
    try {
      setBusyAction('dav_download');
      setDavStatus('');
      const rawJson = await downloadBackupFromWebDav(davForm);
      const validated = parseAndValidateBackup(rawJson);
      setPendingImport({
        source: 'WebDAV 云端备份',
        rawJson,
        jarCount: validated.data.jars.length,
        entryCount: validated.data.entries.length,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '下载备份失败';
      setDavStatus(msg);
      onToast(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const applyPendingImport = async (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    try {
      const res = importBackupJson(pendingImport.rawJson, mode);
      if (pendingImport.source.includes('WebDAV')) {
        await updateWebDavConfig({
          ...davForm,
          lastSyncedAt: new Date().toISOString(),
          lastSyncDirection: 'download',
        });
      }
      onToast(
        `${mode === 'replace' ? '覆盖恢复' : '智能合并'}完成：${res.jarCount} 只罐子、${res.entryCount} 笔账`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导入失败', 'error');
    } finally {
      setPendingImport(null);
    }
  };

  const lang: AppLanguage = state.settings.language ?? 'zh';
  const t = STRINGS[lang];
  const displayFont = getFontFamily(lang, 'display');

  const THEME_OPTIONS: { key: ThemeMode; label: string }[] = [
    { key: 'system', label: t.themeSystem },
    { key: 'light', label: t.themeLight },
    { key: 'dark', label: t.themeDark },
  ];

  const handleSwitchLanguage = (nextLang: AppLanguage) => {
    if (nextLang === lang) return;
    updateSettings({
      language: nextLang,
      currencySymbol: nextLang === 'en' ? '$' : '¥',
    });
    onToast(
      nextLang === 'en'
        ? 'Switched to English Edition (Source Serif 4 + Plus Jakarta Sans)'
        : '已切回中文手写版（霞鹜文楷）',
      'info'
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.kicker, { color: palette.text2 }]}>
        {t.settingsKicker}
      </Text>
      <Text
        style={[
          styles.title,
          { color: palette.text, fontFamily: displayFont },
        ]}
      >
        {t.settingsTitle}
      </Text>

      <InkSec title={t.secPaper} palette={palette} seed={1} style={{ marginTop: 10 }} />

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {t.languageLabel}
      </Text>
      <View style={styles.chipRow}>
        <InkChip
          label="中文（霞鹜文楷手写）"
          on={lang === 'zh'}
          palette={palette}
          onPress={() => handleSwitchLanguage('zh')}
        />
        <InkChip
          label="English (Anthropic-style)"
          on={lang === 'en'}
          palette={palette}
          onPress={() => handleSwitchLanguage('en')}
        />
      </View>

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {t.themeLabel}
      </Text>
      <View style={styles.chipRow}>
        {THEME_OPTIONS.map((opt) => (
          <InkChip
            key={opt.key}
            label={opt.label}
            on={state.settings.themeMode === opt.key}
            palette={palette}
            onPress={() => updateSettings({ themeMode: opt.key })}
          />
        ))}
      </View>

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {t.currencyLabel}
      </Text>
      <View style={styles.chipRow}>
        {CURRENCY_OPTIONS.map((c) => (
          <InkChip
            key={c.symbol}
            label={c.label}
            on={state.settings.currencySymbol === c.symbol}
            palette={palette}
            onPress={() => updateSettings({ currencySymbol: c.symbol })}
          />
        ))}
      </View>

      <InkHair color={palette.line} seed={3} style={{ marginVertical: 14 }} />
      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.switchTitle, { color: palette.text }]}>
            {t.hideAmountsTitle}
          </Text>
          <Text style={[styles.switchSub, { color: palette.text2 }]}>
            {t.hideAmountsSub}
          </Text>
        </View>
        <Switch
          value={state.settings.hideAmounts}
          onValueChange={(val) => updateSettings({ hideAmounts: val })}
          trackColor={{ false: palette.line, true: palette.cta }}
        />
      </View>

      <InkSec title={t.secLocalBackup} palette={palette} seed={5} />
      <Text style={[styles.desc, { color: palette.text2 }]}>{t.backupDesc}</Text>
      <View style={styles.btnPair}>
        <InkBtn
          label={t.exportJson}
          palette={palette}
          primary
          disabled={busyAction !== null}
          onPress={handleExportJson}
          style={{ flex: 1 }}
        />
        <InkBtn
          label={t.exportCsv}
          palette={palette}
          disabled={busyAction !== null}
          onPress={handleExportCsv}
          style={{ flex: 1 }}
        />
      </View>
      <InkBtn
        label={t.importJson}
        palette={palette}
        disabled={busyAction !== null}
        onPress={handlePickImportJson}
        style={{ marginTop: 10 }}
      />

      <InkSec title={t.secWebDav} palette={palette} seed={7} />
      <Text style={[styles.desc, { color: palette.text2 }]}>{t.webDavDesc}</Text>
      <View style={styles.chipRow}>
        {WEBDAV_PRESETS.map((preset) => (
          <InkChip
            key={preset.id}
            label={preset.name}
            on={davForm.serverUrl === preset.serverUrl}
            palette={palette}
            onPress={() => {
              setDavForm((prev) => ({
                ...prev,
                serverUrl: preset.serverUrl,
                remotePath: prev.remotePath || preset.remotePath,
              }));
              setDavHint(preset.hint);
            }}
          />
        ))}
      </View>
      <Text style={[styles.hintBox, { color: palette.text2 }]}>
        {lang === 'en'
          ? 'Use an app-specific password (e.g. Nextcloud App Password or Jianguoyun 3rd-party password). Stored securely on device.'
          : davHint}
      </Text>

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {lang === 'en' ? 'Server URL' : '服务器地址'}
      </Text>
      <InkBox
        fill={palette.surface}
        line={palette.pen}
        strokeWidth={1.5}
        radius={12}
        seed={11}
        shiftX={0}
        shiftY={0}
      >
        <TextInput
          value={davForm.serverUrl}
          onChangeText={(v) => setDavForm((p) => ({ ...p, serverUrl: v }))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://dav.jianguoyun.com/dav/"
          placeholderTextColor={palette.text3}
          style={[styles.input, { color: palette.text }]}
        />
      </InkBox>

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {lang === 'en' ? 'Remote backup path' : '远程路径'}
      </Text>
      <InkBox
        fill={palette.surface}
        line={palette.pen}
        strokeWidth={1.5}
        radius={12}
        seed={12}
        shiftX={0}
        shiftY={0}
      >
        <TextInput
          value={davForm.remotePath}
          onChangeText={(v) => setDavForm((p) => ({ ...p, remotePath: v }))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="SaveJar/savejar-backup.json"
          placeholderTextColor={palette.text3}
          style={[styles.input, { color: palette.text }]}
        />
      </InkBox>

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {lang === 'en' ? 'Username / Email' : '账号'}
      </Text>
      <InkBox
        fill={palette.surface}
        line={palette.pen}
        strokeWidth={1.5}
        radius={12}
        seed={13}
        shiftX={0}
        shiftY={0}
      >
        <TextInput
          value={davForm.username}
          onChangeText={(v) => setDavForm((p) => ({ ...p, username: v }))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={lang === 'en' ? 'Email or WebDAV username' : '邮箱或 WebDAV 用户名'}
          placeholderTextColor={palette.text3}
          style={[styles.input, { color: palette.text }]}
        />
      </InkBox>

      <Text style={[styles.fieldLabel, { color: palette.text2 }]}>
        {lang === 'en' ? 'App Password' : '应用专用密码'}
      </Text>
      <View style={styles.passwordWrap}>
        <InkBox
          fill={palette.surface}
          line={palette.pen}
          strokeWidth={1.5}
          radius={12}
          seed={14}
          shiftX={0}
          shiftY={0}
          style={{ flex: 1 }}
        >
          <TextInput
            value={davForm.password}
            onChangeText={(v) => setDavForm((p) => ({ ...p, password: v }))}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={
              lang === 'en'
                ? 'App password (stored encrypted on mobile)'
                : '第三方应用密码（手机端安全加密存）'
            }
            placeholderTextColor={palette.text3}
            style={[styles.input, { color: palette.text }]}
          />
        </InkBox>
        <Pressable
          onPress={() => setShowPassword((v) => !v)}
          style={styles.eyeWrap}
        >
          <Ionicons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={19}
            color={palette.text2}
          />
        </Pressable>
      </View>

      <View style={[styles.btnPair, { marginTop: 14 }]}>
        <InkBtn
          label={t.saveConfig}
          palette={palette}
          small
          disabled={busyAction !== null}
          onPress={handleSaveDav}
          style={{ flex: 1 }}
        />
        <InkBtn
          label={
            busyAction === 'dav_test'
              ? lang === 'en'
                ? 'Testing…'
                : '测试中…'
              : t.testConn
          }
          palette={palette}
          small
          disabled={busyAction !== null}
          onPress={handleTestDav}
          style={{ flex: 1 }}
        />
      </View>
      <View style={[styles.btnPair, { marginTop: 10 }]}>
        <InkBtn
          label={
            busyAction === 'dav_upload'
              ? lang === 'en'
                ? 'Uploading…'
                : '上传中…'
              : t.uploadBackup
          }
          palette={palette}
          accent
          small
          disabled={busyAction !== null}
          onPress={handleUploadDav}
          style={{ flex: 1 }}
        />
        <InkBtn
          label={
            busyAction === 'dav_download'
              ? lang === 'en'
                ? 'Pulling…'
                : '拉取中…'
              : t.restoreCloud
          }
          palette={palette}
          primary
          small
          disabled={busyAction !== null}
          onPress={handleDownloadDav}
          style={{ flex: 1 }}
        />
      </View>

      {davStatus ? (
        <Text style={[styles.statusText, { color: palette.text }]}>
          {davStatus}
        </Text>
      ) : null}
      {webDavConfig.lastSyncedAt ? (
        <Text style={[styles.syncMeta, { color: palette.text3 }]}>
          {lang === 'en'
            ? `Last ${webDavConfig.lastSyncDirection === 'download' ? 'restore' : 'upload'}: `
            : `上次${webDavConfig.lastSyncDirection === 'download' ? '恢复' : '上传'}：`}
          {new Date(webDavConfig.lastSyncedAt).toLocaleString()}
        </Text>
      ) : null}

      <InkSec title={t.secAbout} palette={palette} seed={9} />
      <View style={styles.btnPair}>
        <InkBtn
          label={t.loadSample}
          palette={palette}
          small
          onPress={() => setConfirmReset(true)}
          style={{ flex: 1 }}
        />
        <InkBtn
          label={t.clearAll}
          palette={palette}
          danger
          small
          onPress={() => setConfirmClear(true)}
          style={{ flex: 1 }}
        />
      </View>

      <Text style={[styles.aboutText, { color: palette.text3 }]}>
        SaveJar · MIT Open Source · github.com/Lee-Chujiu/savejar
      </Text>

      {pendingImport && (
        <View style={styles.importOverlay}>
          <InkBox
            fill={palette.sheet}
            line={palette.text}
            strokeWidth={2.0}
            radius={18}
            seed={31}
            shiftX={2.5}
            shiftY={3}
            style={{ width: '100%', maxWidth: 360 }}
            contentStyle={styles.importCard}
          >
            <Text
              style={[
                styles.importTitle,
                { color: palette.text, fontFamily: displayFont },
              ]}
            >
              {lang === 'en' ? 'How to import this backup?' : '怎么把这份备份合进来？'}
            </Text>
            <Text style={[styles.importMessage, { color: palette.text2 }]}>
              {lang === 'en'
                ? `Source: ${pendingImport.source}\nContains ${pendingImport.jarCount} jars and ${pendingImport.entryCount} entries.`
                : `来源：${pendingImport.source}\n里面有 ${pendingImport.jarCount} 只罐子、${pendingImport.entryCount} 笔账。`}
            </Text>
            <InkBtn
              label={
                lang === 'en'
                  ? 'Smart merge (keep existing + add missing)'
                  : '智能合并（保留现有并补全）'
              }
              palette={palette}
              accent
              onPress={() => void applyPendingImport('merge')}
            />
            <InkBtn
              label={lang === 'en' ? 'Replace all local data' : '完全覆盖恢复'}
              palette={palette}
              danger
              onPress={() => void applyPendingImport('replace')}
            />
            <InkBtn
              label={lang === 'en' ? 'Cancel' : '先不导了'}
              palette={palette}
              onPress={() => setPendingImport(null)}
            />
          </InkBox>
        </View>
      )}

      <ConfirmModal
        visible={confirmReset}
        palette={palette}
        title={lang === 'en' ? 'Load sample jars?' : '换回示例罐子？'}
        message={
          lang === 'en'
            ? 'This replaces current data with 3 sample jars. Export a backup first if needed.'
            : '这会用 3 只示例存钱罐替换现在的账本，建议先导出备份。'
        }
        confirmLabel={lang === 'en' ? 'Load samples' : '换回示例'}
        cancelLabel={lang === 'en' ? 'Cancel' : '再想想'}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetToSampleData();
          onToast(lang === 'en' ? 'Sample jars loaded' : '已载入示例罐子', 'info');
        }}
      />

      <ConfirmModal
        visible={confirmClear}
        palette={palette}
        title={lang === 'en' ? 'Clear all data?' : '清空全部数据？'}
        message={
          lang === 'en'
            ? 'All jars and entries will be permanently deleted and cannot be undone.'
            : '所有存钱罐和存取记录都会清空，且没法撤销。'
        }
        confirmLabel={lang === 'en' ? 'Clear all' : '确认清空'}
        cancelLabel={lang === 'en' ? 'Cancel' : '再想想'}
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          clearAllData();
          onToast(lang === 'en' ? 'All local data cleared' : '已清空本机账本', 'info');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: GAP.page,
    paddingTop: 18,
    paddingBottom: 42,
  },
  kicker: {
    fontSize: 12,
    marginBottom: 4,
  },
  title: {
    fontSize: 34,
    fontWeight: '500',
    lineHeight: 40,
    marginBottom: 8,
  },
  desc: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 12,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  switchSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  btnPair: {
    flexDirection: 'row',
    gap: 10,
  },
  hintBox: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  input: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyeWrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 12.5,
    marginTop: 10,
    lineHeight: 19,
  },
  syncMeta: {
    fontSize: 11.5,
    marginTop: 6,
  },
  aboutText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 24,
  },
  importOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(25,25,24,0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  importCard: {
    padding: 20,
    gap: 10,
  },
  importTitle: {
    fontSize: 19,
    fontWeight: '600',
  },
  importMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 4,
  },
});
