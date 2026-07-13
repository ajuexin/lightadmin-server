const Router = require('koa-router');
const response = require('../../utils/response');
const validate = require('../../utils/validate');
const { addTaskRules, updateTaskRules, deleteTaskRules, getTaskRules } = require('./taskValidation');
const { BadRequestException, NotFoundException } = require('../../utils/exception');
const { requirePermission } = require('../../middleware/authMiddleware');
const { reloadScheduler } = require('../../utils/scheduler');  // 调度器重新加载函数
const prisma = require('../../utils/prisma');
const { recordLog } = require('../../utils/logger');

const router = new Router();

// 获取任务列表
router.get('/tasks', requirePermission('task:list'), async ctx => {
    const { keyword, pageNum, pageSize } = ctx.query;
    const where = keyword ? { name: { contains: keyword } } : {};
    const page = Number(pageNum) || 1;
    const size = Number(pageSize) || 10;
    const skip = (page - 1) * size;

    const [rows, total] = await Promise.all([
        prisma.task.findMany({
            where,
            skip,
            take: size,
            orderBy: { created_at: 'desc' },
        }),
        prisma.task.count({ where }),
    ]);

    response.success(ctx, { rows, count: total });
});

// 新增任务
router.post('/task', requirePermission('task:create'), async ctx => {
    const data = await validate(ctx, addTaskRules);
    delete data.id
    const task = await prisma.task.create({ data });
    // 新增后重新加载调度器
    reloadScheduler();
    recordLog(ctx, '创建任务', 'role', `创建任务ID: ${task.id} 名称: ${task.name}`);
    response.success(ctx, task, '创建成功');
});

// 更新任务
router.put('/task', requirePermission('task:update'), async ctx => {
    const data = await validate(ctx, updateTaskRules);
    const { id } = data;
    const exist = await prisma.task.findUnique({ where: { id } });
    if (!exist) throw new NotFoundException('任务不存在');
    await prisma.task.update({ where: { id }, data });
    // 更新后重新加载调度器
    reloadScheduler();
    recordLog(ctx, '修改任务', 'role', `修改任务ID: ${id}`);
    response.success(ctx, null, '更新成功');
});

// 删除任务
router.delete('/task/:id', requirePermission('task:delete'), async ctx => {
    const { id } = await validate(ctx, deleteTaskRules);
    const exist = await prisma.task.findUnique({ where: { id: Number(id) } });
    if (!exist) throw new NotFoundException('任务不存在');
    await prisma.task.delete({ where: { id: Number(id) } });
    reloadScheduler();
    recordLog(ctx, '删除任务', 'role', `删除任务ID: ${id} 名称: ${exist.name}`);
    response.success(ctx, null, '删除成功');
});

// 获取单个任务
router.get('/task/:id', requirePermission('task:list'), async ctx => {
    const { id } = await validate(ctx, getTaskRules);
    const task = await prisma.task.findUnique({ where: { id: Number(id) } });
    if (!task) throw new NotFoundException('任务不存在');
    response.success(ctx, task);
});

module.exports = router.routes();