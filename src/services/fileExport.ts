import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

export async function exportTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<string> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return `已触发下载 ${filename}`;
  }

  const targetFile = new File(Paths.cache, filename);
  if (targetFile.exists) {
    targetFile.delete();
  }
  targetFile.create({ overwrite: true });
  await targetFile.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(targetFile.uri, {
      mimeType,
      dialogTitle: `导出 ${filename}`,
    });
    return `已准备好导出文件 ${filename}`;
  }

  return `备份已保存到缓存目录：${targetFile.uri}`;
}

export async function pickJsonBackupFile(): Promise<{
  filename: string;
  content: string;
} | null> {
  if (Platform.OS === 'web') {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            filename: file.name,
            content: String(reader.result ?? ''),
          });
        };
        reader.onerror = () => reject(new Error('读取备份文件失败'));
        reader.readAsText(file, 'utf-8');
      };
      input.oncancel = () => resolve(null);
      input.click();
    });
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const file = new File(asset.uri);
  const content = await file.text();
  return {
    filename: asset.name ?? 'backup.json',
    content,
  };
}
