import Redis from 'ioredis';
import dotenv from 'dotenv';
dotenv.config();

const redis = new Redis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    ...(process.env.SOCKET_IO_TLS_LIVE != "LOCAL" ? { tls: {} } : {}),
    maxRetriesPerRequest: null
});

// DEBUG CONNECTION
redis.on('connect', () => console.log('Redis connected'));
redis.on('ready', () => console.log('🚀 Redis ready'));
redis.on('error', (err) => console.error('Redis error:', err));
redis.on('close', () => console.warn('🔌 Redis connection closed'));

export default redis;
