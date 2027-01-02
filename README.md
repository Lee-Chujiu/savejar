# 攒罐 SaveJar

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)

一款**纯本地、隐私优先、暖纸墨手绘风**的跨平台目标存钱罐 APP（Android / iOS / Web），支持 **中文手写版（霞鹜文楷）** 与 **English Edition（Source Serif 4 + Plus Jakarta Sans）** 一键切换。

> 记账负责记录过去花了什么，**攒罐**专注于面向未来的正向积累——在窗边书桌上，为每一个心愿摆上一只专属存钱罐。

---

## 立即体验与下载（免费、免注册、零云端收集）

| 平台 | 使用方式 |
| --- | --- |
| **网页版 / 电脑预览台** | 直接打开 👉 **[https://lee-chujiu.github.io/savejar/](https://lee-chujiu.github.io/savejar/)** <br/>• 电脑打开：带真机外壳与天气/语言/场景控制台<br/>• 手机浏览器打开：自动隐藏控制条，可「添加到主屏幕」当轻量 App 使用 |
| **Android 安装包** | 前往 👉 **[GitHub Releases 下载最新 APK](https://github.com/Lee-Chujiu/savejar/releases)** <br/>使用永久固定证书签名，后续新版可直接覆盖安装、无需卸载、数据不丢失 |

> **隐私说明**：所有存钱罐、存取记录和设置都仅保存在你自己的设备本地（浏览器 `localStorage` / 手机本地存储），没有任何公共后端数据库，不同人的数据完全隔离。

---

## 核心特性

- **暖纸墨变宽铅笔手绘视觉**：采用 `#FAF9F5` 暖米纸面与 `#1C1B19` 暖黑纸面、8 种低饱和大地色系与程序化变宽手绘墨线（左上轻、右下吃墨重、首尾微微交叠，拒绝生硬等宽矢量框）。
- **实时动态手绘天气窗**：接入免费的 Open-Meteo 实时天气接口，支持 10 种天气（晴、多云、阴、小雨、大雨、雷雨闪电、飘雪积雪、雾气、大风、很热）与昼夜切换，4 fps 定格掉帧动画；点击窗子可查看 7 天手绘温度区间条与搜索全球城市。
- **双语 & 活人感字体**：
  - **中文版**：开源手写体 **霞鹜文楷（LXGW WenKai Screen）**
  - **English Edition**：开源人文衬线 **Source Serif 4** + **Plus Jakarta Sans** + **Caveat**
- **目标存钱罐与智能节奏**：设定目标金额与预计日期后，自动计算剩余天数、建议每天/每月存入额；支持快捷存入、投币欢庆动画、编辑、归档与明细搜索。
- **纯本地 + 导出 + WebDAV 云同步**：
  - 一键导出 **JSON 全量备份**（导入支持**智能合并**与**覆盖恢复**）与 **CSV 明细**（带 UTF-8 BOM，方便和你的开源记账 APP / Excel 对账）
  - 内置坚果云、Nextcloud 与自定义 **WebDAV** 同步，移动端密码通过系统安全存储加密保存

---

## 本地开发与自建预览

```bash
npm install
npm run preview     # 启动本地电脑预览台（Windows 也可直接双击 preview.bat）
npm run typecheck   # TypeScript 严格模式类型检查
npm test            # 运行核心领域逻辑单元测试
```

## 许可协议

基于 [MITNC-1.0（MIT + NO CLAUDE License）](./LICENSE) 发布（源码可用协议，明确排除 Anthropic / Claude 及相关主体，其余用户可自由使用、修改、分发与商用），欢迎 Star、Fork、提 Issue 或直接把预览链接分享给朋友使用！
