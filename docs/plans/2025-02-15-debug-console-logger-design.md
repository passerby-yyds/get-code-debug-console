# Debug Console Logger 设计文档

## 概述

捕获 VSCode 调试控制台日志，保存到本地文件并在输出通道显示。

## 架构

### 核心组件

1. **激活器** (`activate`) - 注册 DebugAdapterTrackerFactory
2. **追踪器** (`createDebugAdapterTracker`) - 拦截调试协议消息
3. **日志管理器** (`DebugLogManager`) - 负责输出通道和文件写入

### 数据流

```
调试会话启动
    ↓
DebugAdapterTrackerFactory 创建追踪器
    ↓
onDidSendMessage 拦截消息
    ↓
过滤 'output' 事件
    ↓
DebugLogManager 处理：
    ├─→ 写入输出通道
    └─→ 追加写入日志文件
```

## 核心类

### DebugLogManager

| 方法 | 职责 |
|------|------|
| `constructor(session)` | 初始化输出通道和日志文件路径 |
| `log(output, category)` | 同时写入输出通道和文件 |
| `dispose()` | 关闭文件句柄 |

## 文件路径

- **日志目录**：`<workspaceRoot>/debug-logs/`
- **日志文件**：`<workspaceRoot>/debug-logs/<session.id>.log`
- **回退**：无工作区时使用临时目录

## 消息过滤

```javascript
if (message.type === 'event' && message.event === 'output') {
    const outputText = message.body.output;
    const category = message.body.category; // console, stdout, stderr, telemetry
    logManager.log(outputText, category);
}
```

## 输出通道

- **名称**：`Debug Console Log`
- **格式**：`[category] 消息内容`
- **访问方式**：输出面板 → Debug Console Log

## 激活配置

```json
{
  "activationEvents": ["onDebug"]
}
```

## 实现方案

使用 `vscode.debug.registerDebugAdapterTrackerFactory('*')` 拦截所有调试会话的输出事件。
