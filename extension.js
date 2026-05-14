const vscode = require('vscode');
const fs = require('fs');
const DebugLogManager = require('./DebugLogManager');

/**
 * 插件激活时的入口
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    console.log('调试日志捕获插件已激活！');

    // 清理上次缓存的日志文件
    const lastLogFile = context.globalState.get('lastDebugLogFile');
    if (lastLogFile && fs.existsSync(lastLogFile)) {
        try {
            fs.unlinkSync(lastLogFile);
            console.log(`已删除上次日志文件: ${lastLogFile}`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error(`删除上次日志文件失败: ${msg}`);
        }
    }

    // 注册调试适配器追踪器工厂
    const trackerFactory = vscode.debug.registerDebugAdapterTrackerFactory('*', {
        createDebugAdapterTracker(session) {
            if (!session) {
                console.error('Invalid session provided to tracker');
                return null;
            }

            let logManager = null;

            return {
                onWillStartSession() {
                    try {
                        if (logManager) {
                            logManager.dispose();
                        }
                        logManager = new DebugLogManager(session, context);
                    } catch (err) {
                        console.error('Failed to create DebugLogManager:', err instanceof Error ? err.message : String(err));
                    }
                },

                // 每当调试器发送一条消息时调用
                onDidSendMessage(message) {
                    try {
                        // 过滤出 'output' 事件（即调试控制台打印的内容）
                        if (message.type === 'event' && message.event === 'output') {
                            if (logManager) {
                                logManager.log(message);
                            }
                        }
                    } catch (err) {
                        console.error('Error processing debug message:', err instanceof Error ? err.message : String(err));
                    }
                },

                // 调试会话结束时调用
                onDidTerminateSession() {
                    try {
                        if (logManager) {
                            logManager.dispose();
                            logManager = null;
                        }
                    } catch (err) {
                        console.error('Error disposing DebugLogManager:', err instanceof Error ? err.message : String(err));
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
