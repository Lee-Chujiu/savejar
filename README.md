# 攒罐 SaveJar

一款**纯本地、隐私优先、零服务器成本**的跨平台目标存钱罐 APP（Android / iOS / Web），使用 **React Native + Expo + TypeScript** 构建。

> 记账负责记录过去花了什么，**攒罐**专注于面向未来的正向积累——为每一个心愿建立专属存钱罐。

## 核心特性

- **目标存钱罐管理**：为不同心愿（应急备用金、旅行基金、数码装备等）创建专属存钱罐，自定义图标、主题色、目标金额、预计日期与心愿备注。
- **智能攒钱节奏**：设定目标日期后，自动计算剩余天数、建议每日 / 每月攒钱金额；目标达成时触发庆祝状态，支持随时归档留念。
- **轻量存取记录**：支持快捷金额（`+50` / `+100` / `+200` / `+500` / 一键补齐剩余）、常用备注标签，按日期分组查看明细，支持关键词搜索与多维筛选。
- **可视化统计与里程碑**：近 6 个月净攒趋势图、各存钱罐占比分布、连续攒钱天数统计与 6 枚攒钱里程碑徽章。
- **隐私与外观**：支持浅色 / 深色 / 跟随系统主题、多币种符号切换、一键隐私遮罩隐藏金额。
- **本地导出 + WebDAV 云同步**：
  - 一键导出完整 **JSON 备份**（支持**智能合并**与**覆盖恢复**两种导入模式）
  - 一键导出 **CSV 明细**（带 UTF-8 BOM，Excel 直接打开不乱码，方便与开源记账软件对账）
  - 原生 **WebDAV** 同步（内置坚果云 / Nextcloud / 自定义 WebDAV 预设，移动端密码通过系统安全存储加密保存）

## 本地开发与运行

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器（扫码用 Expo Go 预览，或按 w 在浏览器打开）
npm start

# 直接启动 Web 端预览
npm run web

# 3. 类型检查与单元测试
npm run typecheck
npm test
```

## 自动构建 Android APK（GitHub Actions）

本仓库内置两个 GitHub Actions 工作流：

1. **CI 检查（`.github/workflows/ci.yml`）**：每次推送或 PR 自动执行 TypeScript 检查、单元测试和 Web 打包验证。
2. **Android APK 构建（`.github/workflows/android-apk.yml`）**：
   - 在 GitHub 仓库的 **Actions → Build Android APK** 页面点击 **Run workflow** 即可手动打包并下载最新 APK；
   - 推送版本标签（例如 `git tag v1.0.0 && git push origin v1.0.0`）时，会自动打包并创建 **GitHub Release** 附带可安装的 `.apk` 文件。

## 项目结构

```text
savejar/
├── App.tsx                       # 应用入口、导航壳与全局弹窗
├── src/
│   ├── types/savings.ts          # 核心数据模型定义
│   ├── theme/tokens.ts           # 浅色/深色主题色板与预设选项
│   ├── domain/                   # 纯函数领域层（计算、备份校验、格式化）
│   ├── services/                 # 本地存储、文件导入导出、WebDAV 客户端
│   ├── store/SavingsContext.tsx  # 全局状态管理
│   ├── components/               # 存钱罐卡片、图表、表单/存取弹窗
│   └── screens/                  # 主页、详情、明细、统计、设置页面
└── tests/domain.test.ts          # 领域逻辑与 WebDAV 单元测试
```

## 开源协议

基于 [MIT License](./LICENSE) 开源，欢迎 Fork、提 Issue 或提交 PR。
