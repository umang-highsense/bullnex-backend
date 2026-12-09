import { db } from './src/config/db';
import dotenv from 'dotenv'
import { createServer } from "http";
import { Server } from "socket.io";
import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import orderRoute from './src/app/order/router'
import authRoute from './src/app/auth/router';
import roleRoute from './src/app/role/router';
import userRoutes from './src/app/user/router';
import usersRoutes from './src/app/users/router';
import proUsersRoutes from './src/app/pro_routes/pro_users/router';
import proTradesRoutes from './src/app/pro_routes/trades/router';
import marketaccesRoutes from './src/app/market_access/router';
import scriptRoutes from './src/app/scripts/router';
import dashboardRoutes from './src/app/dashboard/router';
import cronRoutes from './src/app/cron/router';
import holidayRoutes from './src/app/holiday/router';
import financialRoutes from './src/app/financials/router';
import childRoutes from './src/app/childs/router';
import activityRoutes from './src/app/activity/router';
import tradesRoutes from './src/app/trades/router';
import masterSettingRoutes from './src/app/master_setting/router';
import watchlistRoute from './src/app/watchlist/router'
import meRoute from './src/app/me/router';
import rulesRoute from './src/app/rules/router';
import segmentRoute from './src/app/segment_time/router';
import valanRoute from './src/app/valan/router';
import switchRoute from './src/app/pro_routes/switch/router';
import linkAccountRoute from './src/app/link_account/router';
import feedbackResonRoute from './src/app/feedback_reason/router';
import helpSupportRoute from './src/app/help_support/router';
import brokerRefreshRoute from './src/app/broker_refresh/router';
import appGuideRoute from './src/app/app_guide/router';
import faqRoute from './src/app/faq/router';
import quantitySettingRoute from './src/app/quantity_setting/router';

import appSwitchRoute from './src/app/app/switch/router';
import appAuthRoute from './src/app/app/auth/router';
import appWatchlistRoute from './src/app/app/watchlist/router';
import appMarketRoute from './src/app/app/market_access/router';
import appMeRoute from './src/app/app/me/router';
import appRulesRoute from './src/app/app/rules/router';
import appOrderRoute from './src/app/app/order/router'
import appPositionRoute from './src/app/app/position_report/router'
import appTradesRoute from './src/app/app/trades/router'
import appBlockedScriptRoutes from './src/app/app/blocked_script/router'
import appLinkAccountRoute from './src/app/app/link_account/router';
import appHelpSupportRoute from './src/app/app/help_support/router';
import appQuantitySettingRoute from './src/app/app/quantity_setting/router';
import appAppGuideRoute from './src/app/app/app_guide/router';
import appFaqRoute from './src/app/app/faq/router';

import { OrderType, pendingOrdersMap } from './src/app/watchlist/service';
import positionRoute from './src/app/position_report/router'
import blockedScriptRoutes from './src/app/blocked_script/router'
import paymentRoute from './src/app/payment/router';
import rolePermissionRoute from './src/app/role_permission/router';
// import logsRoute from './src/app/logs/router'; // TODO: module missing
// import appLogsRoute from './src/app/app/logs/router'; // TODO: module missing
import fileRoute from './src/app/file/router';
import './src/app/cron/cron.service';
import healthRoute from './src/app/health/router';
import './src/app/health/health.service';

import requestIp from 'request-ip';
import net from 'net';
import { UAParser } from "ua-parser-js";

dotenv.config()
const app = Fastify()
const port = process.env.SERVER_PORT || 4026;

app.addHook('onRequest', (request: any, reply, done) => {
  let ip: any = requestIp.getClientIp(request); // May return IPv6 or IPv4

  // Normalize IPv6-mapped IPv4 (e.g., ::ffff:192.168.0.1)
  if (ip && ip.startsWith('::ffff:')) {
    ip = ip.replace('::ffff:', '');
  }

  // Validate it’s a proper IPv4 address
  if (net.isIPv4(ip)) {
    request.ip_address = ip
  }

  const userAgent = request.headers["user-agent"] || "";
  const parser = new UAParser(userAgent);
  const result = parser.getResult();
  let deviceType = result.device.type || "Unknown";
  const agent = `${result.browser.name || "Unknown"} ${result.browser.version || ""}`.trim();

  request.info = {
    device: result.device.model || result.os.name || "Unknown",
    version: result.os.version || "Unknown",
    user_agent: agent,
    device_type: deviceType
  };


  done();
});

import { createRedisClient } from './src/config/redisClient'
import { Order } from './src/models/order';
const socketIOPort = 5050

// Redis is optional for starting the server (see src/config/redisClient.ts)
const redis = createRedisClient('server');

(async () => {
  try {
    console.log('Connecting to PostgreSQL database...');
    await db.authenticate();
    console.log('✅ PostgreSQL database connected successfully.');

    await db.query(`SET TIMEZONE TO 'Asia/Kolkata'  `);
    const [result]: any = await db.query(`SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' LIMIT 1) AS table_exists;`);
    const table = result[0]?.table_exists;

    if (!table) {
      // No "SET session_replication_role" here: managed Postgres (Render etc.)
      // forbids it for non-superusers, and the database is empty at this point,
      // so there is no data for foreign-key checks to block.
      await db.sync({
        force: true,
        alter: false,
        logging: process.env.SERVER_MODE === 'LIVE' ? false : false,
      });

      console.log(`✅ Table created!`)
    }

    await db.sync({
      alter: true,
      logging: process.env.SERVER_MODE === 'LIVE' ? false : false,
    });

    console.log('✅ Tables synced successfully.');

  } catch (err) {
    console.error('❌ Database connection or sync error --->', err);
    process?.exit(1); // Optionally stop the app on failure
  }
})();


app.register(cors, {
  origin: '*',
  // origin: (origin, cb) => cb(null, true),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
});

app.register(multipart);
app.register(healthRoute, { prefix: '/api' });
app.register(watchlistRoute, { prefix: '/api/watchlist' });
app.register(orderRoute, { prefix: '/api/order' });
app.register(positionRoute, { prefix: '/api/position' });
app.register(authRoute, { prefix: '/api/auth' });
app.register(roleRoute, { prefix: '/api/role' });
app.register(userRoutes, { prefix: '/api/user' });
app.register(usersRoutes, { prefix: '/api/users' });
app.register(proUsersRoutes, { prefix: '/api/pro-users' });
app.register(proTradesRoutes, { prefix: '/api/pro/trades' });
app.register(marketaccesRoutes, { prefix: '/api/market/access' });
app.register(blockedScriptRoutes, { prefix: '/api/blocked-script' });
app.register(scriptRoutes, { prefix: '/api/script' });
app.register(dashboardRoutes, { prefix: '/api/dashboard' });
app.register(cronRoutes, { prefix: '/api/cron-route' });
app.register(holidayRoutes, { prefix: '/api/holiday' });
app.register(financialRoutes, { prefix: '/api/financial' });
app.register(childRoutes, { prefix: '/api/child' });
app.register(activityRoutes, { prefix: '/api/activity' });
app.register(masterSettingRoutes, { prefix: '/api/master-setting' });
app.register(tradesRoutes, { prefix: '/api/trades' });
app.register(meRoute, { prefix: '/api/me' });
app.register(rulesRoute, { prefix: '/api/rules' });
app.register(segmentRoute, { prefix: '/api/segment-timing' });
app.register(valanRoute, { prefix: '/api/valan' });
app.register(switchRoute, { prefix: '/api/switch' });
app.register(linkAccountRoute, { prefix: '/api/link-account' });
app.register(feedbackResonRoute, { prefix: '/api/feedback-reson' });
app.register(paymentRoute, { prefix: '/api/payment' });
app.register(rolePermissionRoute, { prefix: '/api/role-permission' });
// app.register(logsRoute, { prefix: '/api/logs' });
app.register(fileRoute, { prefix: '/api/file' });
app.register(faqRoute, { prefix: '/api/help-support/faq' });
app.register(quantitySettingRoute, { prefix: '/api/quantity-setting' });
app.register(appGuideRoute, { prefix: '/api/help-support/app-guide' });
app.register(helpSupportRoute, { prefix: '/api/help-support' });
app.register(brokerRefreshRoute, { prefix: '/api/broker-refresh' });

app.register(appSwitchRoute, { prefix: '/app/api/switch' });
app.register(appAuthRoute, { prefix: '/app/api/auth' });
app.register(appWatchlistRoute, { prefix: '/app/api/watchlist' });
app.register(appMarketRoute, { prefix: '/app/api/market-access' });
app.register(appMeRoute, { prefix: '/app/api/me' });
app.register(appRulesRoute, { prefix: '/app/api/rules' });
app.register(appOrderRoute, { prefix: '/app/api/order' });
app.register(appPositionRoute, { prefix: '/app/api/position' });
app.register(appTradesRoute, { prefix: '/app/api/trades' });
app.register(appBlockedScriptRoutes, { prefix: '/app/api/blocked-script' });
app.register(appLinkAccountRoute, { prefix: '/app/api/link-account' });
app.register(appFaqRoute, { prefix: '/app/api/help-support/faq' });
app.register(appAppGuideRoute, { prefix: '/app/api/help-support/app-guide' });
app.register(appHelpSupportRoute, { prefix: '/app/api/help-support' });
app.register(appQuantitySettingRoute, { prefix: '/app/api/quantity-setting' });
// app.register(appLogsRoute, { prefix: '/app/api/logs' });


// const subscriber = new Redis({
//   host: process.env.REDIS_HOST,
//   port: Number(process.env.REDIS_PORT),
// });

// maxRetriesPerRequest: null -> the subscribe waits until Redis is reachable instead of failing
const subscriber = createRedisClient('subscriber', { maxRetriesPerRequest: null });
console.log('Connecting to Redis:', process.env.REDIS_HOST, process.env.REDIS_PORT);

subscriber.subscribe("stock_updates", (err) => {
  if (err) return console.warn("⚠️  Could not subscribe to Redis channel stock_updates:", err.message);
  console.log("Subscribed to Redis channel: stock_updates");
});
const httpServer = createServer(app as any);
export const io = new Server(httpServer, {
  cors: {
    // origin: (origin, cb) => cb(null, true),
    origin: "*",
    credentials: true
  },
});
const stockSubscribers: Map<string, Set<string>> = new Map();

io.on("connection", (socket) => {
  const userId = socket.handshake.query.user_id?.toString();
  console.log("User connected:", socket.id, "User ID:", userId);

  socket.on("subscribe_stocks", (symbols: string[]) => {
    symbols.forEach((symbol) => {
      if (!stockSubscribers.has(symbol)) {
        stockSubscribers.set(symbol, new Set());
      }
      stockSubscribers.get(symbol)!.add(socket.id);
      console.log(`User ${socket.id} subscribed to ${symbol}`);
    });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    for (const [symbol, set] of stockSubscribers.entries()) {
      set.delete(socket.id);
      if (set.size === 0) {
        stockSubscribers.delete(symbol);
      }
    }
  });
});


subscriber.on('message', async (channel, message) => {
  if (channel !== 'stock_updates') return;

  try {
    const update = JSON.parse(message);
    const instrumentToken = Number(update.instrument_token);
    const lastPrice = Math.round(Number(update.last_price));

    if (!instrumentToken || isNaN(lastPrice)) return;

    const redisKey = `stock:${instrumentToken}`;
    await redis.set(redisKey, JSON.stringify(update));

    const ordersSet = pendingOrdersMap.get(instrumentToken);
    if (!ordersSet || ordersSet.size === 0) return;

    for (const order of Array.from(ordersSet) as OrderType[]) {
      const shouldExecute =
        (order.order_type === 'BUY' && order.price >= lastPrice) ||
        (order.order_type === 'SELL' && order.price <= lastPrice);

      if (shouldExecute) {
        await Order.update({ status: 'EXECUTED' }, { where: { id: order.id } });
        ordersSet.delete(order);
        console.log(`Order executed [${order.id}] for user [${order.user_id}]`);
      }
    }

    if (ordersSet.size === 0) {
      pendingOrdersMap.delete(instrumentToken);
    }
  } catch (err) {
    console.error('Redis message handler error:', err);
  }
});

const startServer = async () => {
  try {
    await app.listen({ port: Number(port), host: '0.0.0.0' });
    console.log(`Bullnex Backend Server Running At http://localhost:${port}`);

  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};


// async function init() {
//   try {
//     await connectToKiteSocket(redis);
//     httpServer.listen(socketIOPort, () => {
//       console.log(`⚡️ Socket.IO server running at http://localhost:${socketIOPort}`);
//     });
//   } catch (error) {
//     console.error('Error initializing server:', error);
//   }
// }
// init()
startServer();
