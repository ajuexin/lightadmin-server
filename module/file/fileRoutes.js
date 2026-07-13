const Router = require('koa-router');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../../utils/prisma');
const response = require('../../utils/response');
const validate = require('../../utils/validate');
const {
  BadRequestException,
  NotFoundException,
} = require('../../utils/exception');
const { requirePermission } = require('../../middleware/authMiddleware');
const { recordLog } = require('../../utils/logger');

const router = new Router();

// ========== 验证规则 ==========
const uploadFileRules = {
  file: { type: 'file', required: true, message: '请选择文件' },
};

// ========== 上传辅助函数 ==========
const uploadDir = path.join(__dirname, '..', '..', 'static', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

function saveFile(file) {
  const ext = path.extname(file.originalFilename || file.originalname || '');
  const filename = uuidv4() + ext;
  const filePath = path.join(uploadDir, filename);

  const reader = fs.createReadStream(file.filepath);
  const writer = fs.createWriteStream(filePath);
  reader.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on('finish', () => {
      resolve({
        filename,
        originalname: file.originalFilename || file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        path: `/static/uploads/${filename}`,
      });
    });
    writer.on('error', reject);
  });
}

// ========== 路由处理 ==========

// 上传文件
router.post('/file/upload', requirePermission('file:upload'), async ctx => {
  const file = ctx.request.files?.file;
  if (!file) throw new BadRequestException('请选择要上传的文件');

  const fileInfo = await saveFile(file);

  const record = await prisma.file.create({
    data: {
      ...fileInfo,
      userId: ctx.state.user?.id || null,
    },
  });

  recordLog(ctx, '上传文件', 'file', `上传文件：${fileInfo.originalname}`);
  response.success(ctx, record, '上传成功');
});

// 获取文件列表
router.get('/files', requirePermission('file:list'), async ctx => {
  const { keyword, pageNum, pageSize } = ctx.query;
  const where = keyword ? { originalname: { contains: keyword } } : {};

  const page = Number(pageNum) || 1;
  const size = Number(pageSize) || 10;
  const skip = (page - 1) * size;

  const [rows, total] = await Promise.all([
    prisma.file.findMany({
      where,
      skip,
      take: size,
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        filename: true,
        originalname: true,
        mimetype: true,
        size: true,
        path: true,
        created_at: true,
        user: {
          select: { id: true, username: true },
        },
      },
    }),
    prisma.file.count({ where }),
  ]);

  response.success(ctx, { rows, count: total });
});

// 删除文件
router.delete('/file/:id', requirePermission('file:delete'), async ctx => {
  const id = ctx.params.id;

  const fileRecord = await prisma.file.findUnique({
    where: { id: Number(id) },
  });
  if (!fileRecord) throw new NotFoundException('文件记录不存在');

  // 删除磁盘文件
  const filePath = path.join(uploadDir, fileRecord.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  await prisma.file.delete({ where: { id: Number(id) } });

  recordLog(ctx, '删除文件', 'file', `删除文件：${fileRecord.originalname}`);
  response.success(ctx);
});

module.exports = router.routes();