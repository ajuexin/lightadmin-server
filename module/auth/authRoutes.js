const Router = require('koa-router');
const { refreshToken } = require('./authController');

const router = new Router();

router.post('/refreshToken', refreshToken);

module.exports = router.routes();
