const response = require('../../utils/response');
const { createToken, verifyRefreshToken, createRefreshToken } = require("../../utils/auth");

exports.refreshToken = async ctx => {
    try {
        const { refreshToken } = ctx.request.body;
        if (!refreshToken) return response.error(ctx, "缺少 Refresh Token");
        // 校验 Refresh Token
        const decoded = verifyRefreshToken(refreshToken);
        if (!decoded) return response.error(ctx, "Refresh Token 已过期");


        delete decoded.iat
        delete decoded.exp
        // 生成新 Token
        const newToken = createToken(decoded);
        const newRefreshToken = createRefreshToken(decoded);

        return response.success(ctx, { token: newToken, refreshToken: newRefreshToken });
    } catch (err) {
        console.log(err, 'refreshToken')
        response.error(ctx, "刷新 Token 失败");
    }
};
