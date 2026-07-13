const Router = require('koa-router');
const prisma = require('../../utils/prisma');
const response = require('../../utils/response');
const validate = require('../../utils/validate');
const { encrypt } = require('../../utils/password');
const { createToken, createRefreshToken } = require('../../utils/auth');
const {
    addUserRules,
    deleteUserRules,
    getUserRules,
    updateUserRules,
    userLoginRules,
} = require('./userValidation');
const {
    BadRequestException,
    NotFoundException,
    UnauthorizedException,
} = require('../../utils/exception');
const { requirePermission } = require('../../middleware/authMiddleware');
const { recordLog } = require('../../utils/logger');

const router = new Router();

// 获取用户列表
router.get('/users', requirePermission('user:list'), async ctx => {
    const { keyword, pageNum, pageSize } = ctx.query;
    const where = keyword ? { username: { contains: keyword } } : {};
    const page = Number(pageNum) || 1;
    const size = Number(pageSize) || 10;
    const skip = (page - 1) * size;

    const [rows, total] = await Promise.all([
        prisma.user.findMany({
            where,
            skip,
            take: size,
            orderBy: { created_at: 'desc' },
            select: { id: true, username: true, roleCode: true, last_login_at: true, created_at: true,                 roleInfo: {               // 关联角色对象，返回完整信息
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        description: true,
                    }
                } },
        }),
        prisma.user.count({ where }),
    ]);

    response.success(ctx, { rows, count: total });
});

// 新增用户
router.post('/user', requirePermission('user:create'), async ctx => {
    const userData = await validate(ctx, addUserRules);
    userData.password = encrypt(userData.password);

    const existUser = await prisma.user.findUnique({
        where: { username: userData.username },
    });
    if (existUser) throw new BadRequestException('该用户名称已被占用');

    await prisma.user.create({ data: userData });

    recordLog(ctx, '创建用户', 'user', `新建用户：${userData.username}`)

    response.success(ctx);
});

// 用户登录
router.post('/userLogin', async ctx => {
    const userData = await validate(ctx, userLoginRules);
    const user = await prisma.user.findFirst({
        where: {
            username: userData.username,
            password: encrypt(userData.password),
        },
    });
    if (!user) throw new BadRequestException('账号或者密码错误');

    const tokenPayload = { ...user, password: undefined };
    const token = createToken(tokenPayload);
    const refreshToken = createRefreshToken(tokenPayload);
    await prisma.user.update({
        where: { id: user.id },
        data: { last_login_at: new Date() },
    });

    recordLog(ctx, '用户登录', 'user', `用户 ${user.username} 登录`, user);

    response.success(ctx, { token, refreshToken }, '登录成功');
});

// 删除用户
router.delete('/user/:id', requirePermission('user:delete'), async ctx => {
    const { id } = await validate(ctx, deleteUserRules);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('用户不存在');

    await prisma.user.delete({ where: { id } });

    recordLog(ctx, '删除用户', 'user', `删除用户ID：${id}，用户名：${user.username}`);

    response.success(ctx);
});

// 获取单个用户
router.get('/user/:id', requirePermission('user:list'), async ctx => {
    const { id } = await validate(ctx, getUserRules);
    const user = await prisma.user.findUnique({ where: { id: Number(id) } });
    if (!user) throw new NotFoundException('未找到对应id记录');

    const { password, ...rest } = user;
    response.success(ctx, rest);
});

// 通过 Token 获取当前用户信息
router.get('/getUserByToken', async ctx => {
    const currentUser = ctx.state.user;
    if (!currentUser) {
        throw new UnauthorizedException('请先登录');
    }
    const data = { ...currentUser };
    delete data.password;
    response.success(ctx, data);
});

// 更新用户
router.put('/user', requirePermission('user:update'), async ctx => {
    const userData = await validate(ctx, updateUserRules);
    if (userData.password) userData.password = encrypt(userData.password);

    if (userData.username) {
        const existUser = await prisma.user.findFirst({
            where: { username: userData.username, NOT: { id: userData.id } },
        });
        if (existUser) throw new BadRequestException('该用户名已被占用');
    }

    await prisma.user.update({ where: { id: userData.id }, data: userData });

    recordLog(ctx, '修改用户', 'user', `修改用户ID：${userData.id}`);

    response.success(ctx);
});

module.exports = router.routes();