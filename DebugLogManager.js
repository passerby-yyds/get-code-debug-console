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

        // 使用本次运行的时间作为文件名
        const now = new Date();
        const timestamp = this._formatTimestamp(now);
        const filename = `${timestamp}.log`;

        if (!workspaceRoot) {
            // 无工作区时使用临时目录
            return path.join(os.tmpdir(), 'vscode-debug-logs', filename);
        }

        // 使用工作区下的 debug-logs 目录
        const logsDir = path.join(workspaceRoot, 'debug-logs');
        return path.join(logsDir, filename);
    }

    /**
     * 格式化时间戳为文件名
     * @private
     * @param {Date} date 日期对象
     * @returns {string} 格式化后的时间戳 (YYYY-MM-DD-HH-mm-ss)
     */
    _formatTimestamp(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day}-${hours}-${minutes}-${seconds}`;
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
     * @param {object} message 完整的调试协议消息对象
     * @returns {void}
     */
    log(message) {
        const outputText = message.body?.output;
        if (typeof outputText !== 'string') {
            return;
        }

        const timestamp = new Date().toISOString();
        const category = message.body?.category || 'console';
        const validCategories = ['console', 'stdout', 'stderr', 'telemetry'];
        const normalizedCategory = validCategories.includes(category) ? category : 'console';

        // 获取源文件路径
        const sourcePath = message.body?.source?.path || message.body?.location?.path || '<unknown>';

        // 写入输出通道（保留格式以便在 VSCode 中查看）
        const logEntry = `[${timestamp}] [${normalizedCategory}] ${outputText}`;
        this.outputChannel.appendLine(logEntry);

        // 写入文件：[输出时间] 代码文件：输出内容
        const fileLogEntry = `[${timestamp}] ${sourcePath}: ${outputText}`;
        try {
            fs.appendFileSync(this.logFile, fileLogEntry + '\n', 'utf8');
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
