const Redis = require('ioredis');

// 从环境变量读取配置，默认值为本地默认端口
const REDIS_URL = process.env.REDIS_URL;

let redis = null;

/**
 * 初始化 Redis 连接（只会初始化一次）
 */
function initRedis() {
  if (redis) return redis;

  redis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 3,        // 最大重试次数
    retryStrategy(times) {
      if (times > 3) return null;   // 超过3次不再重连
      return Math.min(times * 200, 2000); // 递增延迟
    },
    reconnectOnError(err) {
      // 某些错误（如 READONLY）允许重连
      const targetError = 'READONLY';
      if (err.message.includes(targetError)) return true;
      return false;
    },
  });

  redis.on('connect', () => {
    console.log('Redis 连接成功');
  });

  redis.on('error', (err) => {
    console.error('Redis 错误:', err.message);
  });

  redis.on('close', () => {
    console.warn('Redis 连接关闭');
  });

  return redis;
}

/**
 * 获取 Redis 实例（先确保已初始化）
 */
function getRedis() {
  if (!redis) {
    return initRedis();
  }
  return redis;
}

/**
 * 设置缓存（带过期时间，单位秒）
 */
async function cacheSet(key, value, expire = 3600) {
  const r = getRedis();
  if (typeof value === 'object') {
    value = JSON.stringify(value);
  }
  await r.set(key, value, 'EX', expire);
}

/**
 * 获取缓存（自动 JSON 解析）
 */
async function cacheGet(key) {
  const r = getRedis();
  const val = await r.get(key);
  if (!val) return null;
  try {
    return JSON.parse(val);
  } catch {
    return val;   // 普通字符串直接返回
  }
}

/**
 * 删除缓存
 */
async function cacheDel(key) {
  const r = getRedis();
  await r.del(key);
}

/**
 * 简易分布式锁
 * @param {string} lockKey   锁的键
 * @param {number} expire    过期时间（秒），防止死锁
 * @returns {string|null}    锁的值（用于释放），获取失败返回 null
 */
async function acquireLock(lockKey, expire = 10) {
  const r = getRedis();
  const lockValue = `${Date.now()}-${Math.random()}`;   // 唯一标识
  const result = await r.set(lockKey, lockValue, 'NX', 'EX', expire);
  return result === 'OK' ? lockValue : null;
}

/**
 * 释放分布式锁（需传入获取时的 value 进行校验）
 */
async function releaseLock(lockKey, lockValue) {
  const r = getRedis();
  const script = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;
  await r.eval(script, 1, lockKey, lockValue);
}

module.exports = {
  initRedis,
  getRedis,
  cacheSet,
  cacheGet,
  cacheDel,
  acquireLock,
  releaseLock,
};