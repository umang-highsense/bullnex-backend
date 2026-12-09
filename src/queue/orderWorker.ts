import dotenv from 'dotenv';
dotenv.config();

import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { Users } from '../models/users';
import redis from '../config/redis';
import { Order } from '../models/order';
import { db } from '../config/db';
import { UserWallet } from '../models/user_wallet';
import { PositionReport } from '../models/PositionReport';
import { TokenToUse } from '../models/TokenToUse';
import { checkPendingOrder, orderQueue, profitLossQueue } from './orderQueue';
import moment from 'moment';
import { UserWalletHistory } from '../models/user_wallet_history';
import { BrokerageDetails } from '../models/brokeragedetails';
import { JobHistory } from '../models/job_history';
import { MarketAccess } from '../models/marketaccess';
import { ClientBrokerDetails } from '../models/client_broker_details';
import { LOCK, Op } from 'sequelize'
import { ManualTradeJobHistory } from '../models/manual_trade_job_history';
import { ProUsers } from '../models/pro_users';
import { ProBrokerageDetails } from '../models/pro_brokerage_details';
import { ProOtherDetails } from '../models/pro_other_details';
import { OtherDetails } from '../models/otherdetails';
import { UserSetting } from '../models/usersetting';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import Handler from '../common/handler';
import PositionService from '../app/position_report/service';
import { BlockScriptUserWise } from '../models/block_script_user_wise';
import { ProOtherDetailsScripts } from '../models/pro_other_details_scripts';
import { BrokerDetails } from '../models/brokerdetails';
import db_config from '../config';
import { ManualTrading } from '../models/manual_trading';
import { OtherDetailsScripts } from '../models/other_details_scripts';
let BROKERAGE = 0;

const connection = new IORedis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    ...(process.env.SOCKET_IO_TLS_LIVE != "LOCAL" ? { tls: {} } : {}),
    maxRetriesPerRequest: null
});


const sub = new IORedis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    ...(process.env.SOCKET_IO_TLS_LIVE != "LOCAL" ? { tls: {} } : {}),
    maxRetriesPerRequest: null
});;

sub.subscribe("stock_updates", (err, count) => {
    if (err) {
        console.error("❌ Failed to subscribe:", err);
    } else {
        console.log(`📡 Subscribed! Listening to ${count} channel(s).`);
    }
});

// all messages come through this listener
// sub.on("message", (channel, message) => {
//     console.log(`📩 Received on ${channel}:`, message);

//     try {
//         const tick = JSON.parse(message);
//         console.log("✅ Parsed tick:", tick);
//     } catch (e) {
//         console.error("❌ Failed to parse message:", e);
//     }
// });

const getTodayCondition = () => {
    const startOfDay = moment().startOf('day').toDate();
    const endOfDay = moment().endOf('day').toDate();

    return { [Op.between]: [startOfDay, endOfDay] }
}


const closeAllPosition = async (req: any) => {
    try {

        const status = await PositionService.closePositionService(req)
        return status

    } catch (error: any) {
        console.error("Close Position Service error:", error);
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Failed To Fetch Positions!");
    }
}

const roundUp = async (number: any) => {
    let no = await Handler.roundUpValue(number, 'round');
    return no
};

(async () => {
    try {
        console.log('Worker started, assuming DB schema is ready.');
        await db.authenticate();
        console.log('DB connected');

        const worker = new Worker(
            'orders',
            async (job) => {
                console.log(`[Worker] Processing job ${job?.id} for user ${job.data.user_id}`);
                let transaction: any = await db.transaction();

                try {

                    let { order_id = null, info, lot = null, user_id, brokerage = true, instrument_token, device, order_client_brokers = null, live_price, quantity, order_type, order_mode, ip_address, mode } = job.data;
                    let pro_user_id: any = null
                    if (order_id) {
                        let execute_time = await moment().format('YYYY-MM-DD HH:mm:ss')
                        await Order.update({ status: 'EXECUTED', execute_time }, { where: { id: order_id } })
                    }

                    const wallet = await UserWallet.findOne({ where: { user_id }, raw: true })
                    let wallet_balance = parseFloat(String(wallet?.balance || '0.0'))
                    let blocked_margin_balance = parseFloat(String(wallet?.blocked_margin || '0.0'))

                    let user: any = null;

                    if (mode === 'PRO') {
                        user = await ProUsers.findOne({ where: { user_id }, raw: true })
                        // user_id = user_id
                        pro_user_id = user.id
                    } else {
                        user = await Users.findOne({ where: { id: user_id }, raw: true })
                    }

                    if (!user) {
                        await Handler.createOrderRejectionLog(user_id, null, instrument_token, order_mode, order_type, lot, quantity, null, `user not found.`, ip_address, device, mode)
                        throw Error('user not found!')
                    }

                    let segment: any = await TokenToUse.findOne({ where: { instrument_token }, raw: true })

                    let find_short_selling = null
                    if (mode === 'PRO') {
                        find_short_selling = await ProOtherDetails.findOne({ where: { user_id: pro_user_id, market_access_id: segment?.market_access_id }, raw: true })
                    } else {
                        find_short_selling = await OtherDetails.findOne({ where: { user_id, market_access_id: segment?.market_access_id }, raw: true })
                    }

                    if (!find_short_selling) {
                        await Handler.createOrderRejectionLog(user_id, null, instrument_token, order_mode, order_type, lot, quantity, null, `user other details not found.`, ip_address, device, mode)
                        throw Error('other details not found!')
                    }


                    let allowed_quantity_trading = find_short_selling?.allowed_quantity_trading

                    if (allowed_quantity_trading) {
                        let calculate: any = parseInt(quantity) / segment.lot_size;
                        lot = calculate?.toFixed(2)
                    } else {
                        if (lot) {
                            let calculate: any = lot * segment.lot_size;
                            quantity = parseInt(calculate)
                        }
                    }

                    const market: any = await MarketAccess.findOne({ where: { id: segment.market_access_id }, raw: true })
                    console.log(market.name, 'market.name')

                    let find_brokerage: any = null;
                    if (mode === 'PRO') {
                        find_brokerage = await ProBrokerageDetails.findOne({ where: { user_id: pro_user_id, exchange: market.name }, raw: true })
                    } else {
                        find_brokerage = await BrokerageDetails.findOne({ where: { user_id, exchange: market.name }, raw: true })
                    }

                    console.log(find_brokerage, 'find_brokerage--->')

                    const brokerage_type = (find_brokerage?.brokerage_type || '').toUpperCase();
                    const intraday_comm = find_brokerage ? parseFloat(find_brokerage.intraday_comm || '0') : 0;

                    const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number) => {
                        if (!brokerage || !brokerage_type || orderQty <= 0) {
                            return 0;
                        }

                        let amount = 0;
                        if (brokerage_type === 'PERCENT') {
                            amount = (intraday_comm / 100) * tradePrice * orderQty;
                        } else if (brokerage_type === 'LOT') {
                            const lotSize = Number(segment?.lot_size) || 1;
                            const lots = orderQty / lotSize;
                            amount = intraday_comm * lots;
                        } else if (brokerage_type === 'FIX') {
                            amount = intraday_comm;
                        }

                        if (amount <= 0) {
                            return 0;
                        }

                        return await roundUp(amount);
                    };

                    const lotSize = Number(segment?.lot_size) || 1;
                    const toLot = (qty: number) => Number((qty / lotSize).toFixed(4));

                    const normalBuy = async (quantity: number) => {

                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'LONG';

                        if (!position) {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        }

                        const existingBuyAmount = Number(position?.buy_amount || 0);
                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const orderCostRaw = await roundUp((live_price * quantity) + orderBrokerage);
                        const orderCost = Number(orderCostRaw);
                        const base_price = Number(roundUp(live_price * quantity));
                        const totalBuyAmountRaw = await roundUp(existingBuyAmount + orderCost);
                        const totalBuyAmount = Number(totalBuyAmountRaw);
                        const totalQty = (position?.total_quantity || 0) + quantity;
                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                script_name: segment.name,
                                device,
                                market_id: market?.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { transaction });

                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const buyAverage = Number((totalBuyAmount / totalQty).toFixed(2));

                        if (!position) {

                            await PositionReport.create({
                                user_id,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(orderLot.toFixed(4)),
                                available_lot: Number(orderLot.toFixed(4)),
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                client_name: user?.username,
                                segment: market.name,
                                instrument_token,
                                total_quantity: quantity,
                                available_quantity: quantity,
                                buy_average: buyAverage,
                                sell_average: 0,
                                buy_amount: totalBuyAmount,
                                sell_amount: 0,
                                buy_quantity: quantity,
                                sell_quantity: 0,
                                profit: 0,
                                loss: 0,
                                bea: 0,
                                mtm: 0,
                                ip_address,
                                status: 'OPEN',
                                position_type
                            }, { transaction });

                        } else if (position.status?.toUpperCase() === 'CLOSED') {

                            await PositionReport.update({
                                user_id,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(orderLot.toFixed(4)),
                                available_lot: Number(orderLot.toFixed(4)),
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                client_name: user?.username,
                                segment: market.name,
                                instrument_token,
                                total_quantity: position.total_quantity + quantity,
                                available_quantity: position.available_quantity + quantity,
                                buy_average: buyAverage,
                                buy_amount: totalBuyAmount,
                                buy_quantity: position.buy_quantity + quantity,
                                status: 'OPEN',
                                position_type
                            }, { where: { id: position.id }, transaction });

                        } else {

                            const total_available_quantity = position.available_quantity + quantity;
                            const total_quantity = position.total_quantity + quantity;
                            const total_lot = Number(position?.total_lot || 0) + Number(orderLot);
                            const available_lot = Number(position?.available_lot || 0) + Number(orderLot);
                            const buy_quantity = position.buy_quantity + quantity;

                            await PositionReport.update({
                                total_quantity,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(total_lot.toFixed(4)),
                                available_lot: Number(available_lot.toFixed(4)),
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                available_quantity: total_available_quantity,
                                buy_average: buyAverage,
                                buy_amount: totalBuyAmount,
                                buy_quantity,
                                close_date: null,
                                position_type
                            }, { where: { id: position.id }, transaction });
                        }

                        wallet_balance -= orderCost;
                        await UserWallet.update({ balance: Number(wallet_balance.toFixed(2)) }, { where: { user_id }, transaction });
                        await UserWalletHistory.create({ user_id, amount: Number(orderCost.toFixed(2)), transaction_type: 'DEBIT', description: `Buy ${segment?.segment} Stock.` }, { transaction });

                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    }

                    const normalSell = async (quantity: number) => {

                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'LONG';

                        if (!position) {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        }

                        if (!position || position.status?.toUpperCase() === 'CLOSED') {
                            return { status: false, message: 'No open position available for SELL!' };
                        }

                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const sellProceedsRaw = await roundUp((live_price * quantity) - orderBrokerage);
                        const sellProceeds = Number(sellProceedsRaw);
                        const base_price = Number(roundUp(live_price * quantity));

                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                device,
                                script_name: segment?.name,
                                market_id: market.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { transaction });
                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const sell_quantity = position.sell_quantity + quantity;
                        const sell_amount = Number(position.sell_amount || 0) + sellProceeds;
                        const sell_average = Number((sell_amount / sell_quantity).toFixed(2));
                        const mtm = Number((sell_amount - Number(position.buy_amount || 0)).toFixed(2));

                        let profit = Number(position.profit || 0);
                        let loss = Number(position.loss || 0);

                        if (mtm > 0) {
                            profit += mtm;
                        } else {
                            loss += Math.abs(mtm);
                        }

                        const available_quantity = position.available_quantity - quantity;
                        let status = position.status;

                        if (available_quantity <= 0) {
                            status = 'CLOSED';
                        }

                        wallet_balance += sellProceeds;

                        await UserWallet.update({ balance: Number(wallet_balance.toFixed(2)) }, { where: { user_id }, transaction });
                        await UserWalletHistory.create({ user_id, amount: Number(sellProceeds.toFixed(2)), transaction_type: 'CREDIT', description: `Sell ${segment?.segment} Stock.` }, { transaction });

                        const available_lot = Number(((Number(position?.available_lot ?? 0)) - Number(orderLot)).toFixed(4));

                        await PositionReport.update({
                            available_lot,
                            mode,
                            available_quantity,
                            sell_average: Number(sell_average.toFixed(2)),
                            sell_amount: Number(sell_amount.toFixed(2)),
                            sell_quantity,
                            profit: Number(profit.toFixed(2)),
                            loss: Number(loss.toFixed(2)),
                            mtm: Number(mtm.toFixed(2)),
                            status,
                            close_date: status === 'CLOSED' ? moment().format('YYYY-MM-DD') : null,
                            position_type
                        }, { where: { user_id, instrument_token }, transaction });

                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    }

                    const shortSell = async (quantity: number) => {
                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'SHORT';

                        if (!position) {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        }

                        const starting_wallet_balance = Number(wallet_balance.toFixed(2));
                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const grossProceedsRaw = await roundUp(live_price * quantity);
                        const grossProceeds = Number(grossProceedsRaw);
                        const sellProceedsRaw = await roundUp(grossProceeds - orderBrokerage);
                        const sellProceeds = Number(sellProceedsRaw);
                        const base_price = Number(roundUp(live_price * quantity));

                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                script_name: segment.name,
                                device,
                                market_id: market?.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`,
                                position_type
                            }, { transaction });

                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const existingBuyQty = Number(position?.buy_quantity || 0);
                        const existingSellQty = Number(position?.sell_quantity || 0);
                        const isNetLong = position ? existingBuyQty >= existingSellQty : false;
                        const isFreshShort = !position || position.status?.toUpperCase() === 'CLOSED' || isNetLong || Number(position?.available_quantity || 0) <= 0;

                        let prevShortQty = 0;
                        let prevSellAverage = 0;
                        let prevNetShortValue = 0;
                        let prevBlockedGross = Number(position?.blocked_margin || 0);
                        let prevCumulativeSellAmount = 0;
                        let prevTotalSellQty = 0;

                        if (!isFreshShort && position) {
                            prevShortQty = Number(position?.available_quantity || 0);
                            prevSellAverage = Number(position?.sell_average || 0);
                            prevBlockedGross = Number(position?.blocked_margin || 0);
                            prevNetShortValue = Math.abs(Number(position?.bea ?? (prevShortQty * prevSellAverage)));
                            prevCumulativeSellAmount = Number(position?.sell_amount || 0);
                            prevTotalSellQty = Number(position?.sell_quantity || 0);
                        }

                        const newShortQty = prevShortQty + quantity;
                        const newCumulativeSellAmount = Number((prevCumulativeSellAmount + sellProceeds).toFixed(2));
                        const totalSellQtyAfter = prevTotalSellQty + quantity;
                        const totalSellQty = (Number(position?.sell_quantity || 0) + quantity);
                        const newNetShortValue = prevNetShortValue + sellProceeds;
                        const sell_amount = (position?.sell_amount || 0) + sellProceeds;
                        const overallSellAverage = totalSellQtyAfter > 0 ? Number((newCumulativeSellAmount / totalSellQtyAfter).toFixed(2)) : Number(position?.sell_average || 0);

                        const updatedAvailableQty = newShortQty;
                        const updatedAvailableLot = Number((newShortQty / lotSize).toFixed(4));
                        const updatedTotalLot = Number(((isFreshShort ? 0 : Number(position?.total_lot || 0)) + orderLot).toFixed(4));
                        const updatedTotalQuantity = isFreshShort ? quantity : Number((position?.total_quantity || 0) + quantity);

                        const marginToBlock = grossProceeds;
                        const newBlockedGross = prevBlockedGross + marginToBlock;
                        blocked_margin_balance += marginToBlock;
                        wallet_balance += sellProceeds;

                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(sellProceeds.toFixed(2)),
                            transaction_type: 'CREDIT',
                            description: `Short sell credit ${segment?.segment} Stock.`
                        }, { transaction });

                        if (!position) {
                            await PositionReport.create({
                                user_id,
                                starting_wallet_balance,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(orderLot.toFixed(4)),
                                available_lot: updatedAvailableLot,
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                client_name: user?.username,
                                segment: market.name,
                                instrument_token,
                                total_quantity: updatedTotalQuantity,
                                available_quantity: updatedAvailableQty,
                                buy_average: 0,
                                sell_average: overallSellAverage,
                                buy_amount: 0,
                                sell_amount: sell_amount,
                                buy_quantity: 0,
                                sell_quantity: totalSellQty,
                                profit: 0,
                                loss: 0,
                                bea: -Number(newNetShortValue.toFixed(2)),
                                blocked_margin: Number(newBlockedGross.toFixed(2)),
                                mtm: 0,
                                ip_address,
                                status: 'OPEN',
                                position_type
                            }, { transaction });
                        } else if (isFreshShort) {
                            await PositionReport.update({
                                total_quantity: updatedTotalQuantity,
                                available_quantity: updatedAvailableQty,
                                total_lot: updatedTotalLot,
                                available_lot: updatedAvailableLot,
                                sell_average: overallSellAverage,
                                sell_amount: sell_amount,
                                sell_quantity: totalSellQty,
                                buy_average: Number(position?.buy_average || 0),
                                buy_amount: Number(position?.buy_amount || 0),
                                buy_quantity: Number(position?.buy_quantity || 0),
                                profit: Number(position?.profit || 0),
                                loss: Number(position?.loss || 0),
                                bea: -Number(newNetShortValue.toFixed(2)),
                                blocked_margin: Number(newBlockedGross.toFixed(2)),
                                mtm: Number(position?.mtm || 0),
                                starting_wallet_balance,
                                status: 'OPEN',
                                close_date: null,
                                position_type
                            }, { where: { id: position.id }, transaction });
                        } else {
                            await PositionReport.update({
                                total_quantity: updatedTotalQuantity,
                                available_quantity: updatedAvailableQty,
                                total_lot: updatedTotalLot,
                                available_lot: updatedAvailableLot,
                                sell_average: overallSellAverage,
                                sell_amount: sell_amount,
                                sell_quantity: totalSellQty,
                                bea: -Number(newNetShortValue.toFixed(2)),
                                blocked_margin: Number(newBlockedGross.toFixed(2)),
                                status: 'OPEN',
                                close_date: null,
                                position_type
                            }, { where: { id: position.id }, transaction });
                        }

                        await UserWallet.update({ balance: Number(wallet_balance.toFixed(2)), blocked_margin: Number(blocked_margin_balance.toFixed(2)) }, { where: { user_id }, transaction });
                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(marginToBlock.toFixed(2)),
                            transaction_type: 'BLOCK',
                            description: `Blocked margin for short sell ${segment?.segment} Stock.`
                        }, { transaction });

                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    };

                    const shortBuy = async (quantity: number) => {

                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'SHORT';

                        if (!position) {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        }

                        if (!position || position.status?.toUpperCase() === 'CLOSED') {
                            return { status: false, message: 'No open short position available for BUY!' };
                        }

                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const buyCostRaw = await roundUp((live_price * quantity) + orderBrokerage);
                        const buyCost = Number(buyCostRaw);
                        const base_price = Number(roundUp(live_price * quantity));

                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                device,
                                script_name: segment?.name,
                                market_id: market.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { transaction });

                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const openShortQty = Number(position.available_quantity || 0);
                        if (openShortQty <= 0) {
                            return { status: false, message: 'No open short quantity available to cover!' };
                        }

                        const prevSellAverage = openShortQty > 0 ? Number(position.sell_average || 0) : 0;
                        const grossOpenShortValue = Number(position.blocked_margin || 0);
                        const netOpenShortValue = Math.abs(Number(position.bea ?? (openShortQty * prevSellAverage)));
                        const grossEntryValuePerUnit = openShortQty > 0 ? (grossOpenShortValue / openShortQty) : prevSellAverage;
                        const netEntryValuePerUnit = openShortQty > 0 ? (netOpenShortValue / openShortQty) : prevSellAverage;
                        const tradePnL = (netEntryValuePerUnit * quantity) - buyCost;

                        let profit = Number(position.profit || 0);
                        let loss = Number(position.loss || 0);

                        if (tradePnL >= 0) {
                            profit += tradePnL;
                        } else {
                            loss += Math.abs(tradePnL);
                        }

                        const remainingShortQty = Math.max(openShortQty - quantity, 0);
                        const remainingNetShortValue = Math.max(Number((netOpenShortValue - netEntryValuePerUnit * quantity).toFixed(2)), 0);
                        const remainingGrossShortValue = Math.max(Number((grossOpenShortValue - grossEntryValuePerUnit * quantity).toFixed(2)), 0);
                        const newBea = remainingShortQty > 0 ? -Number(remainingNetShortValue.toFixed(2)) : 0;

                        const prevCoverQty = Number(position.buy_quantity || 0);
                        const prevCumulativeCover = Number(position.buy_amount || 0);
                        const totalCoverQty = prevCoverQty + quantity;
                        const cumulativeCoverAmount = Number((prevCumulativeCover + buyCost).toFixed(2));
                        const buyAverageCover = totalCoverQty > 0 ? Number((cumulativeCoverAmount / totalCoverQty).toFixed(2)) : 0;

                        const cumulativeShortValue = Number(position.sell_amount || 0);
                        const totalSellQtyRecorded = Number(position.sell_quantity || 0);
                        const overallSellAverage = totalSellQtyRecorded > 0 ? Number((cumulativeShortValue / totalSellQtyRecorded).toFixed(2)) : Number(position.sell_average || 0);

                        const available_quantity = remainingShortQty;
                        const available_lot = Number((remainingShortQty / lotSize).toFixed(4));
                        const status = available_quantity <= 0 ? 'CLOSED' : position.status;
                        const closedMtm = Number((cumulativeShortValue - cumulativeCoverAmount).toFixed(2));
                        const mtm = status === 'CLOSED' ? closedMtm : Number((profit - loss).toFixed(2));

                        const marginToRelease = Math.min(grossEntryValuePerUnit * quantity, blocked_margin_balance);
                        blocked_margin_balance = Math.max(blocked_margin_balance - marginToRelease, 0);

                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(marginToRelease.toFixed(2)),
                            transaction_type: 'UNBLOCK',
                            description: `Released margin for short buy ${segment?.segment} Stock.`
                        }, { transaction });

                        let walletUpdatePayload: any = { blocked_margin: Number(blocked_margin_balance.toFixed(2)) };

                        wallet_balance -= buyCost;
                        walletUpdatePayload.balance = Number(wallet_balance.toFixed(2));
                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(buyCost.toFixed(2)),
                            transaction_type: 'DEBIT',
                            description: `Short buy ${segment?.segment} Stock.`
                        }, { transaction });

                        await UserWallet.update(walletUpdatePayload, { where: { user_id }, transaction });

                        await PositionReport.update({
                            available_lot,
                            mode,
                            available_quantity,
                            buy_average: buyAverageCover,
                            buy_amount: cumulativeCoverAmount,
                            buy_quantity: totalCoverQty,
                            sell_average: overallSellAverage,
                            blocked_margin: Number(remainingGrossShortValue.toFixed(2)),
                            bea: newBea,
                            profit: Number(profit.toFixed(2)),
                            loss: Number(loss.toFixed(2)),
                            mtm: Number(mtm.toFixed(2)),
                            status,
                            close_date: status === 'CLOSED' ? moment().format('YYYY-MM-DD') : null,
                            position_type
                        }, { where: { user_id, instrument_token }, transaction });


                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    };

                    let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction, });

                    if (!position) {
                        position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition(), }, transaction });
                    }

                    await connection.del(`calculate_profit_loss:${user_id}`);

                    if (order_type === 'BUY') {

                        if (position?.sell_quantity > position?.buy_quantity) {

                            if (quantity <= position?.available_quantity) {
                                // ✅ Only cover short positions
                                const cover_short = await shortBuy(quantity);
                                if (!cover_short.status) throw new Error(cover_short.message);
                                // After this, no new buy position created
                            } else {
                                // ✅ Cover all shorts first
                                const cover_short = await shortBuy(position?.available_quantity);
                                if (!cover_short.status) throw new Error(cover_short.message);

                                // ✅ Remaining qty becomes fresh buy
                                const extra_buy_qty = quantity - position?.available_quantity;
                                const new_buy: any = await normalBuy(extra_buy_qty);
                                if (!new_buy.status) throw new Error(new_buy.message);
                            }
                        } else {
                            // ✅ No short position, directly buy full qty
                            const buy_order: any = await normalBuy(quantity);
                            if (!buy_order.status) throw new Error(buy_order.message);
                        }
                    }

                    if (order_type === 'SELL') {

                        if (position?.sell_quantity < position?.buy_quantity) {
                            //normal sell order
                            console.log('position not closed ----------?', quantity, position?.available_quantity, quantity <= position?.available_quantity)

                            if (quantity <= position?.available_quantity) {
                                // You have enough to sell
                                console.log('condition', 123)
                                const sell_quantity = await normalSell(quantity); // ✅ Sell 75 only
                                if (!sell_quantity.status) throw new Error(sell_quantity.message);

                            } else {
                                // You’re selling more than you have
                                const sell_existing = await normalSell(position?.available_quantity); // ✅ sell 175
                                if (!sell_existing.status) throw new Error(sell_existing.message);
                                console.log('position closed ----------?', quantity)

                                const extra_sell_qty = quantity - position?.available_quantity; // ✅ 25
                                console.log(extra_sell_qty, 'extra_sell_qty--------->')

                                const new_short_sell: any = await shortSell(extra_sell_qty);
                                if (!new_short_sell.status) throw new Error(new_short_sell.message);
                            }

                        } else {
                            // No stock, selling all as short
                            const buy_sell_quantity: any = await shortSell(quantity);
                            if (!buy_sell_quantity.status) throw new Error(buy_sell_quantity.message);
                        }

                    }

                    await transaction.commit()

                    const count = await PositionReport.count({ where: { user_id, status: 'OPEN' } });

                    if (count > 0) {
                        await connection.set(`calculate_profit_loss:${user_id}`, "PNL");
                        profitLossQueue.add('profit_loss', { user_id, mode, ip_address, info })
                    }

                    return
                } catch (error) {
                    console.log('Error In Queue :- ', error)
                    if (transaction && !transaction?.finished) {
                        try { await transaction.rollback(); } catch { }
                    }
                    throw error;
                }

            },
            {
                connection,
                concurrency: 5,
                prefix: '{bull}',
            }
        );



        worker.on('active', (job) => {
            console.log(`Job ${job.id} started processing...`);
        });

        worker.on('completed', (job) => {
            console.log(`🎉 Job ${job.id} completed`);
        });

        worker.on('failed', (job, err) => {
            if (job) {
                console.error(`Job ${job.id} failed:`, err.stack || err.message);
            } else {
                console.error(`A job failed:`, err.stack || err.message);
            }
        });

        worker.on('error', (err) => {
            console.error('Worker error:', err);
        });


        const bfcf_worker = new Worker(
            'bfcf',
            async (job) => {
                console.log(`[bfcf_worker] Processing job ${job?.id} for user ${job.data.user_id}`);
                let transaction: any = await db.transaction();

                try {

                    let { order_status, lot, quantity, info, order_client_brokers, user_id, brokerage, instrument_token, device, live_price, order_type, order_mode, ip_address, mode, bfcf_for = 'ROLLOVER' } = job.data;

                    const wallet = await UserWallet.findOne({ where: { user_id }, raw: true })
                    let wallet_balance = parseFloat(String(wallet?.balance || '0.0'))
                    let blocked_margin_balance = parseFloat(String(wallet?.blocked_margin || '0.0'))
                    let today = moment()
                    const next_monday = today.clone().day(8).startOf('day');
                    let bf_created_at = bfcf_for === 'ROLLOVER' || bfcf_for === 'GENERATE_BILL_CLOSED' ? moment().format("YYYY-MM-DD HH:mm:ss.SSSZ") : next_monday.format("YYYY-MM-DD HH:mm:ss.SSSZ");

                    let user: any = null;

                    if (mode === 'PRO') {
                        user = await ProUsers.findOne({ where: { user_id }, raw: true })
                        user_id = user?.id
                    } else {
                        user = await Users.findOne({ where: { id: user_id }, raw: true })
                    }

                    if (!user) {
                        await Handler.createOrderRejectionLog(user_id, null, instrument_token, order_mode, order_type, lot, quantity, null, `user not found.`, ip_address, device, mode)
                        throw Error('user not found!')
                    }

                    let segment: any = await TokenToUse.findOne({ where: { instrument_token }, raw: true })

                    // let find_short_selling = null
                    // if (mode === 'PRO') {
                    //     find_short_selling = await ProOtherDetails.findOne({ where: { user_id, market_access_id: segment?.market_access_id }, raw: true })
                    // } else {
                    //     find_short_selling = await OtherDetails.findOne({ where: { user_id, market_access_id: segment?.market_access_id }, raw: true })
                    // }

                    // if (!find_short_selling) {
                    //     throw Error('other details not found!')
                    // }

                    // let allowed_quantity_trading = find_short_selling?.allowed_quantity_trading

                    // if (allowed_quantity_trading) {
                    //     let calculate: any = parseInt(quantity) / segment.lot_size;
                    //     lot = calculate?.toFixed(2)
                    // } else {
                    //     if (lot) {
                    //         let calculate: any = lot * segment.lot_size;
                    //         quantity = parseInt(calculate)
                    //     }
                    // }

                    const market: any = await MarketAccess.findOne({ where: { id: segment.market_access_id }, raw: true })
                    console.log(market.name, 'market.name')

                    let find_brokerage: any = null;
                    if (mode === 'PRO') {
                        find_brokerage = await ProBrokerageDetails.findOne({ where: { user_id, exchange: market.name }, raw: true })
                    } else {
                        find_brokerage = await BrokerageDetails.findOne({ where: { user_id, exchange: market.name }, raw: true })
                    }


                    const brokerage_type = (find_brokerage?.brokerage_type || '').toUpperCase();
                    const intraday_comm = find_brokerage ? parseFloat(find_brokerage.intraday_comm || '0') : 0;

                    const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number) => {
                        if (!brokerage || !brokerage_type || orderQty <= 0) {
                            return 0;
                        }

                        let amount = 0;
                        if (brokerage_type === 'PERCENT') {
                            amount = (intraday_comm / 100) * tradePrice * orderQty;
                        } else if (brokerage_type === 'LOT') {
                            const lotSize = Number(segment?.lot_size) || 1;
                            const lots = orderQty / lotSize;
                            amount = intraday_comm * lots;
                        } else if (brokerage_type === 'FIX') {
                            amount = intraday_comm;
                        }

                        if (amount <= 0) {
                            return 0;
                        }

                        return await roundUp(amount);
                    };

                    const lotSize = Number(segment?.lot_size) || 1;
                    const toLot = (qty: number) => Number((qty / lotSize).toFixed(4));

                    const getPositionCreatedAtCondition = () => {
                        const startOfDay = moment(next_monday).startOf('day').toDate();
                        const endOfDay = moment(next_monday).endOf('day').toDate();

                        return { [Op.between]: [startOfDay, endOfDay] }
                    }

                    const normalBuy = async (quantity: number) => {

                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'LONG';

                        if (bfcf_for == 'ROLLOVER' || bfcf_for == 'GENERATE_BILL_CLOSED') {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        } else {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getPositionCreatedAtCondition() }, transaction });
                        }

                        const existingBuyAmount = Number(position?.buy_amount || 0);
                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const orderCostRaw = await roundUp((live_price * quantity) + orderBrokerage);
                        const orderCost = Number(orderCostRaw);
                        const base_price = Number(roundUp(live_price * quantity));
                        const totalBuyAmountRaw = await roundUp(existingBuyAmount + orderCost);
                        const totalBuyAmount = Number(totalBuyAmountRaw);
                        const totalQty = (position?.total_quantity || 0) + quantity;
                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                script_name: segment.name,
                                device,
                                market_id: market?.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_status,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });

                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const buyAverage = Number((totalBuyAmount / totalQty).toFixed(2));

                        if (!position) {

                            await PositionReport.create({
                                user_id,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(orderLot.toFixed(4)),
                                available_lot: Number(orderLot.toFixed(4)),
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                client_name: user?.username,
                                segment: market.name,
                                instrument_token,
                                total_quantity: quantity,
                                available_quantity: quantity,
                                buy_average: buyAverage,
                                sell_average: 0,
                                buy_amount: totalBuyAmount,
                                sell_amount: 0,
                                buy_quantity: quantity,
                                sell_quantity: 0,
                                profit: 0,
                                loss: 0,
                                bea: 0,
                                mtm: 0,
                                ip_address,
                                status: 'OPEN',
                                position_type,
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                            }, { ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });

                        } else if (position.status?.toUpperCase() === 'CLOSED') {

                            await PositionReport.update({
                                user_id,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(orderLot.toFixed(4)),
                                available_lot: Number(orderLot.toFixed(4)),
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                client_name: user?.username,
                                segment: market.name,
                                instrument_token,
                                total_quantity: position.total_quantity + quantity,
                                available_quantity: position.available_quantity + quantity,
                                buy_average: buyAverage,
                                buy_amount: totalBuyAmount,
                                buy_quantity: position.buy_quantity + quantity,
                                status: 'OPEN',
                                position_type,
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                            }, { where: { id: position.id }, ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });

                        } else {

                            const total_available_quantity = position.available_quantity + quantity;
                            const total_quantity = position.total_quantity + quantity;
                            const total_lot = Number(position?.total_lot || 0) + Number(orderLot);
                            const available_lot = Number(position?.available_lot || 0) + Number(orderLot);
                            const buy_quantity = position.buy_quantity + quantity;

                            await PositionReport.update({
                                total_quantity,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(total_lot.toFixed(4)),
                                available_lot: Number(available_lot.toFixed(4)),
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                available_quantity: total_available_quantity,
                                buy_average: buyAverage,
                                buy_amount: totalBuyAmount,
                                buy_quantity,
                                close_date: null,
                                position_type,
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                            }, { where: { id: position.id }, ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });
                        }

                        wallet_balance -= orderCost;
                        await UserWallet.update({ balance: Number(wallet_balance.toFixed(2)) }, { where: { user_id }, transaction });
                        await UserWalletHistory.create({ user_id, amount: Number(orderCost.toFixed(2)), transaction_type: 'DEBIT', description: `Buy ${segment?.segment} Stock.` }, { transaction });

                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    }

                    const normalSell = async (quantity: number) => {

                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'LONG';

                        if (bfcf_for == 'ROLLOVER' || bfcf_for == 'GENERATE_BILL_CLOSED') {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        } else {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getPositionCreatedAtCondition() }, transaction });
                        }

                        if (!position || position.status?.toUpperCase() === 'CLOSED') {
                            return { status: false, message: 'No open position available for SELL!' };
                        }

                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const sellProceedsRaw = await roundUp((live_price * quantity) - orderBrokerage);
                        const sellProceeds = Number(sellProceedsRaw);
                        const base_price = Number(roundUp(live_price * quantity));
                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                device,
                                script_name: segment?.name,
                                market_id: market.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                order_status,
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { transaction });
                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const sell_quantity = position.sell_quantity + quantity;
                        const sell_amount = Number(position.sell_amount || 0) + sellProceeds;
                        const sell_average = Number((sell_amount / sell_quantity).toFixed(2));
                        const mtm = Number((sell_amount - Number(position.buy_amount || 0)).toFixed(2));

                        let profit = Number(position.profit || 0);
                        let loss = Number(position.loss || 0);

                        if (mtm > 0) {
                            profit += mtm;
                        } else {
                            loss += Math.abs(mtm);
                        }

                        const available_quantity = position.available_quantity - quantity;
                        let status = position.status;

                        if (available_quantity <= 0) {
                            status = 'CLOSED';
                        }

                        wallet_balance += sellProceeds;

                        await UserWallet.update({ balance: Number(wallet_balance.toFixed(2)) }, { where: { user_id }, transaction });
                        await UserWalletHistory.create({ user_id, amount: Number(sellProceeds.toFixed(2)), transaction_type: 'CREDIT', description: `Sell ${segment?.segment} Stock.` }, { transaction });

                        const available_lot = Number(((Number(position?.available_lot ?? 0)) - Number(orderLot)).toFixed(4));

                        await PositionReport.update({
                            available_lot,
                            mode,
                            available_quantity,
                            sell_average: Number(sell_average.toFixed(2)),
                            sell_amount: Number(sell_amount.toFixed(2)),
                            sell_quantity,
                            profit: Number(profit.toFixed(2)),
                            loss: Number(loss.toFixed(2)),
                            mtm: Number(mtm.toFixed(2)),
                            status,
                            position_type,
                            order_status,
                            close_date: status === 'CLOSED' ? moment().format('YYYY-MM-DD') : null
                        }, { where: { user_id, instrument_token }, transaction });

                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    }

                    const shortSell = async (quantity: number) => {
                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'SHORT';

                        if (bfcf_for == 'ROLLOVER' || bfcf_for == 'GENERATE_BILL_CLOSED') {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                        } else {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getPositionCreatedAtCondition() }, transaction });
                        }

                        const starting_wallet_balance = Number(wallet_balance.toFixed(2));
                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const grossProceedsRaw = await roundUp(live_price * quantity);
                        const grossProceeds = Number(grossProceedsRaw);
                        const sellProceedsRaw = await roundUp(grossProceeds - orderBrokerage);
                        const base_price = Number(roundUp(live_price * quantity));
                        const sellProceeds = Number(sellProceedsRaw);
                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                script_name: segment.name,
                                device,
                                market_id: market?.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });

                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const existingBuyQty = Number(position?.buy_quantity || 0);
                        const existingSellQty = Number(position?.sell_quantity || 0);
                        const isNetLong = position ? existingBuyQty >= existingSellQty : false;
                        const isFreshShort = !position || position.status?.toUpperCase() === 'CLOSED' || isNetLong || Number(position?.available_quantity || 0) <= 0;

                        let prevShortQty = 0;
                        let prevSellAverage = 0;
                        let prevNetShortValue = 0;
                        let prevBlockedGross = Number(position?.blocked_margin || 0);
                        let prevCumulativeSellAmount = 0;
                        let prevTotalSellQty = 0;

                        if (!isFreshShort && position) {
                            prevShortQty = Number(position?.available_quantity || 0);
                            prevSellAverage = Number(position?.sell_average || 0);
                            prevBlockedGross = Number(position?.blocked_margin || 0);
                            prevNetShortValue = Math.abs(Number(position?.bea ?? (prevShortQty * prevSellAverage)));
                            prevCumulativeSellAmount = Number(position?.sell_amount || 0);
                            prevTotalSellQty = Number(position?.sell_quantity || 0);
                        }

                        const newShortQty = prevShortQty + quantity;
                        const newCumulativeSellAmount = Number((prevCumulativeSellAmount + sellProceeds).toFixed(2));
                        const totalSellQtyAfter = prevTotalSellQty + quantity;
                        const totalSellQty = (Number(position?.sell_quantity || 0) + quantity);
                        const newNetShortValue = prevNetShortValue + sellProceeds;
                        const sell_amount = (position?.sell_amount || 0) + sellProceeds;
                        const overallSellAverage = totalSellQtyAfter > 0 ? Number((newCumulativeSellAmount / totalSellQtyAfter).toFixed(2)) : Number(position?.sell_average || 0);

                        const updatedAvailableQty = newShortQty;
                        const updatedAvailableLot = Number((newShortQty / lotSize).toFixed(4));
                        const updatedTotalLot = Number(((isFreshShort ? 0 : Number(position?.total_lot || 0)) + orderLot).toFixed(4));
                        const updatedTotalQuantity = isFreshShort ? quantity : Number((position?.total_quantity || 0) + quantity);

                        const marginToBlock = grossProceeds;
                        const newBlockedGross = prevBlockedGross + marginToBlock;
                        blocked_margin_balance += marginToBlock;
                        wallet_balance += sellProceeds;

                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(sellProceeds.toFixed(2)),
                            transaction_type: 'CREDIT',
                            description: `Short sell credit ${segment?.segment} Stock.`
                        }, { transaction });

                        if (!position) {
                            await PositionReport.create({
                                user_id,
                                starting_wallet_balance,
                                script_name: segment?.name,
                                symbol: segment?.tradingsymbol,
                                total_lot: Number(orderLot.toFixed(4)),
                                available_lot: updatedAvailableLot,
                                mode,
                                market_id: segment?.market_access_id,
                                expiry: segment?.expiry,
                                lot_size: segment?.lot_size,
                                client_name: user?.username,
                                segment: market.name,
                                instrument_token,
                                total_quantity: updatedTotalQuantity,
                                available_quantity: updatedAvailableQty,
                                buy_average: 0,
                                sell_average: overallSellAverage,
                                buy_amount: 0,
                                sell_amount: sell_amount,
                                buy_quantity: 0,
                                sell_quantity: totalSellQty,
                                profit: 0,
                                loss: 0,
                                bea: -Number(newNetShortValue.toFixed(2)),
                                blocked_margin: Number(newBlockedGross.toFixed(2)),
                                mtm: 0,
                                ip_address,
                                status: 'OPEN',
                                position_type,
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                            }, { ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });
                        } else if (isFreshShort) {
                            await PositionReport.update({
                                total_quantity: updatedTotalQuantity,
                                available_quantity: updatedAvailableQty,
                                total_lot: updatedTotalLot,
                                available_lot: updatedAvailableLot,
                                sell_average: overallSellAverage,
                                sell_amount: sell_amount,
                                sell_quantity: totalSellQty,
                                buy_average: Number(position?.buy_average || 0),
                                buy_amount: Number(position?.buy_amount || 0),
                                buy_quantity: Number(position?.buy_quantity || 0),
                                profit: Number(position?.profit || 0),
                                loss: Number(position?.loss || 0),
                                bea: -Number(newNetShortValue.toFixed(2)),
                                blocked_margin: Number(newBlockedGross.toFixed(2)),
                                mtm: Number(position?.mtm || 0),
                                starting_wallet_balance,
                                status: 'OPEN',
                                close_date: null,
                                position_type,
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                            }, { where: { id: position.id }, ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });
                        } else {
                            await PositionReport.update({
                                total_quantity: updatedTotalQuantity,
                                available_quantity: updatedAvailableQty,
                                total_lot: updatedTotalLot,
                                available_lot: updatedAvailableLot,
                                sell_average: overallSellAverage,
                                sell_amount: sell_amount,
                                sell_quantity: totalSellQty,
                                bea: -Number(newNetShortValue.toFixed(2)),
                                blocked_margin: Number(newBlockedGross.toFixed(2)),
                                status: 'OPEN',
                                position_type,
                                close_date: null,
                                order_status: order_status,
                                ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && {
                                    createdAt: bf_created_at,
                                    updatedAt: bf_created_at,
                                }),
                            }, { where: { id: position.id }, ...(bfcf_for != 'ROLLOVER' && bfcf_for != 'GENERATE_BILL_CLOSED' && { silent: true }), transaction });
                        }

                        await UserWallet.update({ balance: Number(wallet_balance.toFixed(2)), blocked_margin: Number(blocked_margin_balance.toFixed(2)) }, { where: { user_id }, transaction });
                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(marginToBlock.toFixed(2)),
                            transaction_type: 'BLOCK',
                            description: `Blocked margin for short sell ${segment?.segment} Stock.`
                        }, { transaction });

                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    };

                    const shortBuy = async (quantity: number) => {

                        let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });
                        let position_type = 'SHORT';

                        if (!position) {
                            if (bfcf_for == 'ROLLOVER' || bfcf_for == 'GENERATE_BILL_CLOSED') {
                                position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition() }, transaction });
                            } else {
                                position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getPositionCreatedAtCondition() }, transaction });
                            }
                        }

                        if (!position || position.status?.toUpperCase() === 'CLOSED') {
                            return { status: false, message: 'No open short position available for BUY!' };
                        }

                        const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                        const orderLot = toLot(quantity);
                        const buyCostRaw = await roundUp((live_price * quantity) + orderBrokerage);
                        const buyCost = Number(buyCostRaw);
                        const base_price = Number(roundUp(live_price * quantity));
                        const execute_time = await moment().format('YYYY-MM-DD HH:mm:ss');

                        if (order_mode === 'MARKET') {
                            const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                            let net_price = await Handler.calculateNetPrice(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)
                            let net_amount = await Handler.calculateNetAmount(order_type?.toUpperCase(), live_price, quantity, orderBrokerage)

                            const create_order_history = await Order.create({
                                user_id,
                                lot: orderLot,
                                lot_size: segment.lot_size,
                                strike: segment.strike,
                                symbol: segment.tradingsymbol,
                                base_price,
                                net_amount,
                                execute_time,
                                ip_address,
                                mode,
                                device,
                                script_name: segment?.name,
                                market_id: market.id,
                                instrument_token,
                                price: live_price,
                                net_price,
                                quantity,
                                order_type,
                                order_mode,
                                order_status,
                                brokerage: orderBrokerage,
                                status: 'EXECUTED',
                                description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                            }, { transaction });

                            const brokerRows = order_client_brokers?.map((el: any) => ({ ...el, order_id: create_order_history.id, mode })) || [];
                            if (brokerRows.length) {
                                await ClientBrokerDetails.bulkCreate(brokerRows, { transaction });
                            }
                        }

                        const openShortQty = Number(position.available_quantity || 0);
                        if (openShortQty <= 0) {
                            return { status: false, message: 'No open short quantity available to cover!' };
                        }

                        const prevSellAverage = openShortQty > 0 ? Number(position.sell_average || 0) : 0;
                        const grossOpenShortValue = Number(position.blocked_margin || 0);
                        const netOpenShortValue = Math.abs(Number(position.bea ?? (openShortQty * prevSellAverage)));
                        const grossEntryValuePerUnit = openShortQty > 0 ? (grossOpenShortValue / openShortQty) : prevSellAverage;
                        const netEntryValuePerUnit = openShortQty > 0 ? (netOpenShortValue / openShortQty) : prevSellAverage;
                        const tradePnL = (netEntryValuePerUnit * quantity) - buyCost;

                        let profit = Number(position.profit || 0);
                        let loss = Number(position.loss || 0);

                        if (tradePnL >= 0) {
                            profit += tradePnL;
                        } else {
                            loss += Math.abs(tradePnL);
                        }

                        const remainingShortQty = Math.max(openShortQty - quantity, 0);
                        const remainingNetShortValue = Math.max(Number((netOpenShortValue - netEntryValuePerUnit * quantity).toFixed(2)), 0);
                        const remainingGrossShortValue = Math.max(Number((grossOpenShortValue - grossEntryValuePerUnit * quantity).toFixed(2)), 0);
                        const newBea = remainingShortQty > 0 ? -Number(remainingNetShortValue.toFixed(2)) : 0;

                        const prevCoverQty = Number(position.buy_quantity || 0);
                        const prevCumulativeCover = Number(position.buy_amount || 0);
                        const totalCoverQty = prevCoverQty + quantity;
                        const cumulativeCoverAmount = Number((prevCumulativeCover + buyCost).toFixed(2));
                        const buyAverageCover = totalCoverQty > 0 ? Number((cumulativeCoverAmount / totalCoverQty).toFixed(2)) : 0;

                        const cumulativeShortValue = Number(position.sell_amount || 0);
                        const totalSellQtyRecorded = Number(position.sell_quantity || 0);
                        const overallSellAverage = totalSellQtyRecorded > 0 ? Number((cumulativeShortValue / totalSellQtyRecorded).toFixed(2)) : Number(position.sell_average || 0);

                        const available_quantity = remainingShortQty;
                        const available_lot = Number((remainingShortQty / lotSize).toFixed(4));
                        const status = available_quantity <= 0 ? 'CLOSED' : position.status;
                        const closedMtm = Number((cumulativeShortValue - cumulativeCoverAmount).toFixed(2));
                        const mtm = status === 'CLOSED' ? closedMtm : Number((profit - loss).toFixed(2));

                        const marginToRelease = Math.min(grossEntryValuePerUnit * quantity, blocked_margin_balance);
                        blocked_margin_balance = Math.max(blocked_margin_balance - marginToRelease, 0);

                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(marginToRelease.toFixed(2)),
                            transaction_type: 'UNBLOCK',
                            description: `Released margin for short buy ${segment?.segment} Stock.`
                        }, { transaction });

                        let walletUpdatePayload: any = { blocked_margin: Number(blocked_margin_balance.toFixed(2)) };

                        wallet_balance -= buyCost;
                        walletUpdatePayload.balance = Number(wallet_balance.toFixed(2));
                        await UserWalletHistory.create({
                            user_id,
                            amount: Number(buyCost.toFixed(2)),
                            transaction_type: 'DEBIT',
                            description: `Short buy ${segment?.segment} Stock.`
                        }, { transaction });

                        await UserWallet.update(walletUpdatePayload, { where: { user_id }, transaction });

                        await PositionReport.update({
                            available_lot,
                            mode,
                            available_quantity,
                            buy_average: buyAverageCover,
                            buy_amount: cumulativeCoverAmount,
                            buy_quantity: totalCoverQty,
                            sell_average: overallSellAverage,
                            blocked_margin: Number(remainingGrossShortValue.toFixed(2)),
                            bea: newBea,
                            profit: Number(profit.toFixed(2)),
                            loss: Number(loss.toFixed(2)),
                            mtm: Number(mtm.toFixed(2)),
                            status,
                            position_type,
                            order_status,
                            close_date: status === 'CLOSED' ? moment().format('YYYY-MM-DD') : null
                        }, { where: { user_id, instrument_token }, transaction });


                        if (orderBrokerage >= 1) {
                            const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                        }

                        return { status: true };
                    };

                    let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction, });

                    if (!position) {

                        if (bfcf_for === 'ROLLOVER') {
                            position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition(), }, transaction });
                        } else {
                            // position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await getTodayCondition(), }, transaction });
                        }

                    }

                    await connection.del(`calculate_profit_loss:${user_id}`);

                    if (order_type === 'BUY') {

                        if (position?.sell_quantity > position?.buy_quantity) {

                            if (quantity <= position?.available_quantity) {
                                // ✅ Only cover short positions
                                const cover_short = await shortBuy(quantity);
                                if (!cover_short.status) throw new Error(cover_short.message);
                                // After this, no new buy position created
                            } else {
                                // ✅ Cover all shorts first
                                const cover_short = await shortBuy(position?.available_quantity);
                                if (!cover_short.status) throw new Error(cover_short.message);

                                // ✅ Remaining qty becomes fresh buy
                                const extra_buy_qty = quantity - position?.available_quantity;
                                const new_buy: any = await normalBuy(extra_buy_qty);
                                if (!new_buy.status) throw new Error(new_buy.message);
                            }
                        } else {
                            // ✅ No short position, directly buy full qty
                            const buy_order: any = await normalBuy(quantity);
                            if (!buy_order.status) throw new Error(buy_order.message);
                        }
                    }

                    if (order_type === 'SELL') {

                        if (position?.sell_quantity < position?.buy_quantity) {
                            //normal sell order
                            console.log('position not closed ----------?', quantity, position?.available_quantity, quantity <= position?.available_quantity)

                            if (quantity <= position?.available_quantity) {
                                // You have enough to sell
                                console.log('condition', 123)
                                const sell_quantity = await normalSell(quantity); // ✅ Sell 75 only
                                if (!sell_quantity.status) throw new Error(sell_quantity.message);

                            } else {
                                // You’re selling more than you have
                                const sell_existing = await normalSell(position?.available_quantity); // ✅ sell 175
                                if (!sell_existing.status) throw new Error(sell_existing.message);
                                console.log('position closed ----------?', quantity)

                                const extra_sell_qty = quantity - position?.available_quantity; // ✅ 25
                                console.log(extra_sell_qty, 'extra_sell_qty--------->')

                                const new_short_sell: any = await shortSell(extra_sell_qty);
                                if (!new_short_sell.status) throw new Error(new_short_sell.message);
                            }

                        } else {
                            // No stock, selling all as short
                            const buy_sell_quantity: any = await shortSell(quantity);
                            if (!buy_sell_quantity.status) throw new Error(buy_sell_quantity.message);
                        }

                    }

                    await connection.set(`calculate_profit_loss:${user_id}`, "PNL");
                    profitLossQueue.add('profit_loss', { user_id, mode, ip_address, info })

                    await transaction.commit()
                    return
                } catch (error) {
                    console.log('Error In Queue :- ', error)
                    if (transaction && !transaction?.finished) {
                        try { await transaction.rollback(); } catch { }
                    }
                    throw error;
                }

            },
            {
                connection,
                concurrency: 5,
                prefix: '{bfcf_bull}',
            }
        );

        bfcf_worker.on('active', (job) => {
            console.log(`Job ${job.id} started processing...`);
        });

        bfcf_worker.on('completed', (job) => {
            console.log(`🎉 Job ${job.id} completed`);
        });

        bfcf_worker.on('failed', (job, err) => {
            if (job) {
                console.error(`Job ${job.id} failed:`, err.stack || err.message);
            } else {
                console.error(`A job failed:`, err.stack || err.message);
            }
        });

        bfcf_worker.on('error', (err) => {
            console.error('bfcf_worker error:', err);
        });


        const check_pending_order = new Worker(
            'check_pending_order',
            async (job: any) => {
                return new Promise<void>(async (resolve, reject) => {
                    try {
                        let { current_price, order_id, info, lot, ip_address, mode, brokerage = true, user_id, is_manualy = false, manual_trade_id = null, generated_order_id, device, instrument_token, quantity, order_mode, order_type, limit_price } = job.data;
                        console.log('job arrived...');
                        console.log('current_price...', current_price);

                        let executed = false;
                        let is_down_order = limit_price <= current_price;
                        let is_up_order = limit_price > current_price;

                        const find_script: any = await TokenToUse.findOne({ where: { instrument_token }, raw: true })

                        if (!find_script) {
                            executed = true;
                        }

                        if (is_manualy) {
                            let job_history: any = { user_id, manual_trade_id, job_name: 'check_pending_order', job_id: job.id, generated_order_id, instrument_token, order_type, order_mode }
                            let create_job_history = await ManualTradeJobHistory.create(job_history)
                        } else {
                            let job_history: any = { user_id, job_name: 'check_pending_order', job_id: job.id, generated_order_id, instrument_token, order_type, order_mode }
                            let create_job_history = await JobHistory.create(job_history)
                        }

                        const messageHandler = async (channel: string, message: string) => {
                            console.log('sockets------------------>')

                            const forceComplete = await redis.get(`force_complete_pending_order:${job.id}`);
                            const allCompleted = await redis.get(`force_complete_pending_order:market_id${find_script?.market_access_id}`);
                            const all_order_cancel_by_cron = await redis.get(`force_complete_pending_order:all_order_cancel_by_cron`);
                            // const allCompleted = await redis.get(`force_complete_pending_order:cancel_all_pending_orders`);

                            if (forceComplete || allCompleted || all_order_cancel_by_cron) {
                                console.log(`Job ${job.id} was removed from Redis → cancelling`);
                                console.log("Yes, the job is alive (being processed).");
                                executed = true;
                                sub.off("message", messageHandler);
                                await redis.del(`force_complete_pending_order:${job.id}`);

                                check_pending_order.on('completed', (job) => {

                                    console.log(`🎉 Job ${job.id} completed`);
                                });
                                resolve();
                                return { forced: true };
                            }

                            if (executed) {
                                sub.off("message", messageHandler);
                                resolve();
                                return;
                            };

                            if (channel !== 'stock_updates') return;

                            try {
                                const tick = JSON.parse(message);
                                console.log("Parsed tick:", tick.last_price, tick.instrument_token);

                                if (tick.instrument_token != instrument_token) return;
                                const price = parseFloat(tick.last_price);

                                if (is_up_order) {
                                    if (price >= limit_price && !executed) {
                                        executed = true;
                                        console.log(`✅ Limit price reached for Job ${job.id}. Executing order...`);

                                        setTimeout(async () => {
                                            await orderQueue.add("default", { info, order_id, lot, brokerage, ip_address, mode, device, user_id, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price });
                                            sub.off("message", messageHandler); // remove listener
                                            console.log(`🎉 Job ${job.id} executed after 1s delay`);
                                        }, 1000);

                                        resolve();
                                    }
                                }

                                if (is_down_order) {
                                    if (price <= limit_price && !executed) {
                                        executed = true;
                                        console.log(`✅ Limit price reached for Job ${job.id}. Executing order...`);

                                        setTimeout(async () => {
                                            await orderQueue.add("default", { info, order_id, lot, brokerage, ip_address, mode, device, user_id, instrument_token, live_price: price, quantity, order_type: order_type?.toUpperCase(), order_mode: order_mode?.toUpperCase(), limit_price });
                                            sub.off("message", messageHandler); // remove listener
                                            console.log(`🎉 Job ${job.id} executed after 1s delay`);
                                        }, 1000);

                                        resolve();
                                    }
                                }

                            } catch (e) {
                                console.error("❌ Failed to parse message:", e);
                                throw new Error('Order Not Exicuted!');
                            }
                        };

                        sub.on("message", messageHandler);

                    } catch (err) {
                        console.error('Error in check_pending_order job:', err);
                        reject(err);
                    }
                });
            },
            { connection, lockDuration: 2000, concurrency: 5 }
        );

        check_pending_order.on('active', (job) => {
            console.log(`Job ${job.id} started processing...`);
        });

        check_pending_order.on('failed', (job, err) => {
            if (job) {
                console.error(`Job ${job.id} failed:`, err.stack || err.message);
            } else {
                console.error(`A job failed:`, err.stack || err.message);
            }
        });

        check_pending_order.on('error', (err) => {
            console.error('Worker error:', err);
        });


        // const profit_loss = new Worker(
        //     "profit_loss",
        //     async (job) => {
        //         const { user_id, mode, ip_address, info } = job.data;
        //         const PROFIT_THRESHOLD = 12345678;

        //         console.log('pnl job.......', job.id)
        //         let user = null

        //         if (mode == 'PRO') {
        //             user = await ProUsers.findOne({ where: { user_id }, raw: true })
        //         } else {
        //             user = await Users.findOne({ where: { id: user_id }, raw: true })
        //         }

        //         if (!user) {
        //             throw Error('User not found!')
        //         }

        //         // 1️⃣ Fetch all OPEN positions once
        //         const positions = await PositionReport.findAll({ where: { user_id, status: "OPEN" }, raw: true });
        //         const find_all_market = await MarketAccess.findAll({ raw: true })
        //         const find_user_setting: any = await UserSetting.findOne({ where: { user_id }, raw: true })
        //         const find_user_wallet_balance: any = await UserWallet.findOne({ where: { user_id }, raw: true })
        //         const position_ids = await positions?.map((el) => el?.id) || []

        //         if (!positions.length) return console.log(`No open positions for user ${user_id}`);

        //         const getBrokerage = (market_name: string, quantity: number, live_price: number, lot_size: number) => {
        //             const find_brokerage: any = find_brokerages.find((el: any) => el.exchange == market_name);

        //             // Calculate brokerage for this position
        //             const brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;
        //             const intraday_comm = parseFloat(find_brokerage.intraday_comm);

        //             // const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number) => {
        //             if (!brokerage_type || quantity <= 0) {
        //                 return 0;
        //             }

        //             let brokerage_value = 0;

        //             if (brokerage_type === 'PERCENT') {

        //                 brokerage_value = (intraday_comm / 100) * live_price * quantity;

        //             } else if (brokerage_type === 'LOT') {

        //                 const lotSize = Number(lot_size) || 1;
        //                 const lots = quantity / lotSize;
        //                 brokerage_value = intraday_comm * lots;

        //             } else if (brokerage_type === 'FIX') {

        //                 brokerage_value = intraday_comm;

        //             }

        //             if (brokerage_value <= 0) {
        //                 brokerage_value = 0
        //             }

        //             return brokerage_value
        //         }

        //         let total_invest_price = 0;
        //         for (let index = 0; index < positions.length; index++) {
        //             const element = positions[index];

        //             if (element.buy_quantity > element.sell_quantity) {
        //                 total_invest_price += element.buy_average * element.available_quantity
        //             } else {
        //                 total_invest_price += element.sell_average * element.available_quantity
        //             }

        //         }

        //         let find_brokerages: any = null;
        //         if (mode === 'PRO') {
        //             find_brokerages = await ProBrokerageDetails.findAll({ where: { user_id }, raw: true })
        //         } else {
        //             find_brokerages = await BrokerageDetails.findAll({ where: { user_id }, raw: true })
        //         }

        //         let final_close_profit: any = 0, final_close_loss = 0;

        //         if (find_user_setting.only_position_squareoff) {
        //             final_close_profit = Number(find_user_setting?.m2m_profit)
        //             final_close_loss = Number(find_user_setting?.m2m_loss)
        //         } else {
        //             final_close_profit = null
        //             final_close_loss = Number(find_user_wallet_balance?.balance) + Number(total_invest_price) || 0
        //         }


        //         const closeJob = async () => {
        //             console.log(`User ${user_id} reached profit threshold → job complete.`);
        //             await connection.del(`calculate_profit_loss:${user_id}`);
        //             redis.off("message", priceHandler);
        //             // await job.updateProgress(100); // mark as completed
        //         }

        //         // 2️⃣ Subscribe to live prices
        //         // Keep a map to store real-time P/L per instrument
        //         const positionPnLMap: Record<number, number> = {}; // key = instrument_token, value = net P/L

        //         for (let index = 0; index < positions.length; index++) {
        //             const position = positions[index];
        //             let instrument_token = position?.instrument_token

        //             let live_price: number;

        //             const redisKey = `stock:${instrument_token}`;
        //             const redisData = await redis.get(redisKey);

        //             if (!redisData) {
        //                 return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
        //             }

        //             const liveData = JSON.parse(redisData);
        //             live_price = parseFloat(liveData.last_price);
        //             console.log(live_price, 'live_pricelive_pricelive_pricelive_price')

        //             if (!live_price || live_price <= 0) {
        //                 live_price = 1
        //             }

        //             const market: any = find_all_market.find((el) => el.id == position?.market_id);
        //             const find_brokerage: any = find_brokerages.find((el: any) => el.exchange == market?.name);

        //             // Calculate brokerage for this position
        //             const brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;
        //             const intraday_comm = parseFloat(find_brokerage.intraday_comm);

        //             // const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number) => {
        //             if (!brokerage_type || position.available_quantity <= 0) {
        //                 return 0;
        //             }

        //             let brokerage_value = getBrokerage(market?.name, position?.available_quantity, live_price, position?.lot_size);

        //             let net_pnl = 0;
        //             if (position.buy_quantity >= position.sell_quantity) {
        //                 // Long
        //                 net_pnl = ((position?.sell_amount || 0) + ((live_price * position?.available_quantity) - brokerage_value)) - position?.buy_amount
        //             } else {
        //                 // Short
        //                 net_pnl = position?.sell_amount - ((position?.buy_amount || 0) + ((live_price * position?.available_quantity) + brokerage_value))
        //             }

        //             // Store/update P/L for this instrument
        //             positionPnLMap[instrument_token] = net_pnl;

        //         }

        //         // Calculate total P/L across all positions
        //         const total_profit_loss = Object.values(positionPnLMap).reduce((sum, pnl) => sum + pnl, 0);

        //         // console.log("Instrument P/L:", positionPnLMap);
        //         // console.log("Total Investment:", total_invest_price);
        //         // console.log("Final Profit:", final_close_profit);
        //         // console.log("Final Loss:", final_close_loss);
        //         // console.log("Total P/L across all positions →", total_profit_loss);
        //         console.log('BEFORE PNL --->', total_profit_loss, positionPnLMap)


        //         let request = { ip_address, info, user: { ...user, id: user_id }, body: { position_id: position_ids } }
        //         if (total_profit_loss > 0) {

        //             if (final_close_profit && final_close_profit <= total_profit_loss) {
        //                 //close all position
        //                 const closed = await closeAllPosition(request)

        //                 if (!closed?.status) {
        //                     await closeJob()
        //                     throw Error(closed?.message)
        //                 }
        //                 await closeJob()
        //             }

        //         } else {

        //             if (final_close_loss <= Math.abs(total_profit_loss)) {
        //                 //close all position
        //                 const closed = await closeAllPosition(request)

        //                 if (!closed?.status) {
        //                     await closeJob()
        //                     throw Error(closed?.message)
        //                 }
        //                 await closeJob()
        //             }

        //         }

        //         const priceHandler = async (channel: string, message: string) => {
        //             if (channel !== "stock_updates") return;

        //             const closeJob = async () => {
        //                 console.log(`User ${user_id} reached profit threshold → job complete.`);
        //                 await connection.del(`calculate_profit_loss:${user_id}`);
        //                 redis.off("message", priceHandler);
        //                 // await job.updateProgress(100); // mark as completed
        //             }

        //             const is_open_for_calculation = await connection.get(`calculate_profit_loss:${user_id}`);

        //             if (!is_open_for_calculation) {
        //                 await closeJob()
        //             }

        //             try {
        //                 const tick = JSON.parse(message);
        //                 const { instrument_token, last_price } = tick;
        //                 const live_price = parseFloat(last_price);

        //                 // Find the position for this instrument
        //                 const position = positions.find((p) => p.instrument_token == instrument_token);
        //                 if (!position) return;

        //                 const market: any = find_all_market.find((el) => el.id == position?.market_id);
        //                 const find_brokerage: any = find_brokerages.find((el: any) => el.exchange == market?.name);

        //                 // Calculate brokerage for this position
        //                 const brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;

        //                 // const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number) => {
        //                 if (!brokerage_type || position.available_quantity <= 0) {
        //                     return 0;
        //                 }

        //                 let brokerage_value = getBrokerage(market?.name, position?.available_quantity, live_price, position?.lot_size);

        //                 let net_pnl = 0;
        //                 if (position.buy_quantity >= position.sell_quantity) {
        //                     // Long
        //                     net_pnl = ((position?.sell_amount || 0) + ((live_price * position?.available_quantity) - brokerage_value)) - position?.buy_amount
        //                 } else {
        //                     // Short
        //                     net_pnl = position?.sell_amount - ((position?.buy_amount || 0) + ((live_price * position?.available_quantity) + brokerage_value))
        //                 }

        //                 // Store/update P/L for this instrument
        //                 positionPnLMap[instrument_token] = net_pnl;

        //                 // Calculate total P/L across all positions
        //                 const total_profit_loss = Object.values(positionPnLMap).reduce((sum, pnl) => sum + pnl, 0);

        //                 // console.log("Instrument P/L:", positionPnLMap);
        //                 // console.log("Total Investment:", total_invest_price);
        //                 // console.log("Final Profit:", final_close_profit);
        //                 // console.log("Final Loss:", final_close_loss);
        //                 // console.log("Total P/L across all positions →", total_profit_loss);
        //                 console.log('PNL --->', total_profit_loss, is_open_for_calculation, positionPnLMap)


        //                 let request = { ip_address, info, user: { ...user, id: user_id }, body: { position_id: position_ids } }
        //                 if (total_profit_loss > 0) {

        //                     if (final_close_profit && final_close_profit <= total_profit_loss) {
        //                         //close all position
        //                         const closed = await closeAllPosition(request)

        //                         if (!closed?.status) {
        //                             await closeJob()
        //                             throw Error(closed?.message)
        //                         }
        //                         await closeJob()
        //                     }

        //                 } else {

        //                     if (final_close_loss <= Math.abs(total_profit_loss)) {
        //                         //close all position
        //                         const closed = await closeAllPosition(request)

        //                         if (!closed?.status) {
        //                             await closeJob()
        //                             throw Error(closed?.message)
        //                         }
        //                         await closeJob()
        //                     }

        //                 }

        //                 // Optional: check if threshold reached
        //                 // if (total_profit_loss >= PROFIT_THRESHOLD) {
        //                 //     console.log(`User ${user_id} reached profit threshold → job complete.`);
        //                 //     redis.off("message", priceHandler);
        //                 //     await job.updateProgress(100); // mark as completed
        //                 // }

        //             } catch (err) {
        //                 console.error("Error updating P/L:", err);
        //             }
        //         };


        //         redis.on("message", priceHandler);
        //         await redis.subscribe("stock_updates");
        //     },
        //     {
        //         connection, // your Redis config
        //         concurrency: 5
        //     }
        // );

        const profit_loss = new Worker(
            "profit_loss",
            async (job) => {
                const { user_id, mode, ip_address, info } = job.data;
                const PROFIT_THRESHOLD = 12345678;

                console.log('pnl job.......', job.id);

                // ==================== Helper Functions ====================

                const fetchUser = async () => {
                    const UserModel = mode === 'PRO' ? ProUsers : Users;
                    const whereClause = mode === 'PRO' ? { user_id } : { id: user_id };
                    return await Users.findOne({ where: whereClause, raw: true });
                };

                const fetchBrokerages = async () => {
                    if (mode == 'PRO') {
                        return await ProBrokerageDetails.findAll({ where: { user_id }, raw: true });
                    } else {
                        return await BrokerageDetails.findAll({ where: { user_id }, raw: true });
                    }
                };

                const calculateBrokerage = (market_name: string, quantity: number, live_price: number, lot_size: number, brokerages: any[]) => {
                    const find_brokerage: any = brokerages.find((el: any) => el.exchange === market_name);
                    if (!find_brokerage) return 0;

                    const brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;
                    const intraday_comm = parseFloat(find_brokerage.intraday_comm);

                    if (!brokerage_type || quantity <= 0) return 0;

                    let brokerage_value = 0;

                    switch (brokerage_type) {
                        case 'PERCENT':
                            brokerage_value = (intraday_comm / 100) * live_price * quantity;
                            break;
                        case 'LOT':
                            const lotSize = Number(lot_size) || 1;
                            const lots = quantity / lotSize;
                            brokerage_value = intraday_comm * lots;
                            break;
                        case 'FIX':
                            brokerage_value = intraday_comm;
                            break;
                    }

                    return Math.max(0, brokerage_value);
                };

                const calculatePositionPnL = (position: any, live_price: number, brokerage_value: number) => {
                    const isLong = position.buy_quantity >= position.sell_quantity;

                    if (isLong) {
                        return ((position?.sell_amount || 0) + ((live_price * position?.available_quantity) - brokerage_value)) - position?.buy_amount;
                    } else {
                        return (position?.sell_amount - ((position?.buy_amount || 0) + ((live_price * position?.available_quantity) + brokerage_value)));
                    }
                };

                const calculateTotalInvestment = (positions: any[]) => {
                    return positions.reduce((total, position) => {
                        const isLong = position.buy_quantity > position.sell_quantity;
                        const average = isLong ? position.buy_average : position.sell_average;
                        return total + (average * position.available_quantity);
                    }, 0);
                };

                const getLivePrice = async (instrument_token: number) => {
                    const redisKey = `stock:${instrument_token}`;
                    const redisData = await connection.get(redisKey);

                    if (!redisData) {
                        throw new Error("Live Price Data Not Found!");
                    }

                    const liveData = JSON.parse(redisData);
                    const live_price = parseFloat(liveData.last_price);

                    return live_price ? live_price : 1;
                };

                const updatePnLMap = (positions: any[], markets: any[], brokerages: any[], positionPnLMap: Record<number, number>, instrument_token: number, live_price: number) => {
                    const position = positions.find((p) => p.instrument_token == instrument_token);
                    if (!position) return;

                    const market: any = markets.find((el) => el.id == position?.market_id);
                    if (!market) return;

                    const brokerage_value = calculateBrokerage(market?.name, position?.available_quantity, live_price, position?.lot_size, brokerages);
                    const net_pnl = calculatePositionPnL(position, live_price, brokerage_value);

                    positionPnLMap[instrument_token] = Number(String(net_pnl?.toFixed(2)));
                };

                const setClosePositionPnLMap = (positions: any[], positionPnLMap: Record<number, number> = {}) => {

                    for (let index = 0; index < positions.length; index++) {
                        const position = positions[index];
                        positionPnLMap[position?.instrument_token] = position.mtm;
                    }

                };

                const checkAndClosePositions = async (total_profit_loss: number, final_close_profit: number | null, final_close_loss: number, request: any, closeJobFn: () => Promise<void>, priceHandler: any = null) => {
                    let shouldClose = false;

                    if (total_profit_loss > 0) {
                        shouldClose = final_close_profit !== null && final_close_profit <= total_profit_loss;
                    } else {
                        shouldClose = final_close_loss <= Math.abs(total_profit_loss);
                    }

                    if (shouldClose) {
                        if (priceHandler) {
                            redis.off("message", priceHandler);
                        }
                        const closed = closeAllPosition(request);
                        // const closed = await closeAllPosition(request);

                        // if (!closed?.status) {
                        //     await closeJobFn();
                        //     throw new Error(closed?.message);
                        // }
                        await closeJobFn();
                    }
                };

                // ==================== Main Logic ====================

                const user = await fetchUser();
                if (!user) {
                    throw new Error('User not found!');
                }

                const positions = await PositionReport.findAll({ where: { user_id, status: "OPEN" }, raw: true });
                if (!positions.length) {
                    return console.log(`No open positions for user ${user_id}`);
                }
                const positionPnLMap: Record<number, number> = {};
                const find_close_today_position = await PositionReport.findAll({ where: { user_id, status: 'CLOSED', createdAt: await getTodayCondition() }, raw: true })
                setClosePositionPnLMap(find_close_today_position, positionPnLMap);

                const [find_all_market, find_brokerages, find_user_setting, find_user_wallet_balance] = await Promise.all([
                    MarketAccess.findAll({ raw: true }),
                    fetchBrokerages(),
                    UserSetting.findOne({ where: { user_id }, raw: true }),
                    UserWallet.findOne({ where: { user_id }, raw: true })
                ]);

                const position_ids = positions.map((el) => el?.id);
                const total_invest_price = calculateTotalInvestment(positions);

                const final_close_profit = find_user_setting?.only_position_squareoff ? Number(find_user_setting?.m2m_profit) : null;
                const final_close_loss = find_user_setting?.only_position_squareoff
                    ? Number(find_user_setting?.m2m_loss)
                    : Number(find_user_wallet_balance?.balance) + Number(total_invest_price) || 0;

                const closeJob = async () => {
                    console.log(`User ${user_id} reached profit threshold → job complete.`);
                    await connection.del(`calculate_profit_loss:${user_id}`);
                    // redis.off("message", priceHandler);
                };


                // Initialize P/L for all positions
                for (const position of positions) {
                    const live_price = await getLivePrice(position.instrument_token);
                    console.log(live_price, 'live_price (initial)');
                    updatePnLMap(positions, find_all_market, find_brokerages, positionPnLMap, position.instrument_token, live_price);
                }

                const total_profit_loss = Object.values(positionPnLMap).reduce((sum, pnl) => sum + pnl, 0);
                console.log('BEFORE PNL --->', total_profit_loss, positionPnLMap);

                const request = { ip_address, info, user: { ...user, id: user_id }, body: { position_id: position_ids } };

                // Initial check
                await checkAndClosePositions(total_profit_loss, final_close_profit, final_close_loss, request, closeJob);

                // ==================== Redis Price Handler ====================

                const priceHandler = async (channel: string, message: string) => {
                    if (channel !== "stock_updates") return;

                    const is_open_for_calculation = await connection.get(`calculate_profit_loss:${user_id}`);
                    if (!is_open_for_calculation) {
                        redis.off("message", priceHandler);
                        await closeJob();
                        return;
                    }

                    try {
                        const tick = JSON.parse(message);
                        const { instrument_token, last_price } = tick;
                        const live_price = parseFloat(last_price);

                        const position = positions.find((p) => p.instrument_token == instrument_token);
                        if (!position) return;


                        updatePnLMap(positions, find_all_market, find_brokerages, positionPnLMap, instrument_token, live_price);

                        const total_profit_loss = Object.values(positionPnLMap).reduce((sum, pnl) => sum + pnl, 0);
                        console.log(`PNL ---> for user ${user_id}`, total_profit_loss, final_close_profit, final_close_loss, positionPnLMap);

                        await checkAndClosePositions(total_profit_loss, final_close_profit, final_close_loss, request, closeJob, priceHandler);

                    } catch (err) {
                        console.error("Error updating P/L:", err);
                    }
                };

                redis.on("message", priceHandler);
                await redis.subscribe("stock_updates");
            },
            {
                connection,
                concurrency: 5
            }
        );

        profit_loss.on('completed', (job) => {
            console.log(`PNL Job ${job.id} completed...`);
        });

        profit_loss.on('active', (job) => {
            console.log(`Job ${job.id} started processing...`);
        });

        profit_loss.on('failed', (job, err) => {
            if (job) {
                console.error(`Job ${job.id} failed:`, err.stack || err.message);
            } else {
                console.error(`A job failed:`, err.stack || err.message);
            }
        });

        profit_loss.on('error', (err) => {
            console.error('Worker error:', err);
        });

    } catch (err) {
        console.error('Worker initialization error:', err);
        process.exit(1);
    }
})();

async function clearAllss() {
    await connection.flushall();
    console.log("✅ All Redis keys deleted.");
    await connection.quit();
}

async function clearAll() {
    console.log("🚨 Clearing all jobs...");

    // Remove all jobs (waiting, active, delayed, failed, completed)
    await orderQueue.drain(true); // true = also remove delayed jobs

    // Remove repeatable job definitions
    const repeatableJobs = await orderQueue.getRepeatableJobs();
    for (const r of repeatableJobs) {
        await orderQueue.removeRepeatableByKey(r.key);
        console.log(`Removed repeatable job: ${r.key}`);
    }

    console.log("✅ All jobs and repeatable jobs cleared.");
    await orderQueue.close();
    await connection.quit();
}

async function clearAlls() {
    console.log("🚨 Clearing all jobs...");

    // Remove all jobs (waiting, active, delayed, failed, completed)
    await checkPendingOrder.drain(true); // true = also remove delayed jobs

    // Remove repeatable job definitions
    const repeatableJobs = await checkPendingOrder.getRepeatableJobs();
    for (const r of repeatableJobs) {
        await checkPendingOrder.removeRepeatableByKey(r.key);
        console.log(`Removed repeatable job: ${r.key}`);
    }

    console.log("✅ All jobs and repeatable jobs cleared.");
    await checkPendingOrder.close();
    await connection.quit();
}

// clearAll();
// clearAlls();
// clearAllss();
