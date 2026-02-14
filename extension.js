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
