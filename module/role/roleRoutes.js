// module/admin/role/index.js
const Router = require('koa-router');
const prisma = require('../../utils/prisma');
const response = require('../../utils/response');
const validate = require('../../utils/validate');
const { requirePermission } = require('../../middleware/authMiddleware');
const { clearRolePermissionCache, clearAllPermissionCache } = require('../../utils/permission');
const { BadRequestException, NotFoundException } = require('../../utils/exception');
const { recordLog } = require('../../utils/logger');

const router = new Router();

// 获取角色列表
router.get('/roles', requirePermission('role:list'), async ctx => {
  const { keyword, pageNum, pageSize } = ctx.query;
  const where = keyword ? { name: { contains: keyword } } : {};
  const page = Number(pageNum) || 1;
  const size = Number(pageSize) || 10;
  const skip = (page - 1) * size;

  const [rows, total] = await Promise.all([
    prisma.role.findMany({
      where,
      skip,
      take: size,
      orderBy: { created_at: 'desc' },
      include: { _count: { select: { permissions: true } } }
    }),
    prisma.role.count({ where }),
  ]);

  const list = rows.map(r => ({
    id: r.id,
    name: r.name,
    code: r.code,
    description: r.description,
    permissionCount: r._count.permissions,
    created_at: r.created_at,
  }));

  response.success(ctx, { rows: list, count: total });
});

// 新增角色
router.post('/role', requirePermission('role:create'), async ctx => {
  const { name, code, description } = ctx.request.body;
  if (!name || !code) throw new BadRequestException('名称和标识不能为空');

  const exist = await prisma.role.findFirst({ where: { OR: [{ name }, { code }] } });
  if (exist) throw new BadRequestException('角色名称或标识已存在');

  await prisma.role.create({ data: { name, code, description } });

  recordLog(ctx, '创建角色', 'role', `创建角色：${name}（${code}）`);

  response.success(ctx);
});

// 更新角色
router.put('/role', requirePermission('role:update'), async ctx => {
  const { id, name, code, description } = ctx.request.body;
  if (!id) throw new BadRequestException('缺少角色ID');

  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) throw new NotFoundException('角色不存在');

  // 检查 name/code 唯一性
  if (name && name !== role.name) {
    const exist = await prisma.role.findFirst({ where: { name, NOT: { id } } });
    if (exist) throw new BadRequestException('角色名称已存在');
  }
  if (code && code !== role.code) {
    const exist = await prisma.role.findFirst({ where: { code, NOT: { id } } });
    if (exist) throw new BadRequestException('角色标识已存在');
  }

  await prisma.role.update({
    where: { id },
    data: { name, code, description },
  });

  // 如果 code 发生变化，清除相关缓存
  if (code && code !== role.code) {
    await clearRolePermissionCache(role.code);
  }

  recordLog(ctx, '修改角色', 'role', `修改角色ID：${id}，名称：${name || role.name}`);

  response.success(ctx);
});

// 删除角色
router.delete('/role/:id', requirePermission('role:delete'), async ctx => {
  const id = Number(ctx.params.id);
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) throw new NotFoundException('角色不存在');

  // 不允许删除 admin 角色（可选防护）
  if (role.code === 'admin') throw new BadRequestException('不能删除超级管理员角色');

  await prisma.role.delete({ where: { id } });
  await clearRolePermissionCache(role.code);

  recordLog(ctx, '删除角色', 'role', `删除角色ID：${id}，名称：${role.name}`);

  response.success(ctx);
});

// 获取单个角色
router.get('/role/:id', requirePermission('role:list'), async ctx => {
  const id = Number(ctx.params.id);
  const role = await prisma.role.findUnique({ where: { id: Number(id) } });
  if (!role) throw new NotFoundException('未找到对应id记录');

  response.success(ctx, role);
});

// 获取角色拥有的权限 ID 列表
router.get('/role/:id/permissions', requirePermission('role:list'), async ctx => {
  const id = Number(ctx.params.id);
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: { select: { id: true, code: true } } }
  });
  if (!role) throw new NotFoundException('角色不存在');
  response.success(ctx, role.permissions);
});

// 为角色分配权限
router.put('/role/:id/permissions', requirePermission('role:update'), async ctx => {
  const roleId = Number(ctx.params.id);
  const { permissionIds } = ctx.request.body; // number[]
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new NotFoundException('角色不存在');

  await prisma.role.update({
    where: { id: roleId },
    data: {
      permissions: {
        set: permissionIds.map(id => ({ id })),
      },
    },
  });

  // 清除该角色权限缓存
  await clearRolePermissionCache(role.code);

  recordLog(ctx, '分配权限', 'role', `为角色 ${role.name} 分配权限，权限ID列表：${permissionIds?.join(',')}`);

  response.success(ctx);
});

module.exports = router.routes();