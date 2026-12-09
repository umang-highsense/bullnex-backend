import { createRedisClient } from './redisClient';

const redis = createRedisClient('main', { maxRetriesPerRequest: null });

export default redis;
