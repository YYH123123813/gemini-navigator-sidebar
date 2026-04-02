# Gemini Navigator — Sidebar TOC

> 🧭 为 Google Gemini 打造的对话导航侧边栏 Chrome 扩展

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

## ✨ 功能特性

| 功能 | 描述 |
|---|---|
| 📋 **自动目录提取** | 自动识别页面中所有用户提问，提取前 15 个字作为导航标题 |
| 🎯 **平滑滚动定位** | 点击标题，页面平滑滚动到对应提问位置 + 高亮闪烁提示 |
| 🔄 **实时同步** | MutationObserver 监听 DOM 变化，新对话自动出现在导航栏 |
| 🌗 **主题适配** | 自动检测并跟随 Gemini 的深色/浅色模式 |
| 🔒 **样式隔离** | Shadow DOM 注入，不会污染 Gemini 原始样式 |
| 🧊 **毛玻璃风格** | 半透明磨砂质感侧边栏，美观不遮挡 |
| 🔍 **搜索过滤** | 实时搜索框，按完整提问文本过滤导航项 |
| 📍 **滚动追踪** | 自动高亮当前正在阅读的提问对应的导航项 |
| ⬆️⬇️ **快速滚动** | 一键滚动到页面顶部/底部 |
| 📄 **导出对话** | 一键导出完整对话为 Markdown 文件下载 |
| 📊 **字数统计** | 底部实时显示对话总字符数和词数 |
| 📋 **快速复制** | 鼠标悬浮在回复右上角显示复制按钮，一键复制回复内容 |
| 📐 **宽度调节** | 滑块自由调节对话区宽度（50%~100%），双击重置 |
| 🔠 **字体大小** | 滑块调节对话字体大小（12px~24px），双击恢复默认 |
| 📖 **阅读模式** | 隐藏 Gemini 左侧导航，享受全屏阅读体验 |
| 🛑 **禁止自动滚动** | 阻止 Gemini 在生成回复时自动滚动到底部 |
| 🗂 **折叠长回复** | 一键折叠所有超长回复为 200px 预览，点击可展开 |
| ⌨️ **键盘快捷键** | 全套快捷键，无需鼠标操作 |

## ⌨️ 键盘快捷键

| 快捷键 | 功能 |
|---|---|
| `Alt + S` | 开关侧边栏 |
| `Alt + F` | 聚焦搜索框（如果关闭则自动打开侧边栏） |
| `Alt + ↑` | 跳转上一个提问（循环） |
| `Alt + ↓` | 跳转下一个提问（循环） |
| `Alt + Home` | 滚动到页面顶部 |
| `Alt + End` | 滚动到页面底部 |
| `Alt + E` | 导出当前对话为 Markdown |
| `Alt + I` | 聚焦输入框并滚动到底部 |
| `Ctrl/Cmd + F` | 聚焦搜索框（仅侧边栏打开时） |
| `Escape` | 清除搜索 → 关闭侧边栏（两级退出） |

## 📦 安装方法

### 开发者模式加载（推荐）

1. **下载源码**
   ```bash
   git clone <repo-url>
   # 或直接下载 ZIP 解压
   ```

2. **打开 Chrome 扩展管理页面**
   - 在地址栏输入 `chrome://extensions/`
   - 或点击菜单 → 更多工具 → 扩展程序

3. **开启开发者模式**
   - 点击页面右上角的 **「开发者模式」** 开关

4. **加载已解压的扩展程序**
   - 点击 **「加载已解压的扩展程序」** 按钮
   - 选择本项目的根目录（包含 `manifest.json` 的文件夹）

5. **访问 Gemini**
   - 打开 [gemini.google.com](https://gemini.google.com)
   - 侧边栏的收起/展开按钮会出现在页面右侧

## 🎮 使用方法

1. 在 Gemini 页面右侧找到 **蓝色箭头按钮** `◀`
2. 点击展开导航侧边栏（或按 `Alt + S`）
3. 发送消息后，导航标题会自动出现
4. **点击任意标题** → 页面平滑滚动到对应提问，并闪烁高亮
5. **搜索框** → 输入关键词实时过滤导航项
6. **顶部/底部按钮** → 快速滚动到页面首尾
7. 滚动页面时，当前可见提问会在侧边栏中高亮标记

## 🔧 调试方法

### 查看 Console 日志

1. 在 Gemini 页面按 `F12` 打开 DevTools
2. 切换到 **Console** 标签
3. 搜索 `[GeminiNav]` 查看扩展日志：
   ```
   [GeminiNav] ✅ All steps loaded — extension active.
   [GeminiNav] ✅ MutationObserver attached to chat container.
   [GeminiNav] Theme → dark
   ```

### 检查 Shadow DOM

1. 在 DevTools → **Elements** 标签
2. 搜索 `#gemini-nav-host`
3. 展开 `#shadow-root (closed)` 查看侧边栏结构
   > 注：closed 模式下可能需要在 DevTools Settings 中启用 "Show user agent shadow DOM"

### 常见问题

| 问题 | 解决方案 |
|---|---|
| 侧边栏不出现 | 刷新页面，检查扩展是否已启用 |
| 导航为空 | 确保你已发送至少一条消息 |
| 样式异常 | 检查 Console 是否有 `Failed to load styles` 错误 |
| 更新代码后无效果 | 在 `chrome://extensions/` 点击扩展卡片上的 **刷新** 按钮 |

## 📁 文件结构

```
gemini-sidebar-extension/
├── manifest.json       # Chrome Extension 配置 (Manifest V3)
├── content.js          # 核心逻辑：DOM 抓取、滚动、MutationObserver
├── styles.css          # 侧边栏样式：毛玻璃、动画、主题变量
├── icons/
│   ├── icon16.png      # 扩展图标 (16×16)
│   ├── icon48.png      # 扩展图标 (48×48)
│   └── icon128.png     # 扩展图标 (128×128)
└── README.md           # 本文件
```

## 🏗️ 技术架构

```
┌──────────────────────────────────────────────────┐
│  Gemini Page (gemini.google.com)                 │
│                                                  │
│  ┌─────────────────┐  ┌───────────────────────┐  │
│  │ Chat Container  │  │ Shadow DOM Host       │  │
│  │ (infinite-      │  │ #gemini-nav-host      │  │
│  │  scroller)      │  │                       │  │
│  │                 │  │ ┌───────────────────┐ │  │
│  │ ┌─user-query──┐ │  │ │  Sidebar          │ │  │
│  │ │ Prompt 1    │ │◀─┤ │  ├─ 🔍 Search     │ │  │
│  │ └─────────────┘ │  │ │  ├─ Item 1 ●      │ │  │
│  │ ┌─user-query──┐ │  │ │  ├─ Item 2        │ │  │
│  │ │ Prompt 2    │ │◀─┤ │  ├─ Item 3        │ │  │
│  │ └─────────────┘ │  │ │  ├─ ⬆ Top ⬇ Bot  │ │  │
│  │ ···             │  │ │  └─ v1.0          │ │  │
│  └────────┬────────┘  └───────────────────────┘  │
│           │                                      │
│  MutationObserver      ──→ debounced refresh     │
│  IntersectionObserver  ──→ active scroll track   │
│  ThemeObserver         ──→ dark/light toggle     │
│  Route Poller          ──→ SPA navigation detect │
│  Keyboard Handler      ──→ Alt+S/F/↑/↓/Home/End │
└──────────────────────────────────────────────────┘
```

## 📄 License

MIT © 2026
