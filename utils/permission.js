const { getRedis } = require('./redis');
const prisma = require('./prisma');

const PERM_CACHE_PREFIX = 'role_perms:';

/**
 * 获取某个角色拥有的权限 code 列表（带缓存）
 */
async function getRolePermissions(roleCode) {
  const redis = getRedis();
  const cacheKey = PERM_CACHE_PREFIX + roleCode;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const role = await prisma.role.findUnique({
    where: { code: roleCode },
    include: { permissions: true },
  });

  if (!role) return [];

  const codes = role.permissions.map(p => p.code);
  // 缓存 5 分钟
  await redis.set(cacheKey, JSON.stringify(codes), 'EX', 300);
  return codes;
}

/**
 * 清除某个角色的权限缓存（角色权限变更时调用）
 */
async function clearRolePermissionCache(roleCode) {
  const redis = getRedis();
  await redis.del(PERM_CACHE_PREFIX + roleCode);
}

/**
 * 清除所有角色权限缓存
 */
async function clearAllPermissionCache() {
  const redis = getRedis();
  const keys = await redis.keys(PERM_CACHE_PREFIX + '*');
  if (keys.length > 0) {
    await redis.del(keys);
  }
}

module.exports = {
  getRolePermissions,
  clearRolePermissionCache,
  clearAllPermissionCache,
};