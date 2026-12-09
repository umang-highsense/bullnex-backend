import { Queue, QueueEvents } from 'bullmq';
import { createRedisClient, logRedisError } from '../config/redisClient';

const connection = createRedisClient('queue', { maxRetriesPerRequest: null });


export const orderQueue = new Queue('orders', { connection, prefix: '{bull}' });
export const BfCfQueue = new Queue('bfcf', { connection, prefix: '{bfcf_bull}' });
export const checkPendingOrder = new Queue('check_pending_order', { connection, defaultJobOptions: { removeOnComplete: true } });
export const profitLossQueue = new Queue('profit_loss', { connection, defaultJobOptions: { removeOnComplete: true } });

export const orderQueueEvents = new QueueEvents('orders', { connection, prefix: '{bull}' });
export const BfCfQueueEvents = new QueueEvents('bfcf', { connection, prefix: '{bfcf_bull}' });

// Redis is optional at startup: log one warning per outage instead of crashing/spamming
orderQueue.on('error', logRedisError('queue:orders'));
BfCfQueue.on('error', logRedisError('queue:bfcf'));
checkPendingOrder.on('error', logRedisError('queue:check_pending_order'));
profitLossQueue.on('error', logRedisError('queue:profit_loss'));
orderQueueEvents.on('error', logRedisError('queue-events:orders'));
BfCfQueueEvents.on('error', logRedisError('queue-events:bfcf'));

export const orderQueueEventsReady = orderQueueEvents.waitUntilReady();
export const BfCfQueueEventsReady = BfCfQueueEvents.waitUntilReady();
// Avoid an unhandled rejection at startup when Redis is down (callers still see the error when they await)
orderQueueEventsReady.catch(() => { });
BfCfQueueEventsReady.catch(() => { });

console.log("BullMQ Queue 'orders' created with Redis", process.env.REDIS_HOST, process.env.REDIS_PORT);
