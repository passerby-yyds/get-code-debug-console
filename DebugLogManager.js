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
     * @returns {string} 日志文件的完整路径
     */
    _resolveLogFilePath() {
        // 获取工作区根目录
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const sessionId = this.session?.id || 'unknown-session';

        // 使用 session.id 作为文件名（同一个调试会话用同一个文件）
        const filename = `${sessionId}.log`;

        if (!workspaceRoot) {
            // 无工作区时使用临时目录
            return path.join(os.tmpdir(), 'vscode-debug-logs', filename);
        }

        // 使用工作区下的 debug-logs 目录
        const logsDir = path.join(workspaceRoot, 'debug-logs');
        return path.join(logsDir, filename);
    }

    /**
     * 确保日志目录存在并清空日志文件
     * @private
     * @returns {void}
     * @throws {Error} 如果创建目录失败则抛出错误
     */
    _ensureLogDirectoryExists() {
        const logDir = path.dirname(this.logFile);
        if (!fs.existsSync(logDir)) {
            try {
                fs.mkdirSync(logDir, { recursive: true });
            } catch (error) {
                throw new Error(`Failed to create log directory at ${logDir}: ${error.message}`);
            }
        }

        // 清空日志文件（启动时重置）
        try {
            fs.writeFileSync(this.logFile, '', 'utf8');
        } catch (error) {
            console.error(`Failed to clear log file: ${error.message}`);
        }
    }

    /**
     * 写入日志
     * @param {string} output 日志内容
     * @param {string} category 日志类别 (console, stdout, stderr, telemetry) - 指定日志的输出类型（仅用于输出通道显示）
     * @returns {void}
     * @throws {TypeError} 如果 output 不是字符串类型
     */
    log(output, category) {
        if (typeof output !== 'string') {
            throw new TypeError(`Log output must be a string, received: ${typeof output}`);
        }

        // 写入输出通道（保留格式以便在 VSCode 中查看）
        const timestamp = new Date().toISOString();
        const validCategories = ['console', 'stdout', 'stderr', 'telemetry'];
        const normalizedCategory = validCategories.includes(category) ? category : 'console';
        const logEntry = `[${timestamp}] [${normalizedCategory}] ${output}`;
        this.outputChannel.appendLine(logEntry);

        // 直接写入原始输出到文件（不添加前缀）
        try {
            fs.appendFileSync(this.logFile, output + '\n', 'utf8');
        } catch (error) {
            this.outputChannel.appendLine(`[Error] Failed to write to log file: ${error.message}`);
        }
    }

    /**
     * 释放资源
     * @returns {void}
     */
    dispose() {
        this.outputChannel.dispose();
    }
}

module.exports = DebugLogManager;
