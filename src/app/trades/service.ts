import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { col, literal, Op, Sequelize, where } from "sequelize";
import { Order } from "../../models/order";
import { MarketAccess } from "../../models/marketaccess";
import { Users } from "../../models/users";
import moment from 'moment'
import db_config from "../../config";
import { TokenToUse } from "../../models/TokenToUse";
import { BrokerDetails } from "../../models/brokerdetails";
import { ClientBrokerDetails } from "../../models/client_broker_details";
import { MarginDetails } from "../../models/margindetails";
import { PositionReport } from "../../models/PositionReport";
import { UserWallet } from "../../models/user_wallet";
import OrderService from '../order/service'
import { ManualTrading } from "../../models/manual_trading";
import { checkPendingOrder } from "../../queue/orderQueue";
import { JobHistory } from "../../models/job_history";
import redis from "../../config/redis";
import { ManualTradeJobHistory } from "../../models/manual_trade_job_history";

class TradesService {

  async getExecuteTradesService(req: any) {
    try {

      const { mode = null, strike_id = null, start_date = null, end_date = null, market_id = null, script_name = null, client_id = null, master_id = null, broker_id = null, order_type = null, order_mode = null, page_no = 1, limit = 10 } = req.query
      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();
      let where: any = { createdAt: { [Op.between]: [startOfToday, endOfToday] } }
      let client_where: any = {}

      if (mode) {
        if (mode != 'NORMAL' && mode != 'PRO') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Mode!")
        }

        where.mode = mode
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

      if (strike_id) {

        const script = await TokenToUse.findOne({ where: { id: strike_id }, raw: true })

        if (!script) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "strike not exists!");
        }

        where.strike = script.strike
      }

      if (client_id) {

        const client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

        if (!client) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not exists!");
        }

        where.user_id = client.id
      }

      if (order_type) {
        if (order_type?.toUpperCase() != 'BUY' && order_type?.toUpperCase() != 'SELL') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid order type!')
        }
        where.order_type = order_type?.toUpperCase()
      }

      if (master_id) {
        const master = await Users.findOne({ where: { id: master_id }, raw: true })

        if (!master) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "master not exists!");
        }

        if (broker_id) {
          const broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER, created_by: master_id }, raw: true })

          if (!broker) {
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", []);
          }

        } else {
          const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: master_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
          where.user_id = { [Op.in]: find_clients.map((el) => el.id) }
        }


      }

      if (order_mode) {
        if (order_mode?.toUpperCase() != 'MARKET' && order_mode?.toUpperCase() != 'LIMIT') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid order mode!')
        }
        where.order_mode = order_mode?.toUpperCase()
      }

      if (broker_id) {

        const broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER }, raw: true })

        if (!broker) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "broker not exists!");
        }

        if (client_id) {
          const find_client = await BrokerDetails.findOne({ where: { broker_id: broker.id, user_id: client_id } })

          if (!find_client) {
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", []);
          }

          client_where.client_id = client_id
        }

        delete where.client_id
        client_where.broker_id = broker.id

      }

      const orders = await Order.findAndCountAll({
        where: { status: 'EXECUTED', ...where },
        attributes: ['id', 'user_id', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: ClientBrokerDetails,
            as: 'order_brokers',
            where: { ...client_where },
            required: Object.keys(client_where).length >= 1
          }
        ],
        distinct: true,
        col: 'id',
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error in Fetch Latest Trades:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getPendingTradesService(req: any) {
    try {

      const { mode = null, strike_id = null, start_date = null, end_date = null, market_id = null, script_name = null, client_id = null, master_id = null, broker_id = null, order_type = null, order_mode = null, page_no = 1, limit = 10 } = req.query
      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();
      let where: any = { createdAt: { [Op.between]: [startOfToday, endOfToday] } }
      let client_where: any = {}

      if (mode) {
        if (mode != 'NORMAL' && mode != 'PRO') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Mode!")
        }

        where.mode = mode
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

      if (strike_id) {

        const script = await TokenToUse.findOne({ where: { id: strike_id }, raw: true })

        if (!script) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "strike not exists!");
        }

        where.strike = script.strike
      }

      if (client_id) {

        const client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

        if (!client) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not exists!");
        }

        where.user_id = client.id
      }

      if (order_type) {
        if (order_type?.toUpperCase() != 'BUY' && order_type?.toUpperCase() != 'SELL') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid order type!')
        }
        where.order_type = order_type?.toUpperCase()
      }

      if (master_id) {
        const master = await Users.findOne({ where: { id: master_id }, raw: true })

        if (!master) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "master not exists!");
        }

        if (broker_id) {
          const broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER, created_by: master_id }, raw: true })

          if (!broker) {
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", []);
          }

        } else {
          const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: master_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
          where.user_id = { [Op.in]: find_clients.map((el) => el.id) }
        }


      }

      if (order_mode) {
        if (order_mode?.toUpperCase() != 'MARKET' && order_mode?.toUpperCase() != 'LIMIT') {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid order mode!')
        }
        where.order_mode = order_mode?.toUpperCase()
      }

      if (broker_id) {

        const broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER }, raw: true })

        if (!broker) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "broker not exists!");
        }

        if (client_id) {
          const find_client = await BrokerDetails.findOne({ where: { broker_id: broker.id, user_id: client_id } })

          if (!find_client) {
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", []);
          }

          client_where.client_id = client_id
        }

        delete where.client_id
        client_where.broker_id = broker.id

      }

      const orders = await Order.findAndCountAll({
        where: { status: 'PENDING', ...where },
        attributes: ['id', 'user_id', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: ClientBrokerDetails,
            as: 'order_brokers',
            where: { ...client_where },
            required: Object.keys(client_where).length >= 1
          }
        ],
        distinct: true,
        col: 'id',
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      console.log(orders.rows.length, orders.count)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error in Fetch Latest Trades:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getMarginManagmentService(req: any) {
    try {

      const { page_no = 1, limit = 10, client_id = null, master_id = null, broker_id = null } = req.query
      let where: any = {}

      // if (req.user.account_type_id == db_config.ROLE.ADMIN) {
      //   if (client_id) {

      //     const client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      //     if (!client) {
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not exists!");
      //     }

      //     where.id = client.id
      //   }

      //   if (master_id) {
      //     const master = await Users.findOne({ where: { id: master_id }, raw: true })

      //     if (!master) {
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "master not exists!");
      //     }

      //     if (broker_id) {
      //       const broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER, created_by: master_id }, raw: true })

      //       if (!broker) {
      //         return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", []);
      //       }

      //       const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: broker_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
      //       where.id = { [Op.in]: find_clients.map((el) => el.id) }

      //     } else {

      //       if (client_id) {

      //         const client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT, created_by: master_id }, raw: true })

      //         if (!client) {
      //           return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", []);
      //         }

      //       } else {

      //         const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: master_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
      //         where.id = { [Op.in]: find_clients.map((el) => el.id) }

      //       }

      //     }

      //   }

      //   if (broker_id) {

      //     const broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER }, raw: true })

      //     if (!broker) {
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "broker not exists!");
      //     }

      //     if (client_id) {
      //       const find_client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT } })

      //       if (!find_client) {
      //         return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", []);
      //       }

      //       where.id = client_id
      //     } else {
      //       where.id = broker.id
      //     }

      //   }
      // } else {

      //   if (req.user.account_type_id != db_config.ROLE.CLIENT && req.user.account_type_id != db_config.ROLE.BROKER) {

      //     let parent_id = req.user_id

      //     if (master_id) {
      //       const master = await Users.findOne({ where: { id: master_id, created_by: req.user.id, account_type_id: { [Op.notIn]: [db_config.ROLE.CLIENT] } }, raw: true })

      //       if (!master) {
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "you can't see another master's margins!");
      //       }

      //       parent_id = master_id
      //       const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: master_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
      //       where.id = { [Op.in]: find_clients.map((el) => el.id) }

      //     }

      //     if (broker_id) {

      //       const broker = await Users.findOne({ where: { id: broker_id, created_by: parent_id, account_type_id: db_config.ROLE.BROKER }, raw: true })

      //       if (!broker) {
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "broker not exists!");
      //       }

      //       parent_id = broker_id
      //       const find_clients = await Users.findAll({ attributes: ['id'], where: { created_by: broker_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })
      //       where.id = { [Op.in]: find_clients.map((el) => el.id) }

      //     }

      //     if (client_id) {

      //       const client = await Users.findOne({ where: { id: client_id, created_by: parent_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      //       if (!client) {
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "you can't see another client's margins!");
      //       }

      //       where.id = client.id
      //     }

      //   }

      // }

      //master
      //broker
      //client

      let parent_id = req?.user?.id

      if (master_id) {
        const master = await Users.findOne({ where: { id: master_id }, raw: true })

        if (!master) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "master not exists!");
        }

        let ids = await Handler.getAllDownlineClientIds(master_id)

        const find_clients = await Users.findAll({ attributes: ['id'], where: { ...(req?.user?.account_type_id != db_config.ROLE.ADMIN && { created_by: req?.user?.id }), id: { [Op.in]: ids }, account_type_id: db_config.ROLE.CLIENT }, raw: true })
        where.id = { [Op.in]: find_clients.map((el) => el.id) }
        parent_id = master_id
      }

      if (broker_id) {
        const broker = await Users.findOne({ where: { ...(req?.user?.account_type_id != db_config.ROLE.ADMIN && { created_by: parent_id }), id: broker_id }, raw: true })

        if (!broker) {
          return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", []);
        }

        const clients = await ClientBrokerDetails.findAll({ attributes: ['client_id'], where: { broker_id }, raw: true })
        let ids = await clients?.map((el) => el.client_id) || []

        where.id = { [Op.in]: ids }

      }

      if (client_id) {
        const client = await Users.findOne({ where: { ...(req?.user?.account_type_id != db_config.ROLE.ADMIN && { created_by: parent_id }), id: client_id }, raw: true })

        if (!client) {
          return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", []);
        }

        where.id = client_id

      }

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const startOfDay = moment().startOf('day').utcOffset(330).format('YYYY-MM-DD HH:mm:ssZ');
      const endOfDay = moment().endOf('day').utcOffset(330).format('YYYY-MM-DD HH:mm:ssZ');

      const margins = await Users.findAndCountAll({
        where: { ...where, account_type_id: db_config.ROLE.CLIENT },
        include: [
          {
            model: MarginDetails,
            as: 'margin_limits_details',
            required: true,
            attributes: ['id', 'margin_type', 'margin_value'],
            include: [
              {
                model: MarketAccess,
                as: 'market',
                attributes: ['id', 'name']
              },
              {
                model: PositionReport,
                as: 'position',
                attributes: ['id', 'mtm', 'lot_size', 'total_quantity', 'sell_quantity', 'buy_quantity', 'buy_amount', 'sell_amount', [literal(`CASE WHEN "margin_limits_details->position"."buy_quantity" > "margin_limits_details->position"."sell_quantity" THEN 'BUY' ELSE 'SELL' END`), 'order_type']],
                where: { createdAt: { [Op.between]: [startOfToday, endOfToday] }, market_id: { [Op.eq]: col("margin_limits_details.market.id") } },
                required: false
              },
              {
                model: Order,
                as: 'orders',
                attributes: ['id', 'limit_price', 'lot_size', 'quantity'],
                where: { status: 'PENDING', createdAt: { [Op.between]: [startOfToday, endOfToday] }, market_id: { [Op.eq]: col("margin_limits_details.market.id") } },
                required: false
              }
            ]
          },
          {
            model: UserWallet,
            as: 'user_wallet',
            attributes: ['id', 'balance']
          }
        ],
        distinct: true,
        attributes: ['id', 'username', 'accountcode', [
          literal(`
            COALESCE((
              SELECT "p"."profit"
              FROM "position_report" AS "p"
              WHERE 
                "p"."user_id" = "Users"."id"
                AND "p"."createdAt" BETWEEN '${startOfDay}' AND '${endOfDay}'
            ), 0)
          `),
          'profit_loss'
        ]],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      const result = margins.rows.map(user => {
        const userData = user.toJSON();

        userData.margin_limits_details = userData.margin_limits_details.map((detail: any) => {
          let use_margin_value = 0;
          let mtm = 0;
          let profit = 0;
          let loss = 0;

          if (detail.position && detail.position.length > 0) {

            detail.position.forEach((pos: any) => {
              // Convert total_quantity to lots if margin_type is 'LOT'
              let quantity = pos.total_quantity;
              if (detail.margin_type === 'LOT' && pos.lot_size) {
                quantity = quantity / pos.lot_size; // number of lots
                use_margin_value += parseFloat(quantity);
              } else {
                use_margin_value = detail.position?.reduce((sum: any, pos: any) => {
                  return sum + (pos.order_type === 'BUY' ? Number(pos.buy_amount || 0) : Number(pos.sell_amount || 0));
                }, 0) || 0;
              }
              mtm += pos.mtm
              profit += pos.profit
              loss += pos.loss
              // Calculate value based on order_type
            });

            detail.orders.forEach((or: any) => {
              // Convert total_quantity to lots if margin_type is 'LOT'
              let quantity = or.quantity;
              if (detail.margin_type === 'LOT' && or.lot_size) {
                quantity = quantity / or.lot_size; // number of lots
                use_margin_value += parseFloat(quantity);
              } else {
                use_margin_value += or.quantity * or.limit_price
              }

              // Calculate value based on order_type
            });
            
          }

          const remain_margin_value = Number(detail.margin_value || 0) - use_margin_value;

          delete detail?.position
          delete detail?.orders
          return { ...detail, mtm, use_margin_value: use_margin_value?.toFixed(2), remain_margin_value: remain_margin_value?.toFixed(2) };
        });

        return { ...userData };
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", { count: margins.count, rows: result });

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getMarginManagmentByIdService(req: any) {
    try {

      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const find_client = await Users.findAll({ attributes: ['id'], where: { id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not found!")
      }

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const startOfDay = moment().startOf('day').utcOffset(330).format('YYYY-MM-DD HH:mm:ssZ');
      const endOfDay = moment().endOf('day').utcOffset(330).format('YYYY-MM-DD HH:mm:ssZ');

      // const user: any = await Users.findOne({
      //   where: { id, account_type_id: db_config.ROLE.CLIENT },
      //   include: [
      //     {
      //       model: MarginDetails,
      //       as: 'margin_limits_details',
      //       required: true,
      //       attributes: ['id', 'margin_type', 'margin_value'],
      //       include: [
      //         {
      //           model: MarketAccess,
      //           as: 'market',
      //           attributes: ['id', 'name']
      //         },
      //         {
      //           model: PositionReport,
      //           as: 'position',
      //           attributes: ['id', 'mtm', 'lot_size', 'total_quantity', 'sell_quantity', 'buy_quantity', 'buy_amount', 'sell_amount', [literal(`CASE WHEN "margin_limits_details->position"."buy_quantity" > "margin_limits_details->position"."sell_quantity" THEN 'BUY' ELSE 'SELL' END`), 'order_type']],
      //           where: { createdAt: { [Op.between]: [startOfToday, endOfToday] }, market_id: { [Op.eq]: col("margin_limits_details.market.id") } },
      //           required: false
      //         },
      //         {
      //           model: Order,
      //           as: 'orders',
      //           attributes: ['id', 'limit_price', 'lot_size', 'quantity'],
      //           where: { status: 'PENDING', createdAt: { [Op.between]: [startOfToday, endOfToday] }, market_id: { [Op.eq]: col("margin_limits_details.market.id") } },
      //           required: false
      //         }
      //       ]
      //     },
      //     {
      //       model: UserWallet,
      //       as: 'user_wallet',
      //       attributes: ['id', 'balance']
      //     }
      //   ],
      //   attributes: ['id', 'username', 'accountcode', [
      //     literal(`
      //       COALESCE((
      //         SELECT 
      //           SUM("p"."profit") - SUM("p"."loss")
      //         FROM "position_report" AS "p"
      //         WHERE 
      //           "p"."user_id" = "Users"."id"
      //           AND "p"."createdAt" BETWEEN '${startOfDay}' AND '${endOfDay}'
      //       ), 0)
      //     `),
      //     'profit_loss'
      //   ]]
      // })


      // user.margin_limits_details = user.margin_limits_details.map((detail: any) => {
      //   let use_margin_value = 0;
      //   let mtm = 0;
      //   let profit = 0;
      //   let loss = 0;

      //   if (detail.position && detail.position.length > 0) {

      //     detail.position.forEach((pos: any) => {
      //       // Convert total_quantity to lots if margin_type is 'LOT'
      //       let quantity = pos.total_quantity;
      //       if (detail.margin_type === 'LOT' && pos.lot_size) {
      //         quantity = quantity / pos.lot_size; // number of lots
      //         use_margin_value += parseFloat(quantity);
      //       } else {
      //         use_margin_value = detail.position?.reduce((sum: any, pos: any) => {
      //           return sum + (pos.order_type === 'BUY' ? Number(pos.buy_amount || 0) : Number(pos.sell_amount || 0));
      //         }, 0) || 0;
      //       }
      //       mtm += pos.mtm
      //       profit += pos.profit
      //       loss += pos.loss
      //       // Calculate value based on order_type
      //     });

      //     detail.orders.forEach((or: any) => {
      //       // Convert total_quantity to lots if margin_type is 'LOT'
      //       let quantity = or.quantity;
      //       if (detail.margin_type === 'LOT' && or.lot_size) {
      //         quantity = quantity / or.lot_size; // number of lots
      //         use_margin_value += parseFloat(quantity);
      //       } else {
      //         use_margin_value += or.quantity * or.limit_price
      //       }

      //       // Calculate value based on order_type
      //     });
      //   }

      //   const remain_margin_value = Number(detail.margin_value || 0) - use_margin_value;

      //   delete detail?.position
      //   delete detail?.orders
      //   return { ...detail, mtm, use_margin_value, remain_margin_value };
      // });

      const margins = await Users.findAndCountAll({
        where: { id, account_type_id: db_config.ROLE.CLIENT },
        include: [
          {
            model: MarginDetails,
            as: 'margin_limits_details',
            required: true,
            attributes: ['id', 'margin_type', 'margin_value'],
            include: [
              {
                model: MarketAccess,
                as: 'market',
                attributes: ['id', 'name']
              },
              {
                model: PositionReport,
                as: 'position',
                attributes: ['id', 'mtm', 'lot_size', 'total_quantity', 'sell_quantity', 'buy_quantity', 'buy_amount', 'sell_amount', [literal(`CASE WHEN "margin_limits_details->position"."buy_quantity" > "margin_limits_details->position"."sell_quantity" THEN 'BUY' ELSE 'SELL' END`), 'order_type']],
                where: { createdAt: { [Op.between]: [startOfToday, endOfToday] }, market_id: { [Op.eq]: col("margin_limits_details.market.id") } },
                required: false
              },
              {
                model: Order,
                as: 'orders',
                attributes: ['id', 'limit_price', 'lot_size', 'quantity'],
                where: { status: 'PENDING', createdAt: { [Op.between]: [startOfToday, endOfToday] }, market_id: { [Op.eq]: col("margin_limits_details.market.id") } },
                required: false
              }
            ]
          },
          {
            model: UserWallet,
            as: 'user_wallet',
            attributes: ['id', 'balance']
          }
        ],
        distinct: true,
        attributes: ['id', 'username', 'accountcode', [
          literal(`
            COALESCE((
              SELECT 
                SUM("p"."profit") - SUM("p"."loss")
              FROM "position_report" AS "p"
              WHERE 
                "p"."user_id" = "Users"."id"
                AND "p"."createdAt" BETWEEN '${startOfDay}' AND '${endOfDay}'
            ), 0)
          `),
          'profit_loss'
        ]]
      })

      const result = margins.rows.map(user => {
        const userData = user.toJSON();

        userData.margin_limits_details = userData.margin_limits_details.map((detail: any) => {
          let use_margin_value = 0;
          let mtm = 0;
          let profit = 0;
          let loss = 0;

          if (detail.position && detail.position.length > 0) {

            detail.position.forEach((pos: any) => {
              // Convert total_quantity to lots if margin_type is 'LOT'
              let quantity = pos.total_quantity;
              if (detail.margin_type === 'LOT' && pos.lot_size) {
                quantity = quantity / pos.lot_size; // number of lots
                use_margin_value += parseFloat(quantity);
              } else {
                use_margin_value = detail.position?.reduce((sum: any, pos: any) => {
                  return sum + (pos.order_type === 'BUY' ? Number(pos.buy_amount || 0) : Number(pos.sell_amount || 0));
                }, 0) || 0;
              }
              mtm += pos.mtm
              profit += pos.profit
              loss += pos.loss
              // Calculate value based on order_type
            });

            detail.orders.forEach((or: any) => {
              // Convert total_quantity to lots if margin_type is 'LOT'
              let quantity = or.quantity;
              if (detail.margin_type === 'LOT' && or.lot_size) {
                quantity = quantity / or.lot_size; // number of lots
                use_margin_value += parseFloat(quantity);
              } else {
                use_margin_value += or.quantity * or.limit_price
              }

              // Calculate value based on order_type
            });
          }

          const remain_margin_value = Number(detail.margin_value || 0) - use_margin_value;

          delete detail?.position
          delete detail?.orders
          return { ...detail, mtm, use_margin_value: use_margin_value?.toFixed(2), remain_margin_value: remain_margin_value?.toFixed(2) };
        });

        return { ...userData };
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", result[0]);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getLimitTradesByClientsService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const find_client = await Users.findOne({ where: { id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not found!")
      }

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { user_id: id, status: 'PENDING', createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        attributes: ['id', 'user_id', 'lot_size', 'limit_price', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          }
        ],
        distinct: true,
        col: 'id',
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getExecutedTradesByClientsService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const find_client = await Users.findOne({ where: { id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not found!")
      }

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { user_id: id, status: 'EXECUTED', createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        attributes: ['id', 'user_id', 'lot_size', 'limit_price', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          }
        ],
        distinct: true,
        col: 'id',
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getCloseTradesByClientsService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const find_client = await Users.findOne({ where: { id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not found!")
      }

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { user_id: id, status: { [Op.notIn]: ['PENDING', 'EXECUTED'] }, createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        attributes: ['id', 'user_id', 'lot_size', 'limit_price', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          }
        ],
        distinct: true,
        col: 'id',
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getExecutePositionByClientService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const find_client = await Users.findOne({ where: { id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not found!")
      }

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const orders = await PositionReport.findAndCountAll({
        where: { user_id: find_client?.id, createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          }
        ],
        distinct: true,
        col: 'id',
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getBulkTradingService(req: any) {
    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, no_of_trades = null } = req.query

      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      let response_start_date = start_date ? start_date : moment().format('YYYY-MM-DD')
      let response_end_date = end_date ? end_date : moment().format('YYYY-MM-DD')

      let where: any = { createdAt: { [Op.between]: [startOfToday, endOfToday] } }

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

      const trades: any = await Order.findAndCountAll({
        attributes: ['script_name', [Sequelize.fn('COUNT', Sequelize.col('script_name')), 'no_of_trades'], [Sequelize.literal(`'${response_start_date}'`), 'start_date'], [Sequelize.literal(`'${response_end_date}'`), 'end_date']],
        where: { ...where },
        ...(no_of_trades && { having: Sequelize.literal(`COUNT(script_name) >= ${no_of_trades}`) }),
        distinct: true,
        group: ['script_name'],
        raw: true,
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", { count: trades.count.length, rows: trades.rows });

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async manualTradingService(req: any) {
    try {

      const { trade_type, mode, market_id, trading_symbol, lot_size, price, client_id, start_date, trade_time, brokerage, price_between_high_low } = req.body

      const find_market = await MarketAccess.findOne({ attributes: ['id'], where: { id: market_id }, raw: true })

      if (!find_market) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "invalid market id!");
      }

      const script:any = await TokenToUse.findOne({ where: { market_access_id: market_id, tradingsymbol: trading_symbol }, raw: true })

      if (!script) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "trading symbol not exists!");
      }

      if (db_config.NOT_TADABLE_SCRIPT_TOKEN.includes(parseInt(script?.instrument_token))) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Trading in this script is not allowed!")
      }

      const redisKey = `stock:${script.instrument_token}`;
      const redisData = await redis.get(redisKey);

      if (!redisData) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
      }

      const liveData = JSON.parse(redisData);

      const high_price = liveData.ohlc.high;
      const low_price = liveData.ohlc.low;

      if (price_between_high_low) {
        if (!(price >= low_price && price <= high_price)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'price must be between market low price and high price!');
        }
      }

      const client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

      if (!client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "client not exists!");
      }

      if (client.mode !== mode) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Please first ask ${client?.username} to switch to ${mode} mode!`)
      }

      const scheduleDate = start_date;
      const scheduleTime = trade_time;

      const runAt = moment(`${scheduleDate} ${scheduleTime}`, "YYYY-MM-DD HH:mm");
      const delay = runAt.diff(moment());

      let obj: any = { created_by: req.user.id, trade_type, mode, market_id, trading_symbol, script_name: script.name, lot_size: script.lot_size, quantity: lot_size * script.lot_size, price, client_id, brokerage, start_date, trade_time, ip_address: req.ip_address }
      let body = { mode, brokerage, instrument_token: script.instrument_token, lot: lot_size, quantity: lot_size * script.lot_size, order_type: trade_type, order_mode: 'LIMIT', limit_price: price, client_id, is_manualy: true }

      let request = { user: req.user, ip_address: req.ip_address, info: req.info, body: { ...body, manual_obj: obj, delay } }
      console.log('body manualtreding--------->', request?.body)
      let pending_order = await OrderService.addOrder(request)

      return pending_order

      // let pending_order = Handler.Error(RES_STATUS.E2, STATUS_CODE.EC200, 'Invalid mode validation!')

      // if(mode === 'PRO'){
      //   pending_order = await OrderService.addOrder(request)
      // }else{
      //   pending_order = await OrderService.addOrder(request)
      // }


    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getManualTradingService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query

      const trades = await ManualTrading.findAndCountAll({
        include: [
          {
            model: Users,
            as: 'client',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'creator',
            attributes: ['id', 'username', 'accountcode']
          },
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', trades)

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async cancelManualTradingService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "id required!")
      }

      const find_trade = await ManualTrading.findOne({ where: { id }, raw: true })

      if (!find_trade) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "trade not found!")
      }

      const order = await Order.findOne({ where: { id: find_trade.order_id } });

      if (!order) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "order not found!")
      }

      let find_job = await ManualTradeJobHistory.findOne({ where: { manual_trade_id: find_trade.id, generated_order_id: order.order_id }, raw: true })

      if (!find_job) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "no active job not found!")
      }

      const job = await checkPendingOrder.getJob(find_job.job_id);

      if (!job) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Job not found or already completed!")
      }

      const state = await job.getState();
      console.log(`Job ${job.id} current state: ${state}`);

      await redis.set(`force_complete_pending_order:${job.id}`, "1");
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `Job for order_id ${order.order_id} cancelled!`, null);

    } catch (error: any) {
      console.error('Error :', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

}

export default new TradesService();