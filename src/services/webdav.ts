import type { WebDavConfig } from '../types/savings';

export interface WebDavPreset {
  id: string;
  name: string;
  serverUrl: string;
  remotePath: string;
  hint: string;
}

export const WEBDAV_PRESETS: WebDavPreset[] = [
  {
    id: 'jianguoyun',
    name: '坚果云',
    serverUrl: 'https://dav.jianguoyun.com/dav/',
    remotePath: 'SaveJar/savejar-backup.json',
    hint: '在坚果云网页端「账户信息 → 安全选项 → 第三方应用管理」中生成应用密码',
  },
  {
    id: 'nextcloud',
    name: 'Nextcloud',
    serverUrl: 'https://your-domain.com/remote.php/dav/files/username/',
    remotePath: 'SaveJar/savejar-backup.json',
    hint: '替换 your-domain.com 和 username 为你的 Nextcloud 实例与用户名',
  },
  {
    id: 'custom',
    name: '自定义 WebDAV',
    serverUrl: 'https://',
    remotePath: 'SaveJar/savejar-backup.json',
    hint: '支持 Alist、群晖 NAS、InfiniCLOUD 等标准 WebDAV 服务',
  },
];

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function encodeUtf8Base64(input: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i += 1) {
    let code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
        i += 1;
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }

  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;

    output += BASE64_CHARS[b1 >> 2];
    output += BASE64_CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    output +=
      i + 1 < bytes.length
        ? BASE64_CHARS[((b2 & 15) << 2) | (b3 >> 6)]
        : '=';
    output += i + 2 < bytes.length ? BASE64_CHARS[b3 & 63] : '=';
  }
  return output;
}

export function buildWebDavUrls(serverUrl: string, remotePath: string): {
  baseUrl: string;
  fileUrl: string;
  folderUrls: string[];
} {
  const trimmedBase = serverUrl.trim().replace(/\/+$/, '');
  if (!trimmedBase || !/^https?:\/\//i.test(trimmedBase)) {
    throw new Error('请输入以 http:// 或 https:// 开头的 WebDAV 服务器地址');
  }

  const cleanedPath = remotePath
    .trim()
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  if (!cleanedPath) {
    throw new Error('请输入远程备份文件路径，例如 SaveJar/savejar-backup.json');
  }

  const segments = cleanedPath.split('/').filter(Boolean);
  const encodedSegments = segments.map((s) => encodeURIComponent(s));
  const folderUrls: string[] = [];

  for (let i = 0; i < encodedSegments.length - 1; i += 1) {
    const prefix = encodedSegments.slice(0, i + 1).join('/');
    folderUrls.push(`${trimmedBase}/${prefix}/`);
  }

  return {
    baseUrl: `${trimmedBase}/`,
    fileUrl: `${trimmedBase}/${encodedSegments.join('/')}`,
    folderUrls,
  };
}

function buildAuthHeaders(config: WebDavConfig): Record<string, string> {
  if (!config.username.trim() || !config.password) {
    throw new Error('请填写 WebDAV 用户名和应用密码');
  }
  const token = encodeUtf8Base64(`${config.username.trim()}:${config.password}`);
  return {
    Authorization: `Basic ${token}`,
  };
}

function mapNetworkError(err: unknown): Error {
  if (err instanceof Error) {
    if (/Failed to fetch|Network request failed|CORS/i.test(err.message)) {
      return new Error(
        '网络请求失败。如果在浏览器预览中遇到跨域限制 (CORS)，请在手机端 App 中使用 WebDAV 同步，或使用本地 JSON 导出备份。'
      );
    }
    return err;
  }
  return new Error('WebDAV 请求失败，请检查网络和服务器配置');
}

export async function testWebDavConnection(config: WebDavConfig): Promise<string> {
  const { baseUrl } = buildWebDavUrls(config.serverUrl, config.remotePath);
  const headers = {
    ...buildAuthHeaders(config),
    Depth: '0',
  };

  try {
    const response = await fetch(baseUrl, {
      method: 'PROPFIND',
      headers,
    });

    if (response.status === 401 || response.status === 403) {
      throw new Error('认证失败（401/403），请检查用户名或应用专用密码');
    }
    if (response.status >= 200 && response.status < 300) {
      return '连接成功，WebDAV 服务可正常访问';
    }
    throw new Error(`服务器返回状态码 ${response.status}，请核对服务器地址`);
  } catch (err) {
    throw mapNetworkError(err);
  }
}

export async function uploadBackupToWebDav(
  config: WebDavConfig,
  jsonContent: string
): Promise<void> {
  const { fileUrl, folderUrls } = buildWebDavUrls(
    config.serverUrl,
    config.remotePath
  );
  const authHeaders = buildAuthHeaders(config);

  try {
    for (const folderUrl of folderUrls) {
      const mkcolRes = await fetch(folderUrl, {
        method: 'MKCOL',
        headers: authHeaders,
      });
      // 201 Created, 405 Method Not Allowed (already exists), 301/409 (exists on some servers)
      if (mkcolRes.status === 401 || mkcolRes.status === 403) {
        throw new Error('认证失败，无法创建备份目录');
      }
    }

    const putRes = await fetch(fileUrl, {
      method: 'PUT',
      headers: {
        ...authHeaders,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: jsonContent,
    });

    if (putRes.status === 401 || putRes.status === 403) {
      throw new Error('认证失败，请检查用户名和应用密码');
    }
    if (putRes.status < 200 || putRes.status >= 300) {
      throw new Error(`上传失败（HTTP ${putRes.status}）`);
    }
  } catch (err) {
    throw mapNetworkError(err);
  }
}

export async function downloadBackupFromWebDav(
  config: WebDavConfig
): Promise<string> {
  const { fileUrl } = buildWebDavUrls(config.serverUrl, config.remotePath);
  const authHeaders = buildAuthHeaders(config);

  try {
    const res = await fetch(fileUrl, {
      method: 'GET',
      headers: authHeaders,
    });

    if (res.status === 401 || res.status === 403) {
      throw new Error('认证失败，请检查用户名和应用密码');
    }
    if (res.status === 404) {
      throw new Error('云端尚未找到备份文件，请先执行一次上传备份');
    }
    if (!res.ok) {
      throw new Error(`下载失败（HTTP ${res.status}）`);
    }

    return await res.text();
  } catch (err) {
    throw mapNetworkError(err);
  }
}
