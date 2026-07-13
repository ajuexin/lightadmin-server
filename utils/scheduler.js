// scheduler.js
const cron = require('node-cron');
const { exec } = require('child_process');
const prisma = require('./prisma');

const tasks = new Map();  // 存放当前激活的 cron job

const { URL } = require('url');

const dbUrl = new URL(process.env.DATABASE_URL);

const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');

const backupFile = `./backups/backup_${today}.sql`;

const backupCommand = `mysqldump \
-h${dbUrl.hostname} \
-P${dbUrl.port} \
-u${dbUrl.username} \
-p${dbUrl.password} \
${dbUrl.pathname.substring(1)} \
> ${backupFile}`;

/**
 * 执行任务命令
 */
function executeCommand(task) {
    console.log(`[Scheduler] 执行任务: ${task.name}, 命令: ${task.command}`);
    exec(task.command, (error, stdout, stderr) => {
        const now = new Date();
        prisma.task.update({
            where: { id: task.id },
            data: { last_run_at: now },
        }).catch(err => console.error('更新最后执行时间失败:', err));

        if (error) {
            console.error(`[Scheduler] 任务执行出错: ${error.message}`);
        } else {
            console.log(`[Scheduler] 任务完成: ${stdout}`);
        }
    });
}

/**
 * 重新加载所有启用任务（每次任务增删改后调用）
 */
async function reloadScheduler() {
    // 停止所有现有定时任务
    for (const [id, job] of tasks.entries()) {
        job.stop();
        tasks.delete(id);
    }

    // 从数据库读取所有启用的任务
    const taskList = await prisma.task.findMany({ where: { enabled: true } });
    for (const task of taskList) {
        if (!cron.validate(task.cron)) {
            console.error(`[Scheduler] 任务 ${task.name} 的 cron 表达式无效: ${task.cron}`);
            continue;
        }

        const job = cron.schedule(task.cron, () => {
            executeCommand(task);
        }, {
            scheduled: true,
            timezone: "Asia/Shanghai"  // 根据需要调整时区
        });

        tasks.set(task.id, job);
        console.log(`[Scheduler] 已注册任务: ${task.name} (${task.cron})`);
    }
}

/**
 * 初始化调度器，并插入默认任务（如果不存在）
 */
async function initScheduler() {
    // 确保默认备份任务存在
    const backupTaskName = '每日备份数据库';
    const existing = await prisma.task.findFirst({ where: { name: backupTaskName } });
    if (!existing) {
        // 这里使用 mysqldump 命令，请根据实际数据库连接信息修改
        await prisma.task.create({
            data: {
                name: backupTaskName,
                cron: '0 2 * * *',          // 每天凌晨2点
                command: backupCommand,
                enabled: true,
            }
        });
        console.log('[Scheduler] 已创建默认备份数据库任务');
    }

    // 加载所有启用的任务
    await reloadScheduler();
}

module.exports = {
    initScheduler,
    reloadScheduler,
};