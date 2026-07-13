require('dotenv')
const Koa = require('koa')
const { koaBody } = require('koa-body')
const routes = require('./module/route')
const { accountMiddleware } = require('./middleware/authMiddleware')
const koaStatic = require('koa-static')
const { initScheduler } = require('./utils/scheduler');
const app = new Koa()
app.use(require('./middleware/errorMiddleware'));
app.use(koaStatic(__dirname, 'static'))

app.use(koaBody({
  multipart: true,
  formidable: {
    maxFieldsSize: 10 * 1024 * 1024,
  },
}))

app.use(accountMiddleware)
app.use(routes);

// 初始化调度器
initScheduler().catch(err => {
    console.error('调度器初始化失败:', err);
});

const PORT = process.env.PORT

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
});
