const response = require('../utils/response');

module.exports = async (ctx, next) => {
    try {
        await next();
    } catch (err) {
        // 已知的业务异常
        if (err.code && err.code >= 100 && err.code < 600) {
            response.error(ctx, err.message, null, err.code);
        } else {
            // 未知异常：记录日志，返回统一格式
            console.error('未知错误：', err);
            response.error(ctx, '服务器内部错误', 500);
        }
    }
};