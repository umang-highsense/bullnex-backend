import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { PositionReport } from "../../models/PositionReport";
import moment from 'moment'
import { col, Op, where as sequelizeWhere } from 'sequelize'
import db_config from "../../config";
import OrderService from '../order/service'
import { Users } from "../../models/users";
import { TokenToUse } from "../../models/TokenToUse";
import { MarketAccess } from "../../models/marketaccess";
import { BrokerDetails } from "../../models/brokerdetails";
import { db } from "../../config/db";
import valanService from '../valan/service'
import redis from "../../config/redis";
import { BfCfQueue, BfCfQueueEvents, BfCfQueueEventsReady, orderQueue, orderQueueEvents, orderQueueEventsReady } from "../../queue/orderQueue";
import IORedis from 'ioredis';

const connection = new IORedis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  ...(process.env.SOCKET_IO_TLS_LIVE != "LOCAL" ? { tls: {} } : {}),
  maxRetriesPerRequest: null
});
class PositionService {

  async getPositionService(req: any) {
    try {
      const { page_no = 1, limit = 10, status = null, mode = null, market_id = null, script_name = null, order_type = null, client_id = null, broker_id = null, master_id = null, expiry_date = null, start_date = null, end_date = null } = req.query
      const user_id = req.user?.id;
      let userIds: number[] = []
      let where: any = {}

      if (req.user.account_type_id == db_config.ROLE.ADMIN) {
        userIds = []
      } else if (req.user.account_type_id == db_config.ROLE.CLIENT || req.user.account_type_id == db_config.ROLE.BROKER) {
        userIds = [user_id]
      } else {
        userIds = await Handler.getUserWiseClients(user_id)
      }

      if (status) {
        if (status?.toUpperCase() != 'OPEN' && status?.toUpperCase() != 'CLOSED') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Status!")
        }

        where.status = status?.toUpperCase()

        if (status?.toUpperCase() == 'CLOSED') {
          where.close_date = await moment().format('YYYY-MM-DD')
        }
      }

      if (mode) {
        if (mode != 'NORMAL' && mode != 'PRO') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Mode!")
        }

        where.mode = mode
      }

      if (market_id) {
        const find_market = await MarketAccess.findOne({ attributes: ['id'], where: { id: market_id }, raw: true })

        if (!find_market) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Market Id!");
        }

        where.market_id = find_market.id

      }

      if (script_name) {

        if (!market_id) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Id is required for script_name filter!");
        }

        const script = await TokenToUse.findOne({ where: { market_access_id: market_id, name: script_name }, raw: true })

        if (!script) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "script name not exists!");
        }

        where.script_name = script.name
      }

      if (expiry_date) {
        let expiry = await moment(expiry_date).format('YYYY-MM-DD')
        const script = await TokenToUse.findAll({ attributes: ['instrument_token'], where: { ...(market_id && { market_access_id: market_id }), expiry: expiry }, raw: true })
        where.instrument_token = { [Op.in]: script?.map((el) => el.instrument_token) || [] }
      }

      if (order_type) {
        if (order_type?.toUpperCase() != 'BUY' && order_type?.toUpperCase() != 'SELL') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid order type!')
        }

        if (order_type == 'BUY') {

          where[Op.and] = [
            sequelizeWhere(col("buy_quantity"), { [Op.gt]: col("sell_quantity") })
          ];

        } else {

          where[Op.and] = [
            sequelizeWhere(col("sell_quantity"), { [Op.gt]: col("buy_quantity") })
          ];

        }

      }

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      let parent_id = req.user_id

      if (req.user.account_type_id != db_config.ROLE.CLIENT && req.user.account_type_id != db_config.ROLE.BROKER) {

        if (master_id) {
          const master = await Users.findOne({ where: { id: master_id, ...(req.user.account_type_id != db_config.ROLE.ADMIN && { created_by: req.user.id }), account_type_id: { [Op.notIn]: [db_config.ROLE.CLIENT] } }, raw: true })

          if (!master) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "you can't see another master's margins!");
          }

          parent_id = master_id
          const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: master_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
          userIds = find_clients.map((el) => el.id)

        }

        if (broker_id) {

          const broker = await Users.findOne({ where: { id: broker_id, created_by: parent_id, account_type_id: db_config.ROLE.BROKER }, raw: true })

          if (!broker) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "broker not exists!");
          }

          parent_id = broker_id
          const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: broker_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
          userIds = find_clients.map((el) => el.id)

        }

        if (client_id) {

          const client = await Users.findOne({ where: { id: client_id, created_by: parent_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

          if (!client) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "you can't see another client's margins!");
          }

          userIds = [client.id]
        }

      }

      const positions = await PositionReport.findAndCountAll({
        where: {
          ...where,
          ...(userIds.length >= 1 ? { user_id: { [Op.in]: userIds } } : {}),
          ...(!status && {
            [Op.or]: [
              { status: "OPEN" },
              {
                status: "CLOSED",
                close_date: moment().format('YYYY-MM-DD')
              }
            ]
          })
        },
        order: [["createdAt", "DESC"]],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit),
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Position Fetch Successfully!", positions);

    } catch (error: any) {
      console.error("Get Position Service error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Failed To Fetch Positions!");
    }
  }

  async positionRollOverService(req: any) {

    let transaction: any = await db.transaction();

    try {
      const user_id = req.user?.id;
      let rolloverPositions = []
      // if (req.user.role_id != db_config.ROLE.CLIENT) {
      //   return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Only Client Can Close Position!")
      // }

      const { position_ids = [] } = req.body

      if (position_ids.length == 0) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Position Id Require!")
      }

      const positions: any = await PositionReport.findAll({
        attributes: ['instrument_token'],
        where: {
          id: { [Op.in]: position_ids },
          // user_id,
          status: "OPEN"
        },
        order: [["createdAt", "DESC"]],
        raw: true
      });

      if (!positions || positions.length === 0) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Position Report Not Found!");
      }

      const tokens = await positions.map((el: any) => el.instrument_token)
      const all_tokens = await TokenToUse.findAll({ raw: true })
      const find_scripts = all_tokens.filter((el: any) => tokens.includes(el.instrument_token) && el.instrument_type === 'FUT');

      if (find_scripts?.length == 0) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You can only roll over FUT scripts. This position cannot be rolled over.');
      }

      const find_current_positions: any = await PositionReport.findAll({
        where: {
          instrument_token: { [Op.in]: find_scripts?.map((el) => el.instrument_token) },
          // user_id,
          status: "OPEN"
        },
        order: [["createdAt", "DESC"]],
        raw: true
      });

      const all_brokers = await BrokerDetails.findAll({ attributes: ['broker_id', 'user_id'], raw: true });
      const all_markets = await MarketAccess.findAll({ raw: true });

      for (let index = 0; index < find_current_positions.length; index++) {
        const position = find_current_positions[index];
        const find_script = await all_tokens.find((el: any) => el.instrument_token == position?.instrument_token)

        if (find_script) {
          const nextMonthToken = this.findNextMonthRolloverToken(find_script, all_tokens);

          if (!nextMonthToken) {
            console.log(`No next-month expiry found for ${find_script?.name} (current expiry: ${find_script?.expiry})`);
            continue;
          }

          const client: any = await Users.findOne({ where: { id: position.user_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
          let order_client_brokers: any = all_brokers.filter((el) => { return el.user_id == position.user_id }).map((el) => { return { broker_id: el.broker_id, client_id: position.user_id } })
          let market = await all_markets.find((el) => el.id == position.market_id)

          let cf_order_type = position.sell_quantity < position.buy_quantity ? 'SELL' : 'BUY'
          let bf_order_type = position.sell_quantity < position.buy_quantity ? 'BUY' : 'SELL'
          let available_quantity = position.available_quantity
          let available_lot = position.available_lot

          let cf_live_price: number;

          const cfRedisKey = `stock:${position?.instrument_token}`;
          const cfRedisData = await redis.get(cfRedisKey);

          if (!cfRedisData) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
          }

          const cfLiveData = JSON.parse(cfRedisData);
          cf_live_price = parseFloat(cfLiveData.last_price);
          console.log(cf_live_price, 'cf_live_price')

          let bf_live_price: number;

          const bfRedisKey = `stock:${nextMonthToken?.instrument_token}`;
          const bfRedisData = await redis.get(bfRedisKey);

          if (!bfRedisData) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
          }

          const bfLiveData = JSON.parse(bfRedisData);
          bf_live_price = parseFloat(bfLiveData.last_price);
          console.log(bf_live_price, 'bf_live_price')

          if ((!cf_live_price || cf_live_price <= 0) || (!bf_live_price || bf_live_price <= 0)) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Live Price!")
          }

          const bfData = { order_status: 'BF', lot : available_lot, quantity: available_quantity, info: req?.info, order_client_brokers: order_client_brokers, user_id: client.id, brokerage: true, instrument_token: nextMonthToken.instrument_token, device: req.info.device, live_price: bf_live_price, order_type: bf_order_type, order_mode: 'MARKET', ip_address: req.ip_address, mode: position.mode, bfcf_for: 'ROLLOVER' };

          const bfOrderJob = await BfCfQueue.add('bfcf', bfData);
          await BfCfQueueEventsReady;

          try {
            await bfOrderJob.waitUntilFinished(BfCfQueueEvents);
          } catch (error: any) {
            console.error('Order processing failed:', error);
            const message = error?.message || 'Order processing failed';
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
          }

          let cf_data = { order_status: 'CF', lot : available_lot, quantity: available_quantity, info: req?.info, order_client_brokers, user_id: client.id, brokerage: true, instrument_token: position.instrument_token, device: req.info.device, live_price: cf_live_price, order_type: cf_order_type, order_mode: 'MARKET', ip_address: req.ip_address, mode: position.mode, bfcf_for: 'ROLLOVER' };

          const cfOrderJob = await BfCfQueue.add('bfcf', cf_data);
          await BfCfQueueEventsReady;

          try {
            await cfOrderJob.waitUntilFinished(BfCfQueueEvents);
          } catch (error: any) {
            console.error('Order processing failed:', error);
            const message = error?.message || 'Order processing failed';
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
          }

          rolloverPositions.push(position?.id)
        }

      }

      const invalidPositions = position_ids.filter((id: any) => !rolloverPositions.includes(id));
      await transaction.commit()

      if (invalidPositions?.length >= 1) {
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Position Rollover completed, but some positions do not have a corresponding future script.", invalidPositions);
      } else {
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Position Rollover Successfully!", invalidPositions);
      }

    } catch (error: any) {
      console.error("Position Rollover Error:", error);
      if (transaction && !transaction?.finished) {
        try { await transaction.rollback(); } catch { }
      }
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  private findNextMonthRolloverToken(currentScript: any, tokenList: any[]) {
    if (!currentScript?.expiry) {
      return null;
    }

    const currentExpiry = moment(currentScript.expiry);
    if (!currentExpiry.isValid()) {
      return null;
    }

    const targetMonthKey = currentExpiry.clone().add(1, 'month').format('YYYY-MM');
    const baseName = (currentScript?.name || '').trim().toUpperCase();
    const strikeValue = Number(currentScript?.strike ?? 0);
    const marketId = currentScript?.market_access_id;

    return tokenList.find((token: any) => {
      if (token?.instrument_type !== 'FUT') {
        return false;
      }

      if ((token?.market_access_id || null) !== marketId) {
        return false;
      }

      const tokenName = (token?.name || '').trim().toUpperCase();
      if (tokenName !== baseName) {
        return false;
      }

      const tokenStrike = Number(token?.strike ?? 0);
      if (tokenStrike !== strikeValue) {
        return false;
      }

      if (token.instrument_token === currentScript.instrument_token) {
        return false;
      }

      const tokenExpiry = moment(token?.expiry);
      if (!tokenExpiry.isValid()) {
        return false;
      }

      return tokenExpiry.format('YYYY-MM') === targetMonthKey;
    }) || null;
  }

  async closeAllPosition(req: any, position_id: number[], user_id: number) {
    try {
      const positions: any = await PositionReport.findAll({
        where: { id: { [Op.in]: position_id }, user_id, status: "OPEN" },
        order: [["createdAt", "DESC"]],
        raw: true,
      });

      const brokers = await BrokerDetails.findAll({
        attributes: ['broker_id'],
        where: { user_id },
        raw: true,
      });

      const order_client_brokers: any = brokers.map((el) => ({
        broker_id: el.broker_id,
        client_id: user_id,
      }));

      for (const element of positions) {
        const redisKey = `stock:${element.instrument_token}`;
        const redisData = await connection.get(redisKey);

        if (!redisData) {
          return { status: false, message: "Live Price Data Not Found!" };
        }

        const liveData = JSON.parse(redisData);
        const price = parseFloat(liveData.last_price);

        if (!price || price <= 0) {
          return { status: false, message: "Invalid Live Price!" };
        }

        // ✅ Add job to queue
        const job = await orderQueue.add("default", {
          info: req?.info,
          user_id: req.user.id,
          lot: element.available_lot,
          device: req.info.device,
          order_client_brokers,
          ip_address: req.ip_address,
          mode: req?.user?.mode,
          instrument_token: element.instrument_token,
          live_price: price,
          quantity: element.available_quantity,
          order_type:
            element?.sell_quantity < element?.buy_quantity ? "SELL" : "BUY",
          order_mode: "MARKET",
          limit_price: null,
        });

        // ✅ Wait until this job completes before moving to the next
        try {
          await job.waitUntilFinished(orderQueueEvents);
          console.log(`✅ Position ${element.id} closed successfully`);
        } catch (error: any) {
          console.error(`❌ Error closing position ${element.id}:`, error);
          return { status: false, message: error?.message || "Order processing failed" };
        }
      }

      return { status: true, message: "All positions successfully closed!" };
    } catch (error: any) {
      console.error("Close Position Service error:", error);
      return { status: false, message: "Failed To Close Positions!" };
    }
  }

  async closePositionService(req: any) {
    try {
      const user_id = req.user?.id;

      if (req.user.account_type_id != db_config.ROLE.CLIENT) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Only Client Can Close Position!")
      }

      const { position_id = [] } = req.body

      if (position_id.length == 0) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Position Id Require!")
      }

      const positions: any = await PositionReport.findAll({ where: { id: { [Op.in]: position_id }, user_id, status: "OPEN" }, order: [["createdAt", "DESC"]], raw: true });

      if (!positions || positions.length === 0) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Position Report Not Found!");
      }

      const close_all_position = await this.closeAllPosition(req, position_id, user_id)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Position Close Successfully!", null);

    } catch (error: any) {
      console.error("Close Position Service error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Failed To Fetch Positions!");
    }
  }

}

export default new PositionService();