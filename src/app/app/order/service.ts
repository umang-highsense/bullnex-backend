import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Op } from 'sequelize';
import { Order } from "../../../models/order";
import redis from '../../../config/redis';
import { Users } from "../../../models/users";
import { checkPendingOrder, orderQueue, orderQueueEvents, orderQueueEventsReady } from "../../../queue/orderQueue";
import { UserWallet } from "../../../models/user_wallet";
import { QueueEvents } from "bullmq";
import { PositionReport } from "../../../models/PositionReport";
import { TokenToUse } from "../../../models/TokenToUse";
import { MarketAccess } from "../../../models/marketaccess";
import db_config from "../../../config";
import { JobHistory } from "../../../models/job_history";
import { ClientBrokerDetails } from "../../../models/client_broker_details";
import { BrokerDetails } from "../../../models/brokerdetails";
import { BannedAndBlockedScript } from "../../../models/BannedAndBlockedScript";
import { BlockScriptUserWise } from "../../../models/block_script_user_wise";
import { ManualTrading } from "../../../models/manual_trading";
import { OtherDetailsScripts } from "../../../models/other_details_scripts";
import { OtherDetails } from "../../../models/otherdetails";
import { ProOtherDetailsScripts } from "../../../models/pro_other_details_scripts";
import { ProOtherDetails } from "../../../models/pro_other_details";
import { ProUsers } from "../../../models/pro_users";
import { BrokerageDetails } from "../../../models/brokeragedetails";
import { ProBrokerageDetails } from "../../../models/pro_brokerage_details";
import { QuantitySetting } from "../../../models/quantity_setting";
import moment from 'moment'
import { ProBrokerDetails } from "../../../models/pro_broker_details";
import { EditDeleteLogs } from "../../../models/order_edit_delete_logs";
import { UserSetting } from "../../../models/usersetting";
import { MarginDetails } from "../../../models/margindetails";
import { ProUserSetting } from "../../../models/pro_user_setting";
import { ProMarginDetails } from "../../../models/pro_margin_details";

export type OrderType = {
  id: number;
  user_id: number;
  price: number;
  order_type: 'BUY' | 'SELL';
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

class OrderService {

  async createNormalOrder(req: any) {
    try {

      let role_id = req?.user?.role_id;
      let { instrument_token, edit_delete_log_id = null, lot = null, quantity, order_type, brokerage = true, order_mode, limit_price = null, client_id = null, is_manualy = false, manual_obj = {}, delay = null } = req.body;
      console.log(quantity, lot, 'hello---->lot-quantity----------->')
      let mode = 'NORMAL'
      if (client_id) {
        const find_client = await Users.findOne({ where: { id: client_id }, raw: true })

        if (!find_client) {
          await Handler.createOrderRejectionLog(client_id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, 'invalid client.', req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Client Not Exists!")
        }

        if (!is_manualy) {
          if (find_client.created_by != req.user.id) {
            await Handler.createOrderRejectionLog(client_id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `create an order for another master's client.`, req?.ip_address, req?.info?.device, mode)
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't create an order for another master's client!")
          }
        }

        req.user.id = client_id
        role_id = find_client.account_type_id;
        req.user.account_type_id = find_client.account_type_id;
        req.user.role_id = find_client.account_type_id;
      }

      const find_user = await Users.findOne({ where: { id: req.user.id }, raw: true })

      if (!find_user) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, 'User not found.', req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'user not found!')
      }

      if (find_user?.account_type_id != db_config.ROLE.CLIENT) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `Order creation attempted by a user who is not a client.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Only Client Can Create Order!")
      }


      const find_market_access: any = await TokenToUse.findOne({ where: { instrument_token }, raw: true })

      if (!find_market_access) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `invalid token.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid token!")
      }

      const find_short_selling = await OtherDetails.findOne({ where: { user_id: req?.user?.id, market_access_id: find_market_access?.market_access_id }, raw: true })

      console.log(find_short_selling, find_market_access?.id, 'find_short_selling---------->')

      if (!find_short_selling) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client not have permission to short selling orders.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have permission to short selling orders!')
      }
      let short_selling = find_short_selling?.short_sell_allowed
      let allowed_quantity_trading = find_short_selling?.allowed_quantity_trading

      console.log(allowed_quantity_trading, 'allowed_quantity_trading--------->')

      if (allowed_quantity_trading) {
        let calculate: any = parseInt(quantity) / find_market_access.lot_size;
        lot = calculate?.toFixed(2)
      } else {
        if (lot) {
          let calculate: any = lot * find_market_access.lot_size;
          quantity = parseInt(calculate)
        }
      }

      const find_position: any = await PositionReport.findOne({ where: { user_id: req?.user?.id, instrument_token }, raw: true })

      if (find_position) {

        let buy_quantity = order_type == 'BUY' ? find_position.buy_quantity + quantity : find_position.buy_quantity
        let sell_quantity = order_type == 'SELL' ? find_position.sell_quantity + quantity : find_position.sell_quantity

        if (buy_quantity < sell_quantity) {

          if (order_type == 'SELL') {
            if (!short_selling) {
              await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client not have permission to short selling orders.`, req?.ip_address, req?.info?.device, mode)
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have access to short selling orders!')
            }
          }

        }

      } else {

        if (order_type == 'SELL') {
          if (!short_selling) {
            await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client not have permission to short selling orders.`, req?.ip_address, req?.info?.device, mode)
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have access to short selling orders!')
          }
        }

      }

      let find_quantity_setting = await QuantitySetting.findOne({ where: { market_id: find_market_access?.market_access_id, script_name: find_market_access?.name }, raw: true })

      if (find_quantity_setting) {
        if (!(quantity >= find_quantity_setting.min_quantity)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can ${order_type} a minimum of ${find_quantity_setting.min_quantity} quantity!`);
        }

        if (!(quantity <= find_quantity_setting.max_quantity)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can ${order_type} a maximum of ${find_quantity_setting.max_quantity} quantity!`);
        }

        const find_all_current_quantity: any = await PositionReport.sum('available_quantity', {
          where: {
            user_id: req?.user?.id, market_id: find_market_access?.market_access_id, script_name: find_market_access?.name, [Op.or]: [
              { status: "OPEN" },
              {
                status: "CLOSED",
                close_date: moment().format('YYYY-MM-DD')
              }
            ]
          },
          raw: true
        })

        if (find_position.sell_quantity >= find_position.buy_quantity) {
          if (order_type == 'SELL') {
            if ((find_all_current_quantity + quantity) > find_quantity_setting.limit) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can not ${order_type} quantity, your limit is over!`);
            }
          }
        } else {
          if (order_type == 'BUY') {
            if ((find_all_current_quantity + quantity) > find_quantity_setting.limit) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can not ${order_type} quantity, your limit is over!`);
            }
          }
        }

      }

      const find_banned_script = await BannedAndBlockedScript.findOne({ where: { script_name: find_market_access?.tradingsymbol } })

      if (find_banned_script) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client can't place an order because this script is banned for this user.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this script is banned for orders!")
      }

      const find_block_script = await BlockScriptUserWise.findOne({ where: { market_id: find_market_access?.market_access_id, script_name: find_market_access?.name, client_id: req.user.id } })

      if (find_block_script) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client can't place an order because this script is block for this user.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this script is block for orders!")
      } else {
        //@ts-ignore
        const find_block_script_master = await BlockScriptUserWise.findAll({ attributes: ['master_id'], where: { market_id: find_market_access?.market_access_id, script_name: find_market_access?.name, client_id: null } })
        let master_ids = find_block_script_master?.map((el) => el.master_id) || [];
        let upline_user_id = await Handler.getAllUplineUsersIds(req.user.id) || [];

        // Check if any of the upline_user_id is in master_ids
        if (upline_user_id.some((id: number) => master_ids.includes(id))) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client can't place an order because this script is blocked for for your upline.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this script is blocked for your upline!")
        }
      }

      const find_client_other_script = await OtherDetailsScripts.findOne({ where: { user_id: req.user.id, market_access_id: find_market_access?.market_access_id }, raw: true })

      if (find_client_other_script?.type == 'ALLOW') {

        const find_client_allow_script = await OtherDetailsScripts.findOne({ where: { user_id: req.user.id, market_access_id: find_market_access?.market_access_id, script_name: find_market_access?.name }, raw: true })

        if (!find_client_allow_script) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `This script is block for this user!.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'This script is block for you!')
        }

        let upline_ids = await Handler.getAllUplineUsersIds(req.user.id)
        const find_upline_block_script = await OtherDetailsScripts.findOne({ where: { user_id: { [Op.in]: upline_ids }, market_access_id: find_market_access?.market_access_id, type: 'BLOCK', script_name: find_market_access?.name }, raw: true })

        if (find_upline_block_script) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `This script is block for this user!.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'This script is block for you!')
        }

      } else {
        const find_client_block_script = await OtherDetailsScripts.findOne({ where: { user_id: req.user.id, market_access_id: find_market_access?.market_access_id, script_name: find_market_access?.name }, raw: true })

        if (find_client_block_script) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `This script is block for this user!.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'This script is block for you!')
        }

      }

      let clientId = req.user.id
      const brokers = await BrokerDetails.findAll({ attributes: ['broker_id'], where: { user_id: clientId }, raw: true });
      let order_client_brokers: any = brokers.map((el) => { return { broker_id: el.broker_id, client_id: clientId } })
      // const order_client_brokers = await ClientBrokerDetails.findAll({ where: { client_id: clientId }, raw: true })

      const check_holiday = await Handler.isMarketOpen(find_market_access?.market_access_id)

      if (!check_holiday.status) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, check_holiday?.message, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_holiday.message)
      }

      const check_segment = await Handler.isMarketOpenForThisSegment(find_market_access?.market_access_id)

      if (!check_segment.status) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, check_segment?.message, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_segment.message)
      }

      //@ts-ignore
      const find_mareket = await MarketAccess.findOne({ where: { id: find_market_access?.market_access_id, is_open_for_watchlist: true }, raw: true })

      if (!find_mareket) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `user can't place an order because this market is not open for orders.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this market is not open for orders!")
      }

      if (quantity <= 0) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `invalid quantity.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Quantity!")
      }

      const wallet: any = await UserWallet.findOne({ where: { user_id: req.user.id }, raw: true });
      console.log(wallet, '=0=0=wallet')

      if (!wallet) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `wallet not found.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Wallet Not Found!")
      }

      let price: number;

      const redisKey = `stock:${instrument_token}`;
      const redisData = await redis.get(redisKey);

      if (!redisData) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `live price data not found.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
      }

      const liveData = JSON.parse(redisData);
      price = parseFloat(liveData.last_price);
      // price = my_price
      console.log(price, 'pricepricepriceprice')

      if (!price || price <= 0) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, price, `invalid live price.`, req?.ip_address, req?.info?.device, mode, true)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Live Price!")
      }


      //balance check 
      let find_brokerage: any = await BrokerageDetails.findOne({ where: { user_id: req.user.id, exchange: find_mareket.name }, raw: true })

      console.log(find_brokerage, 'find_brokerage--->')
      let brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;
      let brokerage_value = 0;

      if (brokerage_type && brokerage) {

        let intraday_comm = parseFloat(find_brokerage.intraday_comm);

        if (brokerage_type == 'PERCENT') {
          brokerage_value = await Handler.roundUpValue((intraday_comm / 100) * price * quantity, 'round')
        }

        if (brokerage_type == 'LOT') {
          const lotSize = Number(find_market_access?.lot_size) || 1;
          const lots = quantity / lotSize;
          brokerage_value = await Handler.roundUpValue((intraday_comm * lots), 'round');
        }

        if (brokerage_type == 'FIX') {
          brokerage_value = await Handler.roundUpValue(intraday_comm, 'round')
        }

      }

      // console.log(find_position, 'posi finded---------->--->')
      // if (find_position) {

      //   if (find_position?.buy_quantity < find_position?.sell_quantity) {
      //     //sell
      //     if (order_type == 'SELL') {
      //       let wallet_price = (quantity * price) - brokerage_value

      //       if (Number(wallet?.balance || 0.0) < wallet_price) {
      //         await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //       }
      //     }

      //   } else {
      //     //buy
      //     if (order_type == 'BUY') {
      //       let wallet_price = (quantity * price) + brokerage_value;

      //       if (Number(wallet?.balance || 0.0) < wallet_price) {
      //         await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //       }
      //     }

      //   }

      // } else {

      //   if (order_type == 'BUY') {
      //     let wallet_price = (quantity * price) + brokerage_value;

      //     if (Number(wallet?.balance || 0.0) < wallet_price) {
      //       await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //     }
      //   }

      //   if (order_type == 'SELL') {
      //     let wallet_price = (quantity * price) - brokerage_value

      //     if (Number(wallet?.balance || 0.0) < wallet_price) {
      //       await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //     }
      //   }

      // }

      const margin_details = await MarginDetails.findOne({ where: { user_id: req.user.id, market_access_id: find_market_access.market_access_id }, raw: true });
      let margin_type = null;
      let margin_value = null;

      if (!margin_details) {
        const segment_main_margin = await UserSetting.findOne({ where: { user_id: req.user.id }, raw: true });
        margin_type = 'AMOUNT';
        margin_value = segment_main_margin?.segment_main_margin || 0;
      }

      margin_type = margin_details?.margin_type || 'AMOUNT';
      margin_value = margin_details?.margin_value || 0;

      const { status, data, message } = await Handler.userBuyAndSellQuantityToday(req.user.id, mode, margin_details ? find_market_access?.market_access_id : null);

      if (!status) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message);
      } else {

        let { total_lot, total_amount } = data || {};

        if (find_position) {

          if (find_position?.buy_quantity < find_position?.sell_quantity) {
            //sell
            if (order_type == 'SELL') {
              if (margin_type == 'AMOUNT') {
                let current_price = await Number(Handler.roundUpValue(price * quantity, 'round'))
                total_amount = Number(total_amount) + current_price
              } else {
                let current_lot = await Number(lot)
                total_lot = Number(total_lot) + current_lot
              }
            }

          } else {
            //buy
            if (order_type == 'BUY') {

              if (margin_type == 'AMOUNT') {
                let current_price = await Number(Handler.roundUpValue(price * quantity, 'round'))
                total_amount = Number(total_amount) + current_price
              } else {
                let current_lot = await Number(lot)
                total_lot = Number(total_lot) + current_lot
              }

            }

          }

        } else {

          if (margin_type == 'AMOUNT') {
            let current_price = await Number(Handler.roundUpValue(price * quantity, 'round'))
            total_amount = Number(total_amount) + current_price
          } else {
            let current_lot = await Number(lot)
            total_lot = Number(total_lot) + current_lot
          }

        }

        if (margin_type == 'AMOUNT') {

          if (Number(total_amount) > Number(margin_value)) {
            let remain = Number(margin_value) - Number(total_amount)

            if (remain > 0) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your remain margin is ${remain}rs. but you try to buy ${total_amount}rs.`)
            } else {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your today margin limit is over!`)
            }
          }

        } else {

          if (Number(total_lot) > Number(margin_value)) {
            let remain = Number(margin_value) - Number(total_lot)

            if (remain > 0) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your remain margin is ${remain} lot. but you try to buy ${total_lot} lot.`)
            } else {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your today margin limit is over!`)
            }
          }

        }

      }

      if (order_mode === 'MARKET') {

        await EditDeleteLogs.update({ price }, { where: { id: edit_delete_log_id } })

        const job = await orderQueue.add('default', { info: req?.info, user_id: req.user.id, lot, brokerage, device: req.info.device, order_client_brokers, ip_address: req.ip_address, mode, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price });
        await orderQueueEventsReady;
        try {
          await job.waitUntilFinished(orderQueueEvents);
        } catch (error: any) {
          console.error('Order processing failed:', error);
          const message = error?.message || 'Order processing failed';
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
        }
      } else {

        if (limit_price == null) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `invalid limit price.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Limit Price!")
        }

        let base_price = price * quantity
        let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), price, quantity, brokerage_value)
        let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), price, quantity, brokerage_value)
        let { status, message, data } = await Handler.checkStopOrder(order_type?.toUpperCase(), price, limit_price)
        let stop_order_status = null

        if (status) {
          stop_order_status = message
        }

        let generated_order_id = await Handler.generateOrderId()
        const create_order_history = await Order.create({ user_id: req.user.id, lot, mode, symbol: find_market_access.tradingsymbol, lot_size: find_market_access.lot_size, strike: find_market_access.strike, order_client_brokers, ip_address: req.ip_address, base_price, net_amount, net_price, script_name: find_market_access.name, device: req.info.device, order_id: generated_order_id, market_id: find_mareket.id, instrument_token, price, quantity, order_type: order_type?.toUpperCase(), brokerage: brokerage_value, order_mode: order_mode?.toUpperCase(), status: 'PENDING', limit_price, description: `${order_type?.toUpperCase()} ${find_mareket.name} Shares.`, stop_order_status });
        await ClientBrokerDetails.bulkCreate(order_client_brokers.map((el: any) => { return { ...el, order_id: create_order_history.id, mode } }))

        if (is_manualy) {
          let save_manual = await ManualTrading.create({ ...manual_obj, order_id: create_order_history?.id })
          checkPendingOrder.add('check-limit', { current_price: price, info: req?.info, order_id: create_order_history.id, lot, brokerage, manual_trade_id: save_manual.id, is_manualy, ip_address: req.ip_address, mode, device: req.info.device, generated_order_id, user_id: req.user.id, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price }, { delay });
        } else {
          checkPendingOrder.add('check-limit', { current_price: price, info: req?.info, order_id: create_order_history.id, lot, ip_address: req.ip_address, mode, device: req.info.device, generated_order_id, user_id: req.user.id, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price });
        }

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Order received and queued for processing', null)

    } catch (err: any) {
      console.error('AddOrder Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

  async createProOrder(req: any) {
    try {

      let mode = 'PRO'
      let { instrument_token, lot = null, quantity, order_type, brokerage = true, order_mode, limit_price = null, client_id = null, is_manualy = false, manual_obj = {}, delay = null } = req.body;

      const find_pro_login_user = await ProUsers.findOne({ where: { user_id: req.user.id }, raw: true })
      console.log('find_pro_login_user -- - -- ->', find_pro_login_user)

      if (!find_pro_login_user) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, 'user not found.', req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'user not found!')
      }

      let role_id = req?.user?.role_id;
      const find_pro_parent = await ProUsers.findOne({ where: { user_id: find_pro_login_user?.created_by }, raw: true })

      if (!find_pro_parent) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, 'pro mode parent user not found.', req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Pro mode parent user not found!')
      }

      const find_normal_login_user = await Users.findOne({ where: { id: find_pro_login_user?.user_id }, raw: true })

      if (!find_normal_login_user) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, 'pro mode normal user not found.', req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Pro mode normal user not found!')
      }

      req.user = {
        pro_id: find_pro_login_user?.id,
        id: find_pro_login_user?.user_id,
        mode: 'PRO',
        role_id: find_normal_login_user.role_id,
        account_type_id: find_normal_login_user.account_type_id,
        accountcode: find_normal_login_user.accountcode,
        account_type: find_normal_login_user.account_type_id,
      };

      if (client_id) {
        const find_pro_client = await ProUsers.findOne({ where: { user_id: client_id }, raw: true })

        if (!find_pro_client) {
          await Handler.createOrderRejectionLog(client_id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, 'invalid pro client.', req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "pro client not exists in pro mode!")
        }

        if (!is_manualy) {
          if (find_pro_client.created_by != find_pro_login_user?.id) {
            await Handler.createOrderRejectionLog(client_id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `create an order for another master's client.`, req?.ip_address, req?.info?.device, mode)
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't create an order for another master's client!")
          }
        }

        req.user.pro_id = find_pro_client?.id
        req.user.id = client_id
        role_id = find_pro_client.account_type_id;
        req.user.account_type_id = find_pro_client.account_type_id;
        req.user.role_id = find_pro_client.account_type_id;
      }

      const find_user = await ProUsers.findOne({ where: { id: req?.user?.pro_id }, raw: true })

      if (!find_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'user not found!')
      }

      if (find_user?.account_type_id != db_config.ROLE.CLIENT) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Only Client Can Create Order!")
      }

      const find_market_access: any = await TokenToUse.findOne({ where: { instrument_token }, raw: true })

      if (!find_market_access) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `invalid token.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid token!")
      }

      const find_short_selling = await ProOtherDetails.findOne({ where: { user_id: req?.user?.pro_id, market_access_id: find_market_access?.market_access_id }, raw: true })

      if (!find_short_selling) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have permission to short selling orders!')
      }

      let short_selling = find_short_selling?.short_sell_allowed
      let allowed_quantity_trading = find_short_selling?.allowed_quantity_trading


      console.log(allowed_quantity_trading, 'allowed_quantity_trading--------->')

      if (allowed_quantity_trading) {
        let calculate: any = parseInt(quantity) / find_market_access.lot_size;
        lot = calculate?.toFixed(2)
      } else {
        if (lot) {
          let calculate: any = lot * find_market_access.lot_size;
          quantity = parseInt(calculate)
        }
      }

      const find_position: any = await PositionReport.findOne({ where: { user_id: req?.user?.id, instrument_token }, raw: true })

      if (find_position) {

        let buy_quantity = order_type == 'BUY' ? find_position.buy_quantity + quantity : find_position.buy_quantity
        let sell_quantity = order_type == 'SELL' ? find_position.sell_quantity + quantity : find_position.sell_quantity

        if (buy_quantity < sell_quantity) {

          if (order_type == 'SELL') {
            if (!short_selling) {
              await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client not have permission to short selling orders.`, req?.ip_address, req?.info?.device, mode)
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have access to short selling orders!')
            }
          }

        }

      } else {

        if (order_type == 'SELL') {
          if (!short_selling) {
            await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client not have permission to short selling orders.`, req?.ip_address, req?.info?.device, mode)
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have access to short selling orders!')
          }
        }

      }

      let find_quantity_setting = await QuantitySetting.findOne({ where: { market_id: find_market_access?.market_access_id, script_name: find_market_access?.name }, raw: true })

      if (find_quantity_setting) {
        if (!(quantity >= find_quantity_setting.min_quantity)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can ${order_type} a minimum of ${find_quantity_setting.min_quantity} quantity!`);
        }

        if (!(quantity <= find_quantity_setting.max_quantity)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can ${order_type} a maximum of ${find_quantity_setting.max_quantity} quantity!`);
        }

        const find_all_current_quantity: any = await PositionReport.sum('available_quantity', {
          where: {
            user_id: req?.user?.id, market_id: find_market_access?.market_access_id, script_name: find_market_access?.name, [Op.or]: [
              { status: "OPEN" },
              {
                status: "CLOSED",
                close_date: moment().format('YYYY-MM-DD')
              }
            ]
          },
          raw: true
        })

        if (find_position.sell_quantity >= find_position.buy_quantity) {
          if (order_type == 'SELL') {
            if ((find_all_current_quantity + quantity) > find_quantity_setting.limit) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can not ${order_type} quantity, your limit is over!`);
            }
          }
        } else {
          if (order_type == 'BUY') {
            if ((find_all_current_quantity + quantity) > find_quantity_setting.limit) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can not ${order_type} quantity, your limit is over!`);
            }
          }
        }

      }

      const find_banned_script = await BannedAndBlockedScript.findOne({ where: { script_name: find_market_access?.tradingsymbol } })

      if (find_banned_script) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client can't place an order because this script is banned for this user.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this script is banned for orders!")
      }

      const find_block_script = await BlockScriptUserWise.findOne({ where: { market_id: find_market_access?.market_access_id, script_name: find_market_access?.name, client_id: req.user.id } })

      if (find_block_script) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client can't place an order because this script is block for this user.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this script is block for orders!")
      } else {
        //@ts-ignore
        const find_block_script_master = await BlockScriptUserWise.findAll({ attributes: ['master_id'], where: { market_id: find_market_access?.market_access_id, script_name: find_market_access?.name, client_id: null } })
        let master_ids = find_block_script_master?.map((el) => el.master_id) || [];
        let upline_user_id = await Handler.getAllUplineUsersIds(req.user.id) || [];

        // Check if any of the upline_user_id is in master_ids
        if (upline_user_id.some((id: number) => master_ids.includes(id))) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `client can't place an order because this script is blocked for for your upline.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this script is blocked for your upline!")
        }
      }

      const find_client_other_script = await ProOtherDetailsScripts.findOne({ where: { user_id: req.user.pro_id, market_access_id: find_market_access?.market_access_id }, raw: true })

      if (find_client_other_script?.type == 'ALLOW') {

        const find_client_allow_script = await ProOtherDetailsScripts.findOne({ where: { user_id: req.user.pro_id, market_access_id: find_market_access?.market_access_id, script_name: find_market_access?.name }, raw: true })

        if (!find_client_allow_script) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `This script is block for this user!.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'This script is block for you!')
        }

        let upline_ids = await Handler.getAllUplineUsersIds(req.user.pro_id)
        const find_upline_block_script = await ProOtherDetailsScripts.findOne({ where: { user_id: { [Op.in]: upline_ids }, market_access_id: find_market_access?.market_access_id, type: 'BLOCK', script_name: find_market_access?.name }, raw: true })

        if (find_upline_block_script) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `This script is block for this user!.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'This script is block for you!')
        }

      } else {
        const find_client_block_script = await ProOtherDetailsScripts.findOne({ where: { user_id: req.user.pro_id, market_access_id: find_market_access?.market_access_id, script_name: find_market_access?.name }, raw: true })

        if (find_client_block_script) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `This script is block for this user!.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'This script is block for you!')
        }

      }

      const brokers = await ProBrokerDetails.findAll({ attributes: ['broker_id'], where: { user_id: req?.user?.pro_id }, raw: true });
      let order_client_brokers: any = brokers.map((el) => { return { broker_id: el.broker_id, client_id: req?.user?.pro_id } })
      // const order_client_brokers = await ClientBrokerDetails.findAll({ where: { client_id: clientId }, raw: true })

      const check_holiday = await Handler.isMarketOpen(find_market_access?.market_access_id)

      if (!check_holiday.status) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, check_holiday?.message, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_holiday.message)
      }

      const check_segment = await Handler.isMarketOpenForThisSegment(find_market_access?.market_access_id)

      if (!check_segment.status) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, check_segment?.message, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_segment.message)
      }

      //@ts-ignore
      const find_mareket = await MarketAccess.findOne({ where: { id: find_market_access?.market_access_id, is_open_for_watchlist: true }, raw: true })

      if (!find_mareket) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `user can't place an order because this market is not open for orders.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't place an order because this market is not open for orders!")
      }

      if (quantity <= 0) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `invalid quantity.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Quantity!")
      }

      const wallet = await UserWallet.findOne({ where: { user_id: req.user.id }, raw: true });
      console.log(wallet, '=0=0=wallet')

      if (!wallet) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `wallet not found.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Wallet Not Found!")
      }

      let price: number;

      const redisKey = `stock:${instrument_token}`;
      const redisData = await redis.get(redisKey);

      if (!redisData) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `live price data not found.`, req?.ip_address, req?.info?.device, mode)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
      }

      const liveData = JSON.parse(redisData);
      price = parseFloat(liveData.last_price);
      console.log(price, 'pricepricepriceprice')

      if (!price || price <= 0) {
        await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, price, `invalid live price.`, req?.ip_address, req?.info?.device, mode, true)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Live Price!")
      }


      //balance check 
      let find_brokerage: any = await ProBrokerageDetails.findOne({ where: { user_id: req.user.pro_id, exchange: find_mareket.name }, raw: true })

      console.log(find_brokerage, 'find_brokerage--->')
      let brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;
      let brokerage_value = 0;

      if (brokerage_type && brokerage) {

        let intraday_comm = parseFloat(find_brokerage.intraday_comm);

        if (brokerage_type == 'PERCENT') {
          brokerage_value = await Handler.roundUpValue((intraday_comm / 100) * price * quantity, 'round')
        }

        if (brokerage_type == 'LOT') {
          const lotSize = Number(find_market_access?.lot_size) || 1;
          const lots = quantity / lotSize;
          brokerage_value = await Handler.roundUpValue((intraday_comm * lots), 'round');
        }

        if (brokerage_type == 'FIX') {
          brokerage_value = await Handler.roundUpValue(intraday_comm, 'round')
        }

      }

      // console.log(find_position, 'posi finded---------->--->')
      // if (find_position) {

      //   if (find_position?.buy_quantity < find_position?.sell_quantity) {
      //     //sell
      //     if (order_type == 'SELL') {
      //       let wallet_price = (quantity * price) - brokerage_value

      //       if (Number(wallet?.balance || 0.0) < wallet_price) {
      //         await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //       }
      //     }

      //   } else {
      //     //buy
      //     if (order_type == 'BUY') {
      //       let wallet_price = (quantity * price) + brokerage_value;

      //       if (Number(wallet?.balance || 0.0) < wallet_price) {
      //         await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //       }
      //     }

      //   }

      // } else {

      //   if (order_type == 'BUY') {
      //     let wallet_price = (quantity * price) + brokerage_value;

      //     if (Number(wallet?.balance || 0.0) < wallet_price) {
      //       await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //     }
      //   }

      //   if (order_type == 'SELL') {
      //     let wallet_price = (quantity * price) - brokerage_value

      //     if (Number(wallet?.balance || 0.0) < wallet_price) {
      //       await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `low balance in wallet.`, req?.ip_address, req?.info?.device, mode)
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Low Balance In Wallet!")
      //     }
      //   }

      // }

      const margin_details = await ProMarginDetails.findOne({ where: { user_id: req.user.id, market_access_id: find_market_access.market_access_id }, raw: true });
      let margin_type = null;
      let margin_value = null;

      if (!margin_details) {
        const segment_main_margin = await ProUserSetting.findOne({ where: { user_id: req.user.id }, raw: true });
        margin_type = 'AMOUNT';
        margin_value = segment_main_margin?.segment_main_margin || 0;
      }

      const { status, data, message } = await Handler.userBuyAndSellQuantityToday(req.user.id, mode, margin_details ? find_market_access?.market_access_id : null);

      if (!status) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message);
      } else {

        let { total_lot, total_amount } = data || {};

        margin_type = margin_details?.margin_type || 'AMOUNT';
        margin_value = margin_details?.margin_value || 0;

        if (find_position) {

          if (find_position?.buy_quantity < find_position?.sell_quantity) {
            //sell
            if (order_type == 'SELL') {
              if (margin_type == 'AMOUNT') {
                let current_price = await Number(Handler.roundUpValue(price * quantity, 'round'))
                total_amount = Number(total_amount) + current_price
              } else {
                let current_lot = await Number(lot)
                total_lot = Number(total_lot) + current_lot
              }
            }

          } else {
            //buy
            if (order_type == 'BUY') {

              if (margin_type == 'AMOUNT') {
                let current_price = await Number(Handler.roundUpValue(price * quantity, 'round'))
                total_amount = Number(total_amount) + current_price
              } else {
                let current_lot = await Number(lot)
                total_lot = Number(total_lot) + current_lot
              }

            }

          }

        } else {

          if (margin_type == 'AMOUNT') {
            let current_price = await Number(Handler.roundUpValue(price * quantity, 'round'))
            total_amount = Number(total_amount) + current_price
          } else {
            let current_lot = await Number(lot)
            total_lot = Number(total_lot) + current_lot
          }

        }

        if (margin_type == 'AMOUNT') {

          if (Number(total_amount) > Number(margin_value)) {
            let remain = Number(margin_value) - Number(total_amount)

            if (remain > 0) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your remain margin is ${remain}rs. but you try to buy ${total_amount}rs.`)
            } else {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your today margin limit is over!`)
            }
          }

        } else {

          if (Number(total_lot) > Number(margin_value)) {
            let remain = Number(margin_value) - Number(total_lot)

            if (remain > 0) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your remain margin is ${remain} lot. but you try to buy ${total_lot} lot.`)
            } else {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Your today margin limit is over!`)
            }
          }

        }

      }


      if (order_mode === 'MARKET') {
        const job = await orderQueue.add('default', { info: req?.info, user_id: req.user.id, lot, brokerage, device: req.info.device, order_client_brokers, ip_address: req.ip_address, mode, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price });
        await orderQueueEventsReady;
        try {
          await job.waitUntilFinished(orderQueueEvents);
        } catch (error: any) {
          console.error('Order processing failed:', error);
          const message = error?.message || 'Order processing failed';
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
        }
      } else {

        if (limit_price == null) {
          await Handler.createOrderRejectionLog(req?.user?.id, req?.user?.id, instrument_token, order_mode, order_type, lot, quantity, null, `invalid limit price.`, req?.ip_address, req?.info?.device, mode)
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Limit Price!")
        }

        let base_price = price * quantity
        let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), price, quantity, brokerage_value)
        let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), price, quantity, brokerage_value)
        let { status, message, data } = await Handler.checkStopOrder(order_type?.toUpperCase(), price, limit_price)
        let stop_order_status = null

        if (status) {
          stop_order_status = message
        }

        let generated_order_id = await Handler.generateOrderId()
        const create_order_history = await Order.create({ user_id: req.user.id, lot, mode, symbol: find_market_access.tradingsymbol, lot_size: find_market_access.lot_size, strike: find_market_access.strike, order_client_brokers, ip_address: req.ip_address, base_price, net_amount, net_price, script_name: find_market_access.name, device: req.info.device, order_id: generated_order_id, market_id: find_mareket.id, instrument_token, price, quantity, order_type: order_type?.toUpperCase(), brokerage: brokerage_value, order_mode: order_mode?.toUpperCase(), status: 'PENDING', limit_price, description: `${order_type?.toUpperCase()} ${find_mareket.name} Shares.`, stop_order_status });

        const find_pro_brokers = await ProUsers.findAll({ attributes: ['id', 'user_id'], where: { id: { [Op.in]: order_client_brokers.map((el: any) => el.broker_id) } }, raw: true })

        let order_client_data: any = []
        for (let index = 0; index < find_pro_brokers.length; index++) {
          const broker = find_pro_brokers[index];

          let obj = {
            order_id: create_order_history.id,
            client_id: req?.user?.id,
            mode,
            broker_id: broker?.user_id
          }

          order_client_data.push(obj)
        }

        if (order_client_data.length != 0) {
          await ClientBrokerDetails.bulkCreate(order_client_data)
        }

        if (is_manualy) {
          let save_manual = await ManualTrading.create({ ...manual_obj, order_id: create_order_history?.id })
          checkPendingOrder.add('check-limit', { current_price: price, info: req?.info, order_id: create_order_history.id, lot, brokerage, manual_trade_id: save_manual.id, is_manualy, ip_address: req.ip_address, mode, device: req.info.device, generated_order_id, user_id: req.user.id, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price }, { delay });
        } else {
          checkPendingOrder.add('check-limit', { current_price: price, info: req?.info, order_id: create_order_history.id, lot, ip_address: req.ip_address, mode, device: req.info.device, generated_order_id, user_id: req.user.id, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price });
        }

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Order received and queued for processing', null)

    } catch (err: any) {
      console.error('AddOrder Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

  async addOrder(req: any) {
    try {

      let { instrument_token } = req.body;

      if (db_config.NOT_TADABLE_SCRIPT_TOKEN.includes(parseInt(instrument_token))) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Trading in this script is not allowed!")
      }

      const find_user = await Users.findOne({ where: { id: req.user.id }, raw: true })

      if (!find_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'user not found!')
      }

      if (find_user.mode === 'NORMAL') {
        const response = await this.createNormalOrder(req)
        return response
      }

      if (find_user.mode === 'PRO') {
        const response = await this.createProOrder(req)
        return response
      }

      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid mode! order creation failed!')

    } catch (err: any) {
      console.error('AddOrder Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

  async getTodayExecutedOrder(req: any, reply: any): Promise<void> {
    try {
      // const token = req.headers.authorization;
      const user_id = req.user?.id;

      if (!user_id) {
        return reply.status(400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Unauthorized: user_id is missing"));
      }

      const user = await Users.findOne({
        where: { id: user_id },
        raw: true,
      });

      if (!user) {
        return reply.status(404).send({ success: false, message: `User with id ${user_id} not found.` });
      }

      const now = new Date();
      const todayStart = new Date(now.setHours(0, 0, 0, 0));
      const todayEnd = new Date(now.setHours(23, 59, 59, 999));

      const executedOrders = await Order.findAll({
        where: {
          user_id,
          status: 'EXECUTED',
          createdAt: {
            [Op.between]: [todayStart, todayEnd],
          },
        },
        order: [['createdAt', 'DESC']],
      });

      return reply.status(200).send({ success: true, username: user.username, data: executedOrders });
    } catch (error: any) {
      console.error('getTodayExecutedOrder error:', error);
      return reply.status(500).send({ success: false, message: "Failed to fetch today's executed orders" });
    }
  }

  async forceRemoveJob(queueName: string, jobId: string) {
    try {

      await redis.del(`bull:${queueName}:${jobId}`);
      await redis.del(`bull:${queueName}:${jobId}:lock`);

      return { status: true }

    } catch (error: any) {
      return { status: false, message: error }
    }
  }

  async cancelPendingOrderService(req: any) {
    try {
      const { order_id } = req.body;
      const user_id = req.user?.id;

      if (!order_id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "order_id is required!")
      }

      const mapping = await JobHistory.findOne({ where: { user_id, generated_order_id: order_id } });

      if (!mapping) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "No job found for this order_id!")
      }

      const job = await checkPendingOrder.getJob(mapping.job_id);

      if (!job) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Job not found or already completed!")
      }

      const state = await job.getState();
      console.log(`Job ${job.id} current state: ${state}`);

      await redis.set(`force_complete_pending_order:${job.id}`, "1");
      await Order.update({ status: 'CANCEL' }, { where: { order_id } })

      const find_order = await Order.findOne({ where: { order_id }, raw: true })
      let obj: any = { user_id, market_id: find_order?.market_id, instrument_token: find_order?.instrument_token, type: 'DELETE', script_name: find_order?.script_name, lot: find_order?.lot, quantity: find_order?.quantity, order_type: find_order?.order_type, order_mode: find_order?.order_mode, price: find_order?.limit_price, mode: find_order?.mode }
      await EditDeleteLogs.create(obj)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `Job for order_id ${order_id} cancelled!`, null);

    } catch (error: any) {
      console.error('getTodayExecutedOrder error:', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

  async updateOrderService(req: any) {
    try {
      const { id, lot, order_mode, limit_price = null } = req.body;
      const user_id = req.user?.id;

      const find_order = await Order.findOne({ where: { id }, raw: true });

      if (!find_order) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Order not found!")
      }

      const find_order_user: any = await Users.findOne({ where: { id: find_order?.user_id }, raw: true })

      if (!find_order_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'order user not found!')
      }

      if (find_order.order_mode != 'LIMIT') {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You can update only pending orders!')
      }

      const find_token = await TokenToUse.findOne({ where: { instrument_token: find_order?.instrument_token }, raw: true });

      if (!find_token) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid instrument_token!')
      }

      if (!find_order?.order_id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid order_id!')
      }

      const mapping = await JobHistory.findOne({ where: { user_id, generated_order_id: find_order?.order_id } });

      if (!mapping) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "No job found for this order_id!")
      }

      const job = await checkPendingOrder.getJob(mapping.job_id);

      if (!job) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Job not found or already completed!")
      }

      const state = await job.getState();
      console.log(`Job ${job.id} current state: ${state}`);

      await redis.set(`force_complete_pending_order:${job.id}`, "1");
      await Order.update({ status: 'CANCEL' }, { where: { id } })

      let user = {
        id: find_order_user.id,
        mode: find_order_user.mode,
        role_id: find_order_user.role_id,
        account_type_id: find_order_user.account_type_id,
        accountcode: find_order_user.accountcode,
        account_type: find_order_user.account_type,
      };

      if (order_mode == 'MARKET') {

        let price: number;

        const redisKey = `stock:${find_order?.instrument_token}`;
        const redisData = await redis.get(redisKey);

        if (!redisData) {
          price = 0
        } else {
          const liveData = JSON.parse(redisData);
          price = parseFloat(liveData.last_price);

          if (!price || price <= 0) {
            price = 0
          }
        }

        let obj: any = { user_id, market_id: find_order?.market_id, instrument_token: find_order?.instrument_token, type: 'EDIT', script_name: find_order?.script_name, lot, quantity: (find_order?.lot_size * lot), order_type: find_order?.order_type, order_mode, price, mode: find_order?.mode }
        const edit_delete_log = await EditDeleteLogs.create(obj)

        let body = { edit_delete_log_id: edit_delete_log?.id, instrument_token: find_order?.instrument_token, lot, quantity: (find_order?.lot_size * lot), order_type: find_order?.order_type, brokerage: true, order_mode }
        let request = { user, body, info: req?.info, ip_address: req?.ip_address }

        const add_order = await this.addOrder(request)
        return add_order

      }

      let body = { instrument_token: find_order?.instrument_token, lot, quantity: (find_order?.lot_size * lot), order_type: find_order?.order_type, brokerage: true, order_mode: 'LIMIT', limit_price, }
      let request = { user, body, info: req?.info, ip_address: req?.ip_address }

      let obj: any = { user_id, market_id: find_order?.market_id, instrument_token: find_order?.instrument_token, type: 'EDIT', script_name: find_order?.script_name, lot, quantity: (find_order?.lot_size * lot), order_type: find_order?.order_type, order_mode, price: limit_price ? limit_price : find_order?.limit_price, mode: find_order?.mode }
      await EditDeleteLogs.create(obj)

      const add_order = await this.addOrder(request)

      return add_order

    } catch (error: any) {
      console.error('Error:', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

  async clearLimitOrderService(req: any) {
    try {

      const { id } = req.params;
      const user_id = req.user?.id;

      const find_order = await Order.findOne({ where: { id }, raw: true });

      if (!find_order) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Order not found!")
      }

      const find_order_user: any = await Users.findOne({ where: { id: find_order?.user_id }, raw: true })

      if (!find_order_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'order user not found!')
      }

      if (find_order.order_mode != 'LIMIT') {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You can update only pending orders!')
      }

      const find_token = await TokenToUse.findOne({ where: { instrument_token: find_order?.instrument_token }, raw: true });

      if (!find_token) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'invalid instrument_token!')
      }

      if (!find_order?.order_id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid order_id!')
      }

      const mapping = await JobHistory.findOne({ where: { user_id, generated_order_id: find_order?.order_id } });

      if (!mapping) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "No job found for this order_id!")
      }

      const job = await checkPendingOrder.getJob(mapping.job_id);

      if (!job) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Job not found or already completed!")
      }

      const state = await job.getState();
      console.log(`Job ${job.id} current state: ${state}`);

      await redis.set(`force_complete_pending_order:${job.id}`, "1");
      await Order.update({ status: 'CANCEL' }, { where: { id } })

      let user = {
        id: find_order_user.id,
        mode: find_order_user.mode,
        role_id: find_order_user.role_id,
        account_type_id: find_order_user.account_type_id,
        accountcode: find_order_user.accountcode,
        account_type: find_order_user.account_type,
      };

      let body = { instrument_token: find_order_user?.instrument_token, lot: find_order?.lot, order_type: find_order_user?.order_type, brokerage: true, order_mode: 'MARKET' }
      let request = { user, body }
      const add_order = await this.addOrder(request)

      return add_order

    } catch (error: any) {
      console.error('Error:', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

}

export default new OrderService();