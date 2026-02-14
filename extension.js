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
            // Validate session before creating tracker
            if (!session) {
                console.error('Invalid session provided to tracker');
                return null;
            }

            let logManager = null;

            return {
                // 调试会话开始时调用
                onWillStartSession() {
                    try {
                        // Dispose any existing logManager before creating new one
                        if (logManager) {
                            logManager.dispose();
                        }
                        logManager = new DebugLogManager(session);
                    } catch (error) {
                        console.error('Failed to create DebugLogManager:', error);
                    }
                },

                // 每当调试器发送一条消息时调用
                onDidSendMessage(message) {
                    try {
                        // 过滤出 'output' 事件（即调试控制台打印的内容）
                        if (message.type === 'event' && message.event === 'output') {
                            const outputText = message.body.output;

                            // Validate output exists before processing
                            if (!outputText || typeof outputText !== 'string') {
                                return;
                            }

                            const category = message.body.category || 'console';

                            if (logManager) {
                                logManager.log(outputText, category);
                            }
                        }
                    } catch (error) {
                        console.error('Error processing debug message:', error);
                    }
                },

                // 调试会话结束时调用
                onDidTerminateSession() {
                    try {
                        if (logManager) {
                            logManager.dispose();
                            logManager = null;
                        }
                    } catch (error) {
                        console.error('Error disposing DebugLogManager:', error);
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
