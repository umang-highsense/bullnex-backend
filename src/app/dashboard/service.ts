import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { UserWatchList } from "../../models/UserWatchList";
import { WatchlistStocks } from "../../models/WatchlistStocks";
import { TokenToUse } from "../../models/TokenToUse";
import { Op } from "sequelize";
import { Order } from "../../models/order";
import { MarketAccess } from "../../models/marketaccess";
import { Users } from "../../models/users";
import moment from 'moment'
import db_config from "../../config";
import { OrderRejectionLogs } from "../../models/order_rejection_logs";

class DashboardService {

  async createWatchlistService(req: any, reply: any) {
    try {

      let user_id = req?.user?.id
      const { data } = req?.body

      for (let index = 0; index < data.length; index++) {
        const element = data[index];
        const { id = null, instrument_token } = element;

        const find_instrument_token = await TokenToUse.findOne({ where: { instrument_token } })

        if (!find_instrument_token) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Instrument Token!")
        }

        if (id) {

          const find_token = await UserWatchList.findOne({ where: { instrument_token }, raw: true });
          const find = await UserWatchList.findOne({ where: { id }, raw: true });

          console.log(find, '=0=0000=find')
          if (!find) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Watchlist Not Found!")
          }

          if (find_token && find_token.user_id == user_id && (find_token.id !== id)) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Instrument Token Already Exists!`);
          }

          await UserWatchList.update({ instrument_token }, { where: { id } });

        } else {

          const find_token = await UserWatchList.findOne({ where: { instrument_token }, raw: true });

          if (find_token && find_token.user_id == user_id && (find_token.instrument_token == instrument_token)) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Instrument Token Already Exists!`);
          }

          const find_count = await UserWatchList.count({ where: { user_id } });

          if (find_count >= 3) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can Create Only 3 Watchlist!")
          }

          let obj: any = { user_id, instrument_token }
          await UserWatchList.create(obj)

        }

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Watchlist Update Successfully!", null)

    } catch (error) {
      console.error("Error in Watchlist Create:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getWatchlistService(req: any, reply: any) {
    try {
      const user_id = req?.user?.id;

      let watchlist = await UserWatchList.findAll({
        where: { user_id },
        attributes: ["id", "user_id", "instrument_token"],
        order: [["createdAt", "ASC"]],
        limit: 3,
      });

      if (watchlist.length <= 2) {
        // Find tokens by instrument_token, not tradingsymbol
        const tokens = await TokenToUse.findAll({
          attributes: ["instrument_token"],
          limit: 3
        });

        if (tokens.length > 0) {
          const newWatchlist: any = tokens.map(token => ({
            user_id,
            instrument_token: token.instrument_token,
          }));

          await UserWatchList.destroy({ where: { user_id } });
          await UserWatchList.bulkCreate(newWatchlist);

          watchlist = await UserWatchList.findAll({
            where: { user_id },
            attributes: ["id", "user_id", "instrument_token"],
            order: [["createdAt", "ASC"]],
            limit: 3,
          });
        }
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Watchlist Fetch Successfully!", watchlist);
    } catch (error) {
      console.error("Error in Fetch Watchlist:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async createStockService(req: any, reply: any) {

    try {

      const user_id = req.user.id;
      const { id = null, instrument_token } = req.body;

      const find_instrument_token = await TokenToUse.findOne({ where: { instrument_token } })

      if (!find_instrument_token) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Instrument Token!")
      }

      if (id) {

        const find = await WatchlistStocks.findOne({
          where: { user_id }
        });

        if (!find) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Stock Watchlist Not Found!")
        }

        await WatchlistStocks.update({ instrument_token }, { where: { user_id } });
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Stock Watchlist Update Successfully!", null);

      } else {

        const find = await WatchlistStocks.findOne({
          where: { user_id }
        });

        if (find) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can Create Only 1 Stock Watchlist!")
        }

        let obj: any = { user_id, instrument_token }
        await WatchlistStocks.create(obj)
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Stock Watchlist Create Successfully!", null);

    } catch (error) {
      console.error("Error in Create Stock Watchlist :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getStockWatchlistService(req: any, reply: any) {
    try {
      const user_id = req?.user?.id;

      let watchlist = await WatchlistStocks.findOne({
        where: { user_id },
        attributes: ['id', 'user_id', 'instrument_token'],
      });

      if (!watchlist) {

        const token: any = await TokenToUse.findOne({
          attributes: ["instrument_token"],
        });

        if (token) {
          await WatchlistStocks.create({
            user_id,
            instrument_token: token.instrument_token,
          } as any);

          watchlist = await WatchlistStocks.findOne({
            where: { user_id },
            attributes: ['id', 'user_id', 'instrument_token'],

          });
        }
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Stock Watchlist Fetch Successfully!", watchlist);

    } catch (error) {
      console.error("Error in Fetch Stock Watchlist:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getLatestTradesService(req: any) {
    try {
      const { page_no = 1, limit = 10 } = req.query
      const account_type_id = req.user.account_type_id

      const user_ids = await Handler.getUserWiseClients(req.user.id)
      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      if (account_type_id == db_config.ROLE.CLIENT) {
        user_ids.push(req.user.id)
      }

      const orders = await Order.findAndCountAll({
        where: { status: 'EXECUTED', ...(account_type_id != db_config.ROLE.ADMIN && { user_id: { [Op.in]: [...user_ids] } }), createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        attributes: ['id', 'market_id', 'user_id', 'description', 'status', 'symbol'],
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
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Trades Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error in Fetch Latest Trades:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getPendingTradesService(req: any) {
    try {
      const { page_no = 1, limit = 10 } = req.query
      const account_type_id = req.user.account_type_id

      const user_ids = await Handler.getUserWiseClients(req.user.id)
      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { status: 'PENDING', ...(account_type_id != db_config.ROLE.ADMIN && { user_id: { [Op.in]: [...user_ids, account_type_id == db_config.ROLE.CLIENT && req.user.id] } }), createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        attributes: ['id', 'device', 'market_id', 'user_id', 'description', 'status', 'order_mode', 'createdAt', 'symbol'],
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
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Pendin Trades Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error in Fetch Pending Trades:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getCloseTradesService(req: any) {
    try {
      const { page_no = 1, limit = 10 } = req.query
      const account_type_id = req.user.account_type_id

      const user_ids = await Handler.getUserWiseClients(req.user.id)
      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { status: 'CANCEL', ...(account_type_id != db_config.ROLE.ADMIN && { user_id: { [Op.in]: [...user_ids, account_type_id == db_config.ROLE.CLIENT && req.user.id] } }), createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        attributes: ['id', 'device', 'market_id', 'user_id', 'description', 'quantity', 'price', 'status', 'order_mode', 'script_name', 'createdAt', 'symbol'],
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
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Close Trades Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error in Fetch Close Trades:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getRejectionLogService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const account_type_id = req.user.account_type_id

      const user_ids = await Handler.getUserWiseClients(req.user.id)
      const startOfToday = moment().startOf("day").toDate();
      const endOfToday = moment().endOf("day").toDate();

      const data = await OrderRejectionLogs.findAndCountAll({
        where: { ...(account_type_id != db_config.ROLE.ADMIN && { client_id: { [Op.in]: [...user_ids, account_type_id == db_config.ROLE.CLIENT && req.user.id] } }), createdAt: { [Op.between]: [startOfToday, endOfToday] } },
        include: [
          {
            model: Users,
            as: 'client',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: Users,
            as: 'creator',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          }
        ],
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", data);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new DashboardService();