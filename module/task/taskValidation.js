module.exports = {
    addTaskRules: {
        name: { type: 'string', required: true, message: '请输入任务名称' },
        cron: { type: 'string', required: true, message: '请输入cron表达式' },
        command: { type: 'string', required: true, message: '请输入执行命令' },
        enabled: { type: 'boolean', required: false },
    },
    updateTaskRules: {
        id: { type: 'number', required: true, message: '请输入任务id' },
        name: { type: 'string', required: true, message: '请输入任务名称' },
        cron: { type: 'string', required: true, message: '请输入cron表达式' },
        command: { type: 'string', required: true, message: '请输入执行命令' },
        enabled: { type: 'boolean', required: false },
    },
    deleteTaskRules: {
        id: { type: 'string', required: true, message: '请输入任务id' },
    },
    getTaskRules: {
        id: { type: 'string', required: true, message: '请输入任务id' },
    }
};