import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    ...(process.env.SOCKET_IO_TLS_LIVE != "LOCAL" ? { tls: {} } : {}),
    maxRetriesPerRequest: null
});


export const orderQueue = new Queue('orders', { connection, prefix: '{bull}' });
export const BfCfQueue = new Queue('bfcf', { connection, prefix: '{bfcf_bull}' });
export const checkPendingOrder = new Queue('check_pending_order', { connection, defaultJobOptions: { removeOnComplete: true } });
export const profitLossQueue = new Queue('profit_loss', { connection, defaultJobOptions: { removeOnComplete: true } });

export const orderQueueEvents = new QueueEvents('orders', { connection, prefix: '{bull}' });
export const BfCfQueueEvents = new QueueEvents('bfcf', { connection, prefix: '{bfcf_bull}' });

orderQueueEvents.on('error', (err) => {
    console.error('Order queue events error:', err);
});

BfCfQueueEvents.on('error', (err) => {
    console.error('BfCf queue events error:', err);
});

export const orderQueueEventsReady = orderQueueEvents.waitUntilReady();
export const BfCfQueueEventsReady = BfCfQueueEvents.waitUntilReady();

console.log("BullMQ Queue 'orders' created with Redis", process.env.REDIS_HOST, process.env.REDIS_PORT);
