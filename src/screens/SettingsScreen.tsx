import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeMode, WebDavConfig } from '../types/savings';
import { useSavings } from '../store/SavingsContext';
import { CURRENCY_OPTIONS } from '../theme/tokens';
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
    onToast('WebDAV 配置已保存到本机', 'success');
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
      setDavStatus('备份已成功上传到 WebDAV');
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
        `${mode === 'replace' ? '覆盖恢复' : '智能合并'}成功：${res.jarCount} 个存钱罐、${res.entryCount} 笔记录`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导入失败', 'error');
    } finally {
      setPendingImport(null);
    }
  };

  const THEME_OPTIONS: { key: ThemeMode; label: string }[] = [
    { key: 'system', label: '跟随系统' },
    { key: 'light', label: '浅色' },
    { key: 'dark', label: '深色' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: palette.text }]}>设置与备份</Text>
      <Text style={[styles.subtitle, { color: palette.textMuted }]}>
        数据完全归你所有，支持本地导出与自托管 WebDAV 同步
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          外观与偏好
        </Text>

        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
          主题外观
        </Text>
        <View style={styles.chipRow}>
          {THEME_OPTIONS.map((opt) => {
            const active = state.settings.themeMode === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => updateSettings({ themeMode: opt.key })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? palette.primary
                      : palette.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : palette.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
          货币符号
        </Text>
        <View style={styles.chipRow}>
          {CURRENCY_OPTIONS.map((c) => {
            const active = state.settings.currencySymbol === c.symbol;
            return (
              <Pressable
                key={c.symbol}
                onPress={() => updateSettings({ currencySymbol: c.symbol })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? palette.primary
                      : palette.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : palette.textSecondary },
                  ]}
                >
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[styles.switchRow, { borderTopColor: palette.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: palette.text }]}>
              隐私遮罩模式
            </Text>
            <Text style={[styles.switchSub, { color: palette.textMuted }]}>
              隐藏首页与统计页中的具体金额数字
            </Text>
          </View>
          <Switch
            value={state.settings.hideAmounts}
            onValueChange={(val) => updateSettings({ hideAmounts: val })}
            trackColor={{ false: palette.border, true: palette.primary }}
          />
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          本地备份与导出
        </Text>
        <Text style={[styles.cardDesc, { color: palette.textMuted }]}>
          支持导出完整 JSON 备份用于换机恢复，或导出 CSV 明细与记账软件/表格对账。
        </Text>

        <View style={styles.buttonGrid}>
          <Pressable
            onPress={handleExportJson}
            disabled={busyAction !== null}
            style={[
              styles.actionBtn,
              { backgroundColor: palette.primarySoft },
            ]}
          >
            <Ionicons
              name="download-outline"
              size={18}
              color={palette.primary}
            />
            <Text style={[styles.actionBtnText, { color: palette.primary }]}>
              导出 JSON 备份
            </Text>
          </Pressable>

          <Pressable
            onPress={handleExportCsv}
            disabled={busyAction !== null}
            style={[
              styles.actionBtn,
              { backgroundColor: palette.surfaceMuted },
            ]}
          >
            <Ionicons
              name="document-text-outline"
              size={18}
              color={palette.text}
            />
            <Text style={[styles.actionBtnText, { color: palette.text }]}>
              导出 CSV 明细
            </Text>
          </Pressable>

          <Pressable
            onPress={handlePickImportJson}
            disabled={busyAction !== null}
            style={[
              styles.actionBtnFull,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons
              name="push-outline"
              size={18}
              color={palette.text}
            />
            <Text style={[styles.actionBtnText, { color: palette.text }]}>
              从 JSON 备份文件导入恢复
            </Text>
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          WebDAV 云同步
        </Text>
        <Text style={[styles.cardDesc, { color: palette.textMuted }]}>
          直接连接你自己的坚果云、Nextcloud 或 NAS，零服务器费用且不经任何第三方中转。
        </Text>

        <View style={styles.chipRow}>
          {WEBDAV_PRESETS.map((preset) => (
            <Pressable
              key={preset.id}
              onPress={() => {
                setDavForm((prev) => ({
                  ...prev,
                  serverUrl: preset.serverUrl,
                  remotePath: prev.remotePath || preset.remotePath,
                }));
                setDavHint(preset.hint);
              }}
              style={[
                styles.chip,
                { backgroundColor: palette.surfaceMuted },
              ]}
            >
              <Text style={[styles.chipText, { color: palette.text }]}>
                {preset.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.hintBox, { color: palette.textSecondary }]}>
          提示：{davHint}
        </Text>

        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
          服务器地址 (URL)
        </Text>
        <TextInput
          value={davForm.serverUrl}
          onChangeText={(v) => setDavForm((p) => ({ ...p, serverUrl: v }))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://dav.jianguoyun.com/dav/"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              color: palette.text,
              backgroundColor: palette.surfaceMuted,
              borderColor: palette.border,
            },
          ]}
        />

        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
          远程备份路径
        </Text>
        <TextInput
          value={davForm.remotePath}
          onChangeText={(v) => setDavForm((p) => ({ ...p, remotePath: v }))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="SaveJar/savejar-backup.json"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              color: palette.text,
              backgroundColor: palette.surfaceMuted,
              borderColor: palette.border,
            },
          ]}
        />

        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
          账号 / 用户名
        </Text>
        <TextInput
          value={davForm.username}
          onChangeText={(v) => setDavForm((p) => ({ ...p, username: v }))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="邮箱或 WebDAV 用户名"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              color: palette.text,
              backgroundColor: palette.surfaceMuted,
              borderColor: palette.border,
            },
          ]}
        />

        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
          应用专用密码
        </Text>
        <View style={styles.passwordWrap}>
          <TextInput
            value={davForm.password}
            onChangeText={(v) => setDavForm((p) => ({ ...p, password: v }))}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="填入第三方应用密码（手机端安全加密存储）"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              {
                flex: 1,
                color: palette.text,
                backgroundColor: palette.surfaceMuted,
                borderColor: palette.border,
              },
            ]}
          />
          <Pressable
            onPress={() => setShowPassword((v) => !v)}
            style={[
              styles.eyeBtn,
              {
                backgroundColor: palette.surfaceMuted,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={palette.textSecondary}
            />
          </Pressable>
        </View>

        <View style={styles.davActionGrid}>
          <Pressable
            onPress={handleSaveDav}
            disabled={busyAction !== null}
            style={[
              styles.actionBtn,
              { backgroundColor: palette.surfaceMuted },
            ]}
          >
            <Text style={[styles.actionBtnText, { color: palette.text }]}>
              保存配置
            </Text>
          </Pressable>
          <Pressable
            onPress={handleTestDav}
            disabled={busyAction !== null}
            style={[
              styles.actionBtn,
              { backgroundColor: palette.surfaceMuted },
            ]}
          >
            {busyAction === 'dav_test' ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                测试连接
              </Text>
            )}
          </Pressable>
          <Pressable
            onPress={handleUploadDav}
            disabled={busyAction !== null}
            style={[styles.actionBtn, { backgroundColor: palette.primary }]}
          >
            {busyAction === 'dav_upload' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                上传备份
              </Text>
            )}
          </Pressable>
          <Pressable
            onPress={handleDownloadDav}
            disabled={busyAction !== null}
            style={[
              styles.actionBtn,
              {
                backgroundColor: palette.surface,
                borderColor: palette.primary,
                borderWidth: 1,
              },
            ]}
          >
            {busyAction === 'dav_download' ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                从云端恢复
              </Text>
            )}
          </Pressable>
        </View>

        {davStatus ? (
          <Text style={[styles.statusText, { color: palette.textSecondary }]}>
            {davStatus}
          </Text>
        ) : null}

        {webDavConfig.lastSyncedAt ? (
          <Text style={[styles.syncMeta, { color: palette.textMuted }]}>
            上次{webDavConfig.lastSyncDirection === 'download' ? '恢复' : '上传'}
            ：{new Date(webDavConfig.lastSyncedAt).toLocaleString()}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          数据管理与关于
        </Text>
        <View style={styles.dangerRow}>
          <Pressable
            onPress={() => setConfirmReset(true)}
            style={[
              styles.actionBtn,
              { backgroundColor: palette.surfaceMuted },
            ]}
          >
            <Text style={[styles.actionBtnText, { color: palette.text }]}>
              载入示例数据
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setConfirmClear(true)}
            style={[
              styles.actionBtn,
              { backgroundColor: palette.dangerSoft },
            ]}
          >
            <Text style={[styles.actionBtnText, { color: palette.danger }]}>
              清空全部数据
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.aboutText, { color: palette.textMuted }]}>
          SaveJar 攒罐 v1.0.0 · MIT 开源协议 · 纯本地存储，不收集任何个人财务数据。
        </Text>
      </View>

      {pendingImport && (
        <View style={styles.importOverlay}>
          <View
            style={[
              styles.importCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.importTitle, { color: palette.text }]}>
              确认导入备份
            </Text>
            <Text
              style={[styles.importMessage, { color: palette.textSecondary }]}
            >
              来源：{pendingImport.source}
              {'\n'}包含 {pendingImport.jarCount} 个存钱罐、
              {pendingImport.entryCount} 笔存取记录。请选择导入方式：
            </Text>
            <Pressable
              onPress={() => void applyPendingImport('merge')}
              style={[
                styles.importBtn,
                { backgroundColor: palette.primary },
              ]}
            >
              <Text style={styles.importBtnLight}>
                智能合并（保留现有数据并补全缺失记录）
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void applyPendingImport('replace')}
              style={[
                styles.importBtn,
                { backgroundColor: palette.dangerSoft },
              ]}
            >
              <Text style={[styles.importBtnText, { color: palette.danger }]}>
                完全覆盖恢复（替换为备份文件内容）
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPendingImport(null)}
              style={[
                styles.importBtn,
                { backgroundColor: palette.surfaceMuted },
              ]}
            >
              <Text style={[styles.importBtnText, { color: palette.text }]}>
                取消
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <ConfirmModal
        visible={confirmReset}
        palette={palette}
        title="载入示例数据"
        message="这会用 3 个示例存钱罐替换当前数据，方便体验功能。建议先导出当前备份。"
        confirmLabel="载入示例"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetToSampleData();
          onToast('已载入示例存钱罐数据', 'info');
        }}
      />

      <ConfirmModal
        visible={confirmClear}
        palette={palette}
        title="清空全部数据"
        message="将清空所有存钱罐与存取记录且不可撤销，确定继续吗？"
        confirmLabel="确认清空"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          clearAllData();
          onToast('已清空所有本地数据', 'info');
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
    padding: 16,
    paddingBottom: 36,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchSub: {
    fontSize: 12,
    marginTop: 2,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  davActionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  actionBtn: {
    width: '48.4%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  actionBtnFull: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  hintBox: {
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    gap: 8,
  },
  eyeBtn: {
    width: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 12,
    marginTop: 10,
    lineHeight: 18,
  },
  syncMeta: {
    fontSize: 11,
    marginTop: 6,
  },
  dangerRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    marginBottom: 14,
  },
  aboutText: {
    fontSize: 11,
    lineHeight: 17,
  },
  importOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  importCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  importTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  importMessage: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 4,
  },
  importBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  importBtnLight: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  importBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
