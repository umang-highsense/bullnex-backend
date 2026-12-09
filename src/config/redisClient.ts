import Redis, { RedisOptions } from 'ioredis';
import dotenv from 'dotenv';
dotenv.config();

/**
 * Shared Redis setup. Redis is optional for starting the server:
 * if it is down, clients keep retrying in the background (at most every 10s)
 * and log one short warning per outage instead of a stack trace per retry.
 */
export const redisOptions = (): RedisOptions => ({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    ...(process.env.SOCKET_IO_TLS_LIVE != 'LOCAL' ? { tls: {} } : {}),
    retryStrategy: (times: number) => Math.min(times * 500, 10000),
});

const down = new Set<string>();

export const logRedisError = (name: string) => (err: any) => {
    if (down.has(name)) return;
    down.add(name);
    console.warn(`⚠️  Redis [${name}] unavailable (${err?.code || err?.message}). Continuing without it; retrying in background.`);
};

export const markRedisReady = (name: string) => {
    console.log(down.delete(name) ? `✅ Redis [${name}] reconnected` : `🚀 Redis [${name}] ready`);
};

export const createRedisClient = (name: string, extra: RedisOptions = {}) => {
    const client = new Redis({ ...redisOptions(), ...extra });
    client.on('error', logRedisError(name));
    client.on('ready', () => markRedisReady(name));
    return client;
};
