const Router = require('koa-router');
const prisma = require('../utils/prisma');
const response = require('../utils/response');
const { UnauthorizedException } = require('../utils/exception');

const router = new Router({ prefix: '/dashboard' });

router.get('/', async (ctx) => {
  const userId = ctx.state.user?.id;
  if (!userId) throw new UnauthorizedException('请先登录');

  const [
    totalUsers,
    totalTasks,
    totalFiles,
    totalRoles,
    totalLogs,
    recentLogs,
    userRegistrations,
    fileUploads
  ] = await Promise.all([
    prisma.user.count(),
    prisma.task.count(),
    prisma.file.count(),
    prisma.role.count(),
    prisma.operationLog.count(),
    prisma.operationLog.findMany({
      take: 5,
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        username: true,
        action: true,
        detail: true,
        created_at: true
      }
    }),
    prisma.$queryRaw`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM users
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `,
    prisma.$queryRaw`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM files
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `
  ]);

  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }

  const userChartData = dates.map(date => {
    const found = userRegistrations.find(r => r.date.toISOString().slice(0, 10) === date);
    return found ? Number(found.count) : 0;
  });
  const fileChartData = dates.map(date => {
    const found = fileUploads.find(r => r.date.toISOString().slice(0, 10) === date);
    return found ? Number(found.count) : 0;
  });

  response.success(ctx, {
    totalUsers,
    totalTasks,
    totalFiles,
    totalRoles,
    totalLogs,
    recentLogs,
    chartDates: dates,
    userChartData,
    fileChartData
  });
});

module.exports = router.routes();