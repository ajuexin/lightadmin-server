const { verifyToken } = require("../utils/auth");
const { UnauthorizedException, ForbiddenException } = require("../utils/exception");
const { getRolePermissions } = require("../utils/permission");

// 解析 Token 并挂载用户信息（不阻断请求）
exports.accountMiddleware = async (ctx, next) => {
  const { token } = ctx.headers;
  if (token) {
    const auth = await verifyToken(token);
    if (auth) {
        ctx.state.user = auth;
    }
  }
  await next();
};

// 要求普通用户登录
exports.userMiddleware = async (ctx, next) => {
  if (!ctx.state.user) {
    throw new UnauthorizedException('请先登录');
  }
  await next();
};

/**
 * 权限校验中间件工厂函数
 * @param  {...string} requiredPerms 需要的权限 code（满足任一即可）
 */
exports.requirePermission = (...requiredPerms) => {
  return async (ctx, next) => {
    // 必须已经通过 accountMiddleware 注入 ctx.state.user
    const user = ctx.state.user;
    if (!user) {
      throw new ForbiddenException('未登录或登录已过期');
    }

    const roleCode = user.roleCode;
    if (!roleCode) {
      throw new ForbiddenException('未分配角色，请联系管理员');
    }

    const permissions = await getRolePermissions(roleCode);
    const hasPerm = requiredPerms.some(code => permissions.includes(code));
    if (!hasPerm) {
      throw new ForbiddenException('权限不足，无法执行该操作');
    }

    await next();
  };
}
