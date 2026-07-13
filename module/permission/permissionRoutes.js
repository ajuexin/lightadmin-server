const Router = require('koa-router');
const prisma = require('../../utils/prisma');
const response = require('../../utils/response');
const { requirePermission } = require('../../middleware/authMiddleware');
const { getRolePermissions } = require('../../utils/permission');

const router = new Router();

// 获取所有权限（树形结构）
router.get('/permissions', async ctx => {
  const user = ctx.state.user;
  if (!user) throw new UnauthorizedException('请先登录');

  const roleCode = user.roleCode;
  if (!roleCode) {
    return response.success(ctx, []);
  }

  const perms = await getRolePermissions(roleCode);
  response.success(ctx, perms);
});

// 获取所有权限（树形结构）
router.get('/permissions/tree', requirePermission('role:list'), async ctx => {
  const permissions = await prisma.permission.findMany({
    orderBy: { id: 'asc' },
    include: { children: true },
  });

  const tree = permissions.filter(p => p.parent_id === null);
  response.success(ctx, tree);
});

module.exports = router.routes();