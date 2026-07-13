class HttpException extends Error {
  constructor(message = '服务器错误', code = 500) {
    super(message);
    this.code = code;
  }
}

class BadRequestException extends HttpException {
  constructor(message = '参数错误') {
    super(message, 400);
  }
}

class NotFoundException extends HttpException {
  constructor(message = '资源不存在') {
    super(message, 404);
  }
}

class UnauthorizedException extends HttpException {
  constructor(message = '未授权') {
    super(message, 401);
  }
}

class ForbiddenException extends HttpException {
  constructor(message = '权限不足') {
    super(message, 403);
  }
}

module.exports = {
  HttpException,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  ForbiddenException
};