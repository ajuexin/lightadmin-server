const Router = require('koa-router');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../../utils/prisma');
const response = require('../../utils/response');
const validate = require('../../utils/validate');
const { BadRequestException, UnauthorizedException } = require('../../utils/exception');
const { encrypt, decrypt } = require('../../utils/password'); // 假设已有密码工具
const { recordLog } = require('../../utils/logger');

const router = new Router({ prefix: '/profile' });

// 头像存储目录
const avatarDir = path.join(__dirname, '..', '..', 'static', 'avatars');
if (!fs.existsSync(avatarDir)) {
  fs.mkdirSync(avatarDir, { recursive: true });
}

// 保存头像文件（与文件上传类似）
function saveAvatar(file) {
  const ext = path.extname(file.originalFilename || file.originalname || '');
  const filename = uuidv4() + ext;
  const filePath = path.join(avatarDir, filename);

  const reader = fs.createReadStream(file.filepath);
  const writer = fs.createWriteStream(filePath);
  reader.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on('finish', () => resolve({
      filename,
      path: `/static/avatars/${filename}`,
      originalname: file.originalFilename || file.originalname,
    }));
    writer.on('error', reject);
  });
}

// 验证规则
const updateProfileRules = {
  username: { type: 'string', required: false, min: 2, max: 50 },
  oldPassword: { type: 'string', required: false },
  newPassword: { type: 'string', required: false, min: 6 },
  avatar: { type: 'string', required: false }, // 前端传头像路径
};

// ========== 获取个人信息 ==========
router.get('/', async (ctx) => {
  const userId = ctx.state.user?.id;
  if (!userId) throw new UnauthorizedException('请先登录');

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      avatar: true,
      roleCode: true,
      roleInfo: { select: { name: true, code: true } },
      created_at: true,
      last_login_at: true,
    },
  });

  if (!user) throw new NotFoundException('用户不存在');
  response.success(ctx, user);
});

// ========== 更新个人信息（用户名、密码、头像） ==========
router.put('/', async (ctx) => {
  const userId = ctx.state.user?.id;
  if (!userId) throw new UnauthorizedException('请先登录');

  const { username, oldPassword, newPassword, avatar } = await validate(ctx, updateProfileRules);
  const data = {};

  // 如果要修改用户名
  if (username) {
    data.username = username;
  }

  // 如果要修改密码
  if (newPassword) {
    if (!oldPassword) throw new BadRequestException('请提供旧密码');
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const valid = oldPassword === decrypt(user.password);
    if (!valid) throw new BadRequestException('旧密码不正确');
    data.password = encrypt(newPassword);
  }

  // 更新头像路径（若有）
  if (avatar !== undefined) {
    data.avatar = avatar;
  }

  // 至少更新一个字段
  if (Object.keys(data).length === 0) {
    throw new BadRequestException('无需要更新的信息');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      username: true,
      avatar: true,
      roleCode: true,
      roleInfo: { select: { name: true, code: true } },
    },
  });

  recordLog(ctx, '修改个人信息', 'user', `修改用户信息：${updatedUser.username}`);
  response.success(ctx, updatedUser, '更新成功');
});

// ========== 单独上传头像（返回头像路径） ==========
router.post('/avatar', async (ctx) => {
  const userId = ctx.state.user?.id;
  if (!userId) throw new UnauthorizedException('请先登录');

  const file = ctx.request.files?.file;
  if (!file) throw new BadRequestException('请选择头像文件');

  // 允许的图片格式
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(file.mimetype)) {
    throw new BadRequestException('仅支持 JPG、PNG、GIF、WebP 格式');
  }

  const avatarInfo = await saveAvatar(file);
  // 可以直接更新用户头像，也可以只返回路径让前端再调用更新接口
  // 这里选择直接更新，避免旧头像文件残留（可根据需要决定是否清理旧文件）
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user.avatar) {
    // 删除旧头像文件
    const oldPath = path.join(avatarDir, path.basename(user.avatar));
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatar: avatarInfo.path },
    select: { id: true, avatar: true },
  });

  recordLog(ctx, '上传头像', 'user', `上传头像：${avatarInfo.originalname}`);
  response.success(ctx, updated, '头像上传成功');
});

module.exports = router.routes();