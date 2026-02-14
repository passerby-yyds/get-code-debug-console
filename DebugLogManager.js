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
