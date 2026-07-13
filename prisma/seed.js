// prisma/seed.js
const prisma = require('../utils/prisma');
const { encrypt } = require('../utils/password');

const permissions = [
  { code: 'user:list', name: '用户列表', parent_code: null },
  { code: 'user:create', name: '新增用户', parent_code: 'user:list' },
  { code: 'user:update', name: '修改用户', parent_code: 'user:list' },
  { code: 'user:delete', name: '删除用户', parent_code: 'user:list' },

  { code: 'task:list', name: '任务列表', parent_code: null },
  { code: 'task:create', name: '新增任务', parent_code: 'task:list' },
  { code: 'task:update', name: '修改任务', parent_code: 'task:list' },
  { code: 'task:delete', name: '删除任务', parent_code: 'task:list' },

  { code: 'role:list', name: '角色列表', parent_code: null },
  { code: 'role:create', name: '新增角色', parent_code: 'role:list' },
  { code: 'role:update', name: '修改角色', parent_code: 'role:list' },
  { code: 'role:delete', name: '删除角色', parent_code: 'role:list' },

  { code: 'log:list', name: '日志列表', parent_code: null },

  { code: 'file:list', name: '文件列表', parent_code: null },
  { code: 'file:upload', name: '上传文件', parent_code: 'file:list' },
  { code: 'file:update', name: '修改文件', parent_code: 'file:list' },
  { code: 'file:delete', name: '删除文件', parent_code: 'file:list' },
];

async function main() {
  console.log('开始初始化系统...');

  // =========================
  // 创建权限
  // =========================
  const permMap = {};

  for (const perm of permissions) {
    const parentId = perm.parent_code
      ? permMap[perm.parent_code]?.id
      : null;

    const created = await prisma.permission.upsert({
      where: {
        code: perm.code,
      },
      update: {
        name: perm.name,
        parent_id: parentId,
      },
      create: {
        code: perm.code,
        name: perm.name,
        parent_id: parentId,
      },
    });

    permMap[perm.code] = created;
  }

  console.log('权限初始化完成');

  // =========================
  // 创建超级管理员角色
  // =========================
  const adminRole = await prisma.role.upsert({
    where: {
      code: 'admin',
    },
    update: {
      name: '超级管理员',
    },
    create: {
      code: 'admin',
      name: '超级管理员',
      description: '拥有所有权限',
    },
  });

  console.log('角色初始化完成');

  // =========================
  // 分配所有权限
  // =========================
  await prisma.role.update({
    where: {
      id: adminRole.id,
    },
    data: {
      permissions: {
        set: Object.values(permMap).map(item => ({
          id: item.id,
        })),
      },
    },
  });

  console.log('角色权限初始化完成');

  // =========================
  // 创建默认管理员
  // =========================
  await prisma.user.upsert({
    where: {
      username: 'admin',
    },
    update: {
      roleCode: 'admin',
    },
    create: {
      username: 'admin',
      password: encrypt('admin123'),
      roleCode: 'admin',
    },
  });

  console.log('管理员初始化完成');

  console.log('系统初始化成功');
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });