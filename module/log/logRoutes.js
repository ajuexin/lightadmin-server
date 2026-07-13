const Router = require('koa-router');
const prisma = require('../../utils/prisma');
const response = require('../../utils/response');
const { requirePermission } = require('../../middleware/authMiddleware');
const router = new Router();

// 查询操作日志列表（需权限 log:list）
router.get('/logs', requirePermission('log:list'), async ctx => {
    const { keyword, action, startTime, endTime, pageNum = 1, pageSize = 10 } = ctx.query;
    const page = Number(pageNum) || 1;
    const size = Number(pageSize) || 10;
    const skip = (page - 1) * size;

    // 构建查询条件
    const where = {};
    if (keyword) {
        // 按用户名或描述模糊搜索
        where.OR = [
            { username: { contains: keyword } },
            { detail: { contains: keyword } },
        ];
    }
    if (action) {
        where.action = action;
    }
    if (startTime || endTime) {
        where.created_at = {};
        if (startTime) where.created_at.gte = new Date(startTime);
        if (endTime) where.created_at.lte = new Date(endTime);
    }

    const [rows, total] = await Promise.all([
        prisma.operationLog.findMany({
            where,
            skip,
            take: size,
            orderBy: { created_at: 'desc' },
        }),
        prisma.operationLog.count({ where }),
    ]);

    response.success(ctx, { rows, count: total });
});

// 获取日志中已有的所有操作类型（去重）
router.get('/logs/actions', requirePermission('log:list'), async ctx => {
    const actions = await prisma.operationLog.findMany({
        select: { action: true },
        distinct: ['action'],
        orderBy: { action: 'asc' },
    });
    response.success(ctx, actions.map(a => a.action));
});

module.exports = router.routes();