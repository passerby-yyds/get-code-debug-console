# Debug Console Logger 实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 捕获 VSCode 调试控制台日志，保存到本地文件并在输出通道显示。

**Architecture:** 使用 vscode.debug.registerDebugAdapterTrackerFactory 拦截调试协议的 output 事件，通过 DebugLogManager 类统一处理日志写入。

**Tech Stack:** VSCode Extension API, Node.js fs module

---

### Task 1: 更新 package.json 激活配置

**Files:**
- Modify: `package.json`

**Step 1: 添加激活动事件**

将 `activationEvents` 从空数组改为包含 `onDebug`：

```json
{
  "name": "get-code-debug-console",
  "displayName": "get_code_debug_console",
  "description": "获取vscode 调试控制台日志",
  "version": "0.0.1",
  "engines": {
    "vscode": "^1.109.0"
  },
  "categories": [
    "Other"
  ],
  "activationEvents": [
    "onDebug"
  ],
  "main": "./extension.js",
  "contributes": {
    "commands": [{
      "command": "get-code-debug-console.helloWorld",
      "title": "Hello World"
    }]
  },
  ...
}
```

**Step 2: 提交更改**

```bash
git add package.json
git commit -m "feat: add onDebug activation event"
```

---

### Task 2: 创建 DebugLogManager 类

**Files:**
- Create: `DebugLogManager.js`

**Step 1: 创建 DebugLogManager 类文件**

```javascript
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * 调试日志管理器
 * 负责将日志写入输出通道和文件
 */
class DebugLogManager {
    /**
     * @param {vscode.DebugSession} session 调试会话
     */
    constructor(session) {
        this.session = session;
        this.outputChannel = vscode.window.createOutputChannel('Debug Console Log');
        this.logFile = this._resolveLogFilePath();
        this._ensureLogDirectoryExists();
    }

    /**
     * 解析日志文件路径
     * @private
     */
    _resolveLogFilePath() {
        // 获取工作区根目录
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

        if (!workspaceRoot) {
            // 无工作区时使用临时目录
            return path.join(os.tmpdir(), 'vscode-debug-logs', `${this.session.id}.log`);
        }

        // 使用工作区下的 debug-logs 目录
        const logsDir = path.join(workspaceRoot, 'debug-logs');
        return path.join(logsDir, `${this.session.id}.log`);
    }

    /**
     * 确保日志目录存在
     * @private
     */
    _ensureLogDirectoryExists() {
        const logDir = path.dirname(this.logFile);
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }
    }

    /**
     * 写入日志
     * @param {string} output 日志内容
     * @param {string} category 日志类别 (console, stdout, stderr, telemetry)
     */
    log(output, category) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${category}] ${output}`;

        // 写入输出通道
        this.outputChannel.appendLine(logEntry);

        // 追加写入文件
        try {
            fs.appendFileSync(this.logFile, logEntry + '\n', 'utf8');
        } catch (error) {
            this.outputChannel.appendLine(`[Error] Failed to write to log file: ${error.message}`);
        }
    }

    /**
     * 释放资源
     */
    dispose() {
        this.outputChannel.dispose();
    }
}

module.exports = DebugLogManager;
```

**Step 2: 提交更改**

```bash
git add DebugLogManager.js
git commit -m "feat: add DebugLogManager class"
```

---

### Task 3: 更新 extension.js 实现追踪器

**Files:**
- Modify: `extension.js`

**Step 1: 替换整个文件内容**

```javascript
const vscode = require('vscode');
const DebugLogManager = require('./DebugLogManager');

/**
 * 插件激活时的入口
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    console.log('调试日志捕获插件已激活！');

    // 注册调试适配器追踪器工厂
    const trackerFactory = vscode.debug.registerDebugAdapterTrackerFactory('*', {
        createDebugAdapterTracker(session) {
            let logManager = null;

            return {
                // 调试会话开始时调用
                onWillStartSession() {
                    logManager = new DebugLogManager(session);
                },

                // 每当调试器发送一条消息时调用
                onDidSendMessage(message) {
                    // 过滤出 'output' 事件（即调试控制台打印的内容）
                    if (message.type === 'event' && message.event === 'output') {
                        const outputText = message.body.output;
                        const category = message.body.category || 'console';

                        if (logManager) {
                            logManager.log(outputText, category);
                        }
                    }
                },

                // 调试会话结束时调用
                onDidTerminateSession() {
                    if (logManager) {
                        logManager.dispose();
                        logManager = null;
                    }
                }
            };
        }
    });

    context.subscriptions.push(trackerFactory);
}

/**
 * 插件停用时的清理
 */
function deactivate() {}

module.exports = {
    activate,
    deactivate
};
```

**Step 2: 提交更改**

```bash
git add extension.js
git commit -m "feat: implement debug adapter tracker"
```

---

### Task 4: 本地测试

**Step 1: 按 F5 启动扩展开发宿主**

在 VSCode 中按 F5 启动 "Extension Development Host"

**Step 2: 在新窗口中创建测试项目**

在新窗口中创建一个简单的 JavaScript 文件，例如 `test.js`：

```javascript
console.log("Hello from debug console!");
console.error("This is an error message");
console.warn("This is a warning");
```

**Step 3: 设置断点并启动调试**

1. 在 `test.js` 中设置断点
2. 按 F5 启动调试
3. 选择 "Node.js" 调试器

**Step 4: 验证输出通道**

1. 在新窗口中，查看 → 输出 (View → Output)
2. 选择 "Debug Console Log" 通道
3. 预期：能看到带时间戳和类别的日志

**Step 5: 验证日志文件**

1. 检查项目根目录下的 `debug-logs` 文件夹
2. 预期：存在以调试会话 ID 命名的 `.log` 文件
3. 打开文件，验证内容与输出通道一致

**Step 6: 停止调试**

停止调试会话，验证无错误

---

### Task 5: 更新 README 文档

**Files:**
- Modify: `README.md`

**Step 1: 编写使用说明**

```markdown
# Debug Console Logger

捕获 VSCode 调试控制台的日志到本地文件。

## 功能

- 自动捕获所有调试会话的控制台输出
- 在输出通道实时显示日志
- 保存到项目 `debug-logs` 目录

## 使用

1. 安装扩展
2. 启动调试会话（F5）
3. 查看 "输出" → "Debug Console Log"
4. 日志自动保存到项目根目录的 `debug-logs/` 文件夹

## 日志文件格式

- 路径：`<项目根目录>/debug-logs/<会话ID>.log`
- 格式：`[时间戳] [类别] 消息内容`

## 开发

按 F5 启动扩展开发宿主进行调试。
```

**Step 2: 提交更改**

```bash
git add README.md
git commit -m "docs: add README with usage instructions"
```

---

## 完成检查清单

- [ ] package.json 激活事件已更新
- [ ] DebugLogManager.js 已创建
- [ ] extension.js 已更新并导入 DebugLogManager
- [ ] 本地测试通过
- [ ] README.md 已更新
