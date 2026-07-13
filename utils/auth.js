const jwt = require('jsonwebtoken');

// 生成 Access Token（2小时有效）
exports.createToken = (payload) => {
    return jwt.sign(payload, process.env.JTW_SECRET, {
        expiresIn: process.env.JTW_EXPIRE
    });
};

// 生成 Refresh Token（7天有效）
exports.createRefreshToken = (payload) => {
    return jwt.sign(payload,  process.env.REFRESH_JTW_SECRET, {
        expiresIn: process.env.REFRESH_JTW_EXPIRE
    });
};

// 校验 Access Token
exports.verifyToken = (token) => {
    try {
        return jwt.verify(token, process.env.JTW_SECRET);
    } catch (err) {
        return null; // 过期或者无效
    }
};

// 校验 Refresh Token
exports.verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, process.env.REFRESH_JTW_SECRET);
    } catch (err) {
        return null; // 过期或者无效
    }
};
