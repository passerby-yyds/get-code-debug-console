# get-code-debug-console

VSCode 扩展 — 捕获调试控制台输出，持久化到文件和 Output Channel。

## 项目目标

VSCode 调试控制台（Debug Console）的输出默认只存在于 IDE 面板中，调试结束即消失，无法回溯、检索或与其他工具联动。

**本扩展解决的核心问题：** 将调试控制台的输出持久化为结构化日志文件，使调试输出可追溯、可搜索、可对接下游工具。

## 核心价值

- **可追溯** — 调试会话的每一次输出都带时间戳和源文件路径，事后可完整回放
- **零侵入** — 不需要修改业务代码，不依赖 `console.log` 重定向，通过 VSCode Debug Adapter Protocol 直接捕获
- **语言无关** — 监听所有调试器（`*` 通配），Node.js、Python、Java、C++ 等均可使用
- **双通道输出** — 同时写入 Output Channel（实时查看）和日志文件（持久存储）
- **自动清理** — 扩展重启时自动删除上次缓存的日志文件，避免旧文件堆积

## 功能

- 监听所有调试会话（`*` 通配，支持任意语言调试器）
- 捕获 `output` 事件（console / stdout / stderr / telemetry）
- 双通道输出：
  - **Output Channel**：`Debug Console Log` 面板，带时间戳和分类标签
  - **文件**：写入 `<workspace>/debug-logs/session-<id>.log`，格式 `[timestamp] filepath: output`
- 每次 debug session 启动时自动清空对应日志文件
- 扩展重启时自动清理上次缓存的日志文件

## 日志格式

**Output Channel：**
```
[2026-05-14T13:45:00.000Z] [console] Hello World
```

**日志文件：**
```
[2026-05-14T13:45:00.000Z] /path/to/app.js: Hello World
```

## 安装

```bash
# 从 vsix 安装
code --install-extension get-code-debug-console-0.0.2.vsix
```

或手动安装：VSCode 中 `Extensions → ... → Install from VSIX`。

## 使用

1. 正常启动调试（F5）
2. 扩展自动激活，开始捕获调试控制台输出
3. 查看 `Output → Debug Console Log` 面板，或打开 `debug-logs/` 目录下的日志文件

## 开发

```bash
# 安装依赖
npm install

# 语法检查
npm run lint

# TypeScript 类型检查
npx tsc --noEmit

# 运行测试
npm test

# 打包
npx vsce package
```

按 F5 在 Extension Development Host 中调试扩展。

## 配置

无需额外配置。扩展通过 `onDebug` 激活事件自动启动。

## License

MIT
