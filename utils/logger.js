const prisma = require('./prisma');

/**
 * @param {Object} ctx
 * @param {String} action
 * @param {String} target
 * @param {String} detail
 * @param {Object} currentUser  可选，{ id, username }
 */
async function recordLog(ctx, action, target = null, detail = null, currentUser = null) {
    try {
        const user = currentUser || ctx.state.user || {};
        const data = {
            userId: user.id || null,
            username: user.username || null,
            action,
            target,
            detail,
            ip: ctx.ip || ctx.request.ip,
            userAgent: ctx.get('User-Agent') || '',
        };
        await prisma.operationLog.create({ data });
    } catch (error) {
        console.error('写入操作日志失败:', error.message);
    }
}
module.exports = { recordLog };