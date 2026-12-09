import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import { parse } from 'csv-parse/sync';
import Handler from "../../common/handler";
import moment from "moment";
import axios from "axios";
import { col, fn, Op, where } from 'sequelize';
import { AddedScript } from "../../models/AddedScript";
import { TokenToUse } from "../../models/TokenToUse";
import { Order } from "../../models/order";
import redis from '../../config/redis';
import { Users } from "../../models/users";
import { orderQueue } from "../../queue/orderQueue";
import { UserWallet } from "../../models/user_wallet";
import { MarketAccess } from "../../models/marketaccess";
import { IndexScript } from "../../models/Indexscript";
import { UserSetting } from "../../models/usersetting";
import { AllToken } from "../../models/AllToken";
import { UserMarketAccess } from "../../models/usermarketaccess";
// import { isMarketOpen } from "../../utils/marketHours";

export type OrderType = {
  id: number;
  user_id: number;
  price: number;
  order_type: 'BUY' | 'SELL';
};

export const pendingOrdersMap: Map<number, Set<OrderType>> = new Map();
let soultRoute: number = 10

const formatMonthlyExpiry = (dateStr: any) => {
  const date = new Date(dateStr);
  const year = date.getFullYear().toString().slice(-2);
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  return `${year}${month}`;
}

const formatWeeklyExpiry = (dateStr: string): string => {
  const date = moment(dateStr, 'YYYY-MM-DD');
  if (!date.isValid()) return "";

  const day = date.format('DD');
  const month = date.format('M');
  const year = date.format('YY');

  return `${year}${month}${day}`;
};

export async function getUserHoldings(user_id: number, instrument_token: string): Promise<number> {
  const buyResult = await Order.sum('quantity', {
    where: {
      user_id,
      instrument_token,
      order_type: 'BUY',
      status: 'EXECUTED',
    },
  });

  const sellResult = await Order.sum('quantity', {
    where: {
      user_id,
      instrument_token,
      order_type: 'SELL',
      status: 'EXECUTED',
    },
  });

  const totalHoldings = (buyResult || 0) - (sellResult || 0);
  return totalHoldings;
}

class WatchListService {

  async getStockListService(req: any) {
    try {
      const { market_access } = req.query;
      const userId = req.user.id;
      let userMarketAccess;
      if (market_access) {
        userMarketAccess = await UserMarketAccess.findAll({
          where: { user_id: userId },
          include: [
            {
              model: MarketAccess,
              as: "marketAccess",
              where: { name: market_access, is_block: false, is_open_for_watchlist: true },
              required: true
            },
          ],
        });
      } else {
        userMarketAccess = await UserMarketAccess.findAll({
          where: { user_id: userId },
          include: [
            {
              model: MarketAccess,
              where: { is_block: false, is_open_for_watchlist: true },
              as: "marketAccess", // must match @BelongsTo property
              required: true,
            },
          ],
        });
      }

      if (!userMarketAccess.length) {
        return Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC404,
          "No valid market access found for the user."
        );
      }
      const market_access_ids = userMarketAccess.map((u) => u.market_access_id);
      const filteredTokens = await TokenToUse.findAll({
        where: {
          market_access_id: { [Op.in]: market_access_ids },
        },
        // limit: 200,
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, filteredTokens);
    } catch (error: any) {
      console.log('Error From getStockListService:', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async addScript(req: any) {
    try {
      const { instrument_tokens, market_access } = req.body;
      const userId = req.user.id;
      if (!Array.isArray(instrument_tokens) || !market_access) {
        return Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC400,
          "instrument_tokens must be an array and market_access is required"
        )
      }
      const userMarketAccess = await UserMarketAccess.findOne({
        where: { user_id: userId },
        include: [
          {
            model: MarketAccess,
            as: "marketAccess", // must match @BelongsTo property
            required: true,
            where: { name: market_access }
          },
        ],
      });
      console.log("🚀 ~ WatchListService ~ addScript ~ userMarketAccess:", userMarketAccess)

      if (!userMarketAccess) {
        return Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC404,
          "No valid market access found for the user."
        );
      }

      const tokens = instrument_tokens.map(Number);

      const existingEntry = await AddedScript.findOne({
        where: { user_id: userId, market_access_id: userMarketAccess.market_access_id },
      });

      let savedData;

      if (existingEntry) {
        existingEntry.instrument_tokens = tokens;
        await existingEntry.save();
        savedData = existingEntry;
      } else {
        let obj: any = { instrument_tokens: tokens, market_access, market_access_id: userMarketAccess.market_access_id, user_id: userId };
        savedData = await AddedScript.create(obj);
      }
      const allScripts = await AddedScript.findAll({
        where: { user_id: userId },
        order: [['createdAt', 'ASC']],
      });

      const formattedScripts = allScripts?.map((entry: any) => {
        return ({
          id: entry.id,
          instrument_tokens: entry.instrument_tokens?.map((token: string) => Number(token)),
          market_access: entry.market_access,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
        });
      });

      // return reply.status(200).send({
      //   success: {
      //     status: true,
      //     statusCode: 200,
      //     message: "Fetched all scripts"
      //   },
      //   data: formattedScripts,
      //   error: null
      // });
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, formattedScripts);


    } catch (error) {
      console.error("Add Script Error:", error);
      return Handler.Error(
        RES_STATUS.E2,
        STATUS_CODE.EC500,
        "Internal Server Error"
      )
    }
  }

  // async getAddedScripts(req: any, reply: any) {
  //   try {
  //     const { market_access } = req.query;
  //     console.log(market_access,'=0=0=market_access')
  //     const userId = req.user?.id;

  //     const find_scripts = await AddedScript.findAll({
  //       where : {user_id : userId}
  //     })

  //     return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, find_scripts)
  //     console.log(userId,'=0=userId')
  //     if (!userId) {
  //       return reply.status(400).send(
  //         Handler.Error(
  //           RES_STATUS.E1,
  //           STATUS_CODE.EC400,
  //           RES_MESSAGE.EM404
  //         )
  //       );
  //     }

  //     const whereClause: any = { user_id: userId };
  //     console.log(whereClause,'whereClause=0=0==00=')
  //     console.log(market_access,'=0==0market_access')
  //     if (market_access) {
  //       whereClause.market_access = market_access;
  //     }

  //     const data = await AddedScript.findAll({ where: whereClause });
  //     console.log(data,'=0==data')
  //     const today = moment();
  //     const filteredData = [];

  //     for (const entry of data) {
  //       let tokens: number[] = [];

  //       const rawTokens = entry.instrument_tokens;
  //       console.log(rawTokens,'rawTokens=0=0=0')

  //       if (Array.isArray(rawTokens)) {
  //         tokens = rawTokens.map(Number).filter(n => !isNaN(n));
  //         console.log(tokens,'=0=0=0tokens')
  //       } else {
  //         try {
  //           const parsed = JSON.parse(rawTokens);
  //           if (Array.isArray(parsed)) {
  //             tokens = parsed.map(Number).filter(n => !isNaN(n));
  //           }
  //         } catch (err) {
  //           console.warn("Unable to parse instrument_tokens for entry id", entry.id);
  //           tokens = [];
  //         }
  //       }

  //       let validTokens: number[] = [];

  //       if (tokens.length > 0) {
  //         const tokenData = await TokenToUse.findAll({
  //           where: { instrument_token: tokens },
  //           attributes: ['instrument_token', 'expiry'],
  //         });

  //         validTokens = tokenData
  //           .filter(t => !t.expiry || moment(t.expiry).isSameOrAfter(today, 'day'))
  //           .map(t => Number(t.instrument_token));
  //       }

  //       // Always include record, even if validTokens is empty
  //       filteredData.push({
  //         id: entry.id,
  //         instrument_tokens: validTokens, // can be []
  //         market_access: entry.market_access,
  //         createdAt: entry.createdAt,
  //         updatedAt: entry.updatedAt,
  //       });
  //       console.log(filteredData,'=0=0=0=filteredData')
  //     }

  //     return reply.status(200).send({
  //       success: {
  //         status: true,
  //         statusCode: 200,
  //         message: "Fetched user's non-expired scripts",
  //       },
  //       data: filteredData,
  //       error: null,
  //     });

  //   } catch (error) {
  //     console.error("Fetch Added Scripts Error:", error);
  //     return reply.status(500).send(
  //       Handler.Error(
  //         RES_STATUS.E2,
  //         STATUS_CODE.EC500,
  //         "Internal Server Error"
  //       )
  //     );
  //   }
  // }

  // async getAddedScripts(req: any, reply: any) {
  //   try {
  //     const userId = req.user?.id;

  //     if (!userId) {
  //       return reply.status(400).send(
  //         Handler.Error(RES_STATUS.E1, STATUS_CODE.EC400, RES_MESSAGE.EM404)
  //       );
  //     }

  //     const userSetting = await UserSetting.findOne({
  //       where: { user_id: userId },
  //       attributes: ['market_access'],
  //     });

  //     const userMarketAccess: string[] = userSetting?.market_access || [];
  //     console.log(userSetting, '=0=0=0=userSetting');

  //     const addedScripts = await AddedScript.findAll({
  //       where: { user_id: userId },
  //       order: [['createdAt', 'ASC']],
  //     });
  //     console.log(addedScripts,"+)+0=0=0=0=addedScripts")

  //     const filteredData = addedScripts
  //       .filter(entry => userMarketAccess.includes(entry.market_access))
  //       .map(entry => ({
  //         id: entry.id,
  //         instrument_tokens: Array.isArray(entry.instrument_tokens)
  //           ? entry.instrument_tokens.map(Number)
  //           : [],
  //         market_access: entry.market_access,
  //         createdAt: entry.createdAt,
  //         updatedAt: entry.updatedAt,
  //       }));

  //     return reply.status(200).send({
  //       success: {
  //         status: true,
  //         statusCode: 200,
  //         message: "Fetched all scripts"
  //       },
  //       data: filteredData,
  //       error: null
  //     });

  //   } catch (error) {
  //     console.error("Fetch User Scripts Error:", error);
  //     return reply.status(500).send(
  //       Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error")
  //     );
  //   }
  // }

  async getAddedScripts(req: any) {
    try {
      const userId = req.user?.id;
      console.log("🚀 ~ WatchListService ~ getAddedScripts ~ userId:", userId)
      const userMarketAccess = await UserMarketAccess.findAll({
        where: { user_id: userId },
        include: [
          {
            model: MarketAccess,
            where: { is_block: false },
            as: "marketAccess", // must match @BelongsTo property
            required: true,
          },
        ],
      });

      if (!userMarketAccess) {
        return Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC404,
          "No valid market access found for the user."
        );
      }
      const market_access_ids = userMarketAccess.map((u) => u.market_access_id);
      const market_access_data = userMarketAccess.map((u) => { return ({ id: u.market_access_id, name: u.marketAccess.name }) });
      const find_scripts = await AddedScript.findAll({
        //@ts-ignore
        where: {
          user_id: userId, market_access_id: { [Op.in]: market_access_ids },
          instrument_tokens: {
            [Op.and]: [
              { [Op.not]: null }, // not null
              where(fn("cardinality", col("instrument_tokens")), { [Op.gt]: 0 }) // not empty
            ]
          }
        },
        raw: true
      });

      const updated_scripts = find_scripts.map(script => ({
        ...script,
        instrument_tokens: Array.isArray(script.instrument_tokens)
          ? script.instrument_tokens.map(token => Number(token))
          : []
      }));



      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, { scripts: updated_scripts, market_access_data });


    } catch (error) {
      console.error("Fetch User Scripts Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error");

    }
  }


  async removeAllScripts(req: any, res: any) {
    try {
      const market_access = req.query.market_access as string | undefined;
      const user_id = req.user?.id;

      if (!market_access || typeof market_access !== 'string' || !market_access.trim()) {
        return res.status(400).send(
          Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "market_access is required and must be a valid string")
        );
      }

      if (!user_id) {
        return res.status(400).send(
          Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Unauthorized: user_id is missing")
        );
      }

      const [updatedCount] = await AddedScript.update(
        { instrument_tokens: [] },
        { where: { market_access, user_id } }
      );

      if (updatedCount === 0) {
        return res.status(404).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, `No scripts found for user_id ${user_id} with market_access: ${market_access}`));
      }

      return res.status(200).send(Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `All instrument_tokens removed for user_id ${user_id} and market_access: ${market_access}`, {}));
    } catch (error) {
      console.error("Remove All Scripts Error:", error);
      return res.status(500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error"));
    }
  }

  async getUserHoldings(user_id: number, symbol: string): Promise<number> {
    const buyResult = await Order.sum('quantity', {
      where: {
        user_id,
        symbol,
        order_type: 'BUY',
        status: 'EXECUTED'
      }
    });

    const sellResult = await Order.sum('quantity', {
      where: {
        user_id,
        symbol,
        order_type: 'SELL',
        status: 'EXECUTED'
      }
    });

    return (buyResult || 0) - (sellResult || 0);
  };

  //latest add order
  // async addOrder(req: any, reply: any) {
  //   try {
  //     const { user_id, symbol, quantity, order_type, order_mode, limit_price } = req.body;

  //     if (!user_id || !symbol || !quantity || !order_type || !order_mode) {
  //       return reply.status(400).send({
  //         success: false,
  //         message: 'Missing required fields',
  //       });
  //     }

  //     const userExists = await Users.findByPk(user_id);
  //     if (!userExists) {
  //       return reply.status(400).send({ success: false, message: `User with id ${user_id} does not exist.` });
  //     }

  //     if (order_type.toUpperCase() === 'BUY') {
  //       const wallet = await UserWallet.findOne({ where: { userId: user_id } });

  //       if (!wallet) {
  //         return reply.status(404).send({ success: false, message: 'Wallet not found for the user' });
  //       }

  //       // Get price: from Redis (for MARKET), or use limit_price
  //       let price: number;

  //       if (order_mode.toUpperCase() === 'MARKET') {
  //         const redisKey = `stock:${symbol}`;
  //         const redisData = await redis.get(redisKey);

  //         if (!redisData) {
  //           return reply.status(500).send({ success: false, message: 'Live price data not available for this symbol' });
  //         }

  //         const liveData = JSON.parse(redisData);
  //         price = Math.round(Number(liveData.last_price));

  //         if (!price || price <= 0) {
  //           return reply.status(500).send({ success: false, message: 'Invalid live price received for this symbol' });
  //         }
  //       } else {
  //         if (!limit_price) {
  //           return reply.status(400).send({ success: false, message: 'Limit price is required for LIMIT orders' });
  //         }

  //         price = Math.round(Number(limit_price));
  //       }

  //       // const totalRequired = price * quantity;

  //     }

  //     await orderQueue.add('default', {
  //       user_id,
  //       symbol,
  //       quantity,
  //       order_type,
  //       order_mode,
  //       limit_price,
  //       // exchange,
  //     });


  //     return reply.status(200).send({ success: true, message: 'Order received and queued for processing' });
  //   } catch (err: any) {
  //     console.error('AddOrder Error:', err);
  //     return reply.status(500).send({ success: false, message: 'Internal server error' });
  //   }
  // }

  // async getTodayExecutedOrder(req: any, reply: any): Promise<void> {
  //   try {
  //     // const token = req.headers.authorization;
  //     const user_id = req.user?.id;

  //     if (!user_id) {
  //       return reply.status(400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Unauthorized: user_id is missing"));
  //     }

  //     const user = await Users.findOne({
  //       where: { id: user_id },
  //       raw: true,
  //     });

  //     if (!user) {
  //       return reply.status(404).send({ success: false, message: `User with id ${user_id} not found.` });
  //     }

  //     const now = new Date();
  //     const todayStart = new Date(now.setHours(0, 0, 0, 0));
  //     const todayEnd = new Date(now.setHours(23, 59, 59, 999));

  //     const executedOrders = await Order.findAll({
  //       where: {
  //         user_id,
  //         status: 'EXECUTED',
  //         createdAt: {
  //           [Op.between]: [todayStart, todayEnd],
  //         },
  //       },
  //       order: [['createdAt', 'DESC']],
  //     });

  //     return reply.status(200).send({ success: true, username: user.username, data: executedOrders });
  //   } catch (error: any) {
  //     console.error('getTodayExecutedOrder error:', error);
  //     return reply.status(500).send({ success: false, message: "Failed to fetch today's executed orders" });
  //   }
  // }

  // public async getScriptsByExchangeType(req: any, res: any): Promise<void> {
  //   try {
  //     const { exchangeType } = req.params;

  //     const market = await MarketAccess.findOne({
  //       where: { name: exchangeType.toUpperCase() }
  //     });

  //     if (!market) {
  //       return res.status(404).send({
  //         success: false,
  //         message: `Exchange type '${exchangeType}' not found`
  //       });
  //     }

  //     const scripts = await IndexScript.findAll({
  //       where: { index_id: market.id },
  //       order: [['script_name', 'ASC']]
  //     });

  //     res.status(200).send({
  //       success: true,
  //       message: `Scripts for ${exchangeType} fetched successfully`,
  //       data: scripts
  //     });

  //   } catch (error) {
  //     console.error("Error in getScriptsByExchangeType:", error);
  //     res.status(500).send({
  //       success: false,
  //       message: "Server error"
  //     });
  //   }
  // }

  public async getScriptsByExchangeType(req: any, res: any): Promise<void> {
    try {
      const { exchangeType } = req.params;

      const market = await MarketAccess.findOne({
        where: { name: exchangeType.toUpperCase() }
      });

      if (!market) {
        return res.status(404).send({ success: false, message: `Exchange type '${exchangeType}' not found` });
      }

      const scripts = await TokenToUse.findAll({ where: { market_access_id: market.id }, attributes: [['name', 'script_name']], order: [['name', 'ASC']] });

      res.status(200).send({ success: true, message: `Scripts for ${exchangeType} fetched successfully`, data: scripts });

    } catch (error) {
      console.error("Error in getScriptsByExchangeType:", error);
      res.status(500).send({ success: false, message: RES_MESSAGE.EM500 });
    }
  }

  async generateOptionSymbols(instrument: any) {
    const { name, interval, curentprice } = instrument;

    const high = Math.ceil((curentprice * 1.05) / interval) * interval;
    const low = Math.floor((curentprice * 0.95) / interval) * interval;

    const strikes: any = [];
    for (let strike = high; strike >= low; strike -= interval) {
      strikes.push(strike);
    }

    const result: any = [];

    Object.keys(instrument).forEach(key => {
      if (key === "weeklyexp" && instrument[key]) {
        const expiry = formatWeeklyExpiry(instrument[key]);
        strikes.forEach((strike: any) => {
          result.push(`${name}${expiry}${strike}CE`);
          result.push(`${name}${expiry}${strike}PE`);
        });
      }
      if (key === "monthlyexp" && instrument[key]) {
        const expiry = formatMonthlyExpiry(instrument[key]);
        strikes.forEach((strike: any) => { result.push(`${name}${expiry}${strike}CE`, `${name}${expiry}${strike}PE`); });
      }
    });

    return result;
  }

  async fetchInstruments() {
    try {
      const response = await axios.get('https://api.kite.trade/instruments', {
        responseType: 'text'
      });

      const records: any = parse(response.data, {
        columns: true,
        skip_empty_lines: true,
      });

      return records;
    } catch (error) {
      console.error('Error fetching instruments:', error);
      return [];
    }
  }

  async updateMarketWatchlistStatusService(req: any) {

    try {

      const { market_ids = [] } = req.body
      const all_markets = await MarketAccess.findAll({ attributes: ['id', 'name', 'is_open_for_watchlist'], raw: true })
      const request_markets = await MarketAccess.findAll({ attributes: ['id', 'name', 'is_open_for_watchlist'], where: { id: { [Op.in]: market_ids } }, raw: true })

      const requestMarketIds = request_markets.map(market => market.id);
      const not_in_request_markets = all_markets.filter(market => !requestMarketIds.includes(market.id)).map(market => market.id);

      //@ts-ignore
      await MarketAccess.update({ is_open_for_watchlist: false }, { where: { id: { [Op.in]: not_in_request_markets } } })
      //@ts-ignore
      await MarketAccess.update({ is_open_for_watchlist: true }, { where: { id: { [Op.in]: requestMarketIds } } })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Market Status Update Successfully!", null)

    } catch (error: any) {
      console.log('Update Market Status Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }

  }

  async getAllMarketService(req: any) {

    try {

      const markets = await MarketAccess.findAll({ attributes: ['id', 'name', 'is_open_for_watchlist'], order: [['id', 'ASC']], raw: true })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Market Data Fetch Successfully!", markets)

    } catch (error: any) {
      console.log('Get Market Access Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }

  }

}

export default new WatchListService();