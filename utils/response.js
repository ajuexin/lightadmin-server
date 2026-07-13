function success(ctx, data = null, msg = 'success', code = 200){
    ctx.body = {
        data,
        msg,
        code
    }
}

function error(ctx, msg = 'error', data = null, code = 500){
    ctx.body = {
        code,
        msg,
        data
    }
}

module.exports = {
    success,
    error
}