module.exports = {
    addUserRules: {
        username: { type: 'string', required: true, message: '请输入用户名' },
        password: { type: 'string', required: true, message: '请输入密码' },
    },
    userLoginRules: {
        username: { type: 'string', required: true, message: '请输入用户名' },
        password: { type: 'string', required: true, message: '请输入密码' },
    },
    updateUserRules: {
        id: { type: 'number', required: true, message: '请输入number类型id' },
        username: { type: 'string', required: true, message: '请输入用户名' },
    },
    deleteUserRules: {
        id: { type: 'string', required: true, message: '请输入string类型id' },
    },
    getUserRules: {
        id: { type: 'string', required: true, message: '请输入string类型id' },
    }
}