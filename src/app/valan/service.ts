import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import moment from "moment";
import { Valan } from "../../models/valan";
import { MarketAccess } from "../../models/marketaccess";
import { Users } from "../../models/users";
import db_config from "../../config";
import { PositionReport } from "../../models/PositionReport";
import { db } from "../../config/db";
import { UserWallet } from "../../models/user_wallet";
import { BrokerageDetails } from "../../models/brokeragedetails";
import { Order } from "../../models/order";
import { ClientBrokerDetails } from "../../models/client_broker_details";
import { BrokerDetails } from "../../models/brokerdetails";
import { UserWalletHistory } from "../../models/user_wallet_history";
import redis from "../../config/redis";
import { Op, Sequelize } from "sequelize";
import { UserLedger } from "../../models/user_ledger";
import { UserLedgerHistory } from "../../models/user_ledger_history";
import { ProBrokerageDetails } from "../../models/pro_brokerage_details";
import { ProUsers } from "../../models/pro_users";
import { cashAndDeposite } from "../../dto/jv_history";
import { CashDepositeEntry } from "../../models/cash_deposite_entry";
import { SellTransaction } from "../../models/sell_transaction";
import { BuyTransaction } from "../../models/buy_transaction";
import { ScriptWiseBill } from "../../models/script_wise_bill";
import { UplineBill } from "../../models/upline_bill";
import { CashDepositeEntryReplica } from "../../models/cash_deposite_entry_replica";
import { BfCfQueue, BfCfQueueEvents, BfCfQueueEventsReady } from "../../queue/orderQueue";
import { UserBrokerDetails } from "../../models/UserBrokerDetails";
import { ValanFinalUserEntry } from "../../models/valan_final_user_entry";

const roundUp = async (number: any) => {
    let no = await Handler.roundUpValue(number, 'round');
    return no
};

class ValanService {

    async createValanService(req: any) {
        try {

            const { market_id, name, start_date, end_date } = req.body

            const startDate = moment(start_date, 'YYYY-MM-DD', true);
            const endDate = moment(end_date, 'YYYY-MM-DD', true);

            if (!startDate.isValid() || !endDate.isValid()) return false;

            const diff = endDate.diff(startDate, 'days');
            if (diff !== 5) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "date difference must be 5 days and range must be from Monday to Saterday only.");
            }

            const isMonday = startDate.isoWeekday() === 1;
            const isSaturday = endDate.isoWeekday() === 6;

            if (!(isMonday && isSaturday)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "date difference must be 5 days and range must be from Monday to Saterday only.");
            }

            const find_market = await MarketAccess.findOne({ where: { id: market_id } })

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "invalid market id!")
            }

            const find_exists = await Valan.findOne({ where: { market_id, start_date, end_date } })

            if (find_exists) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "valan aleready exists!")
            }

            let obj: any = { market_id, name, ip_address: req.ip_address, start_date, end_date, created_by: req.user.id }
            await Valan.create(obj)

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Valan created!', null)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getAllValanService(req: any) {
        try {


            const valans = await Valan.findAll({
                include: [
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                order: [['createdAt', 'DESC']],
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', valans)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

     async getValanService(req: any) {
        try {

            const { page_no = 1, limit = 10 } = req.query

            const valans = await Valan.findAndCountAll({
                include: [
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                order: [['createdAt', 'DESC']],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', valans)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getExicutePositionsService(req: any) {
        try {

            const { page_no = 1, limit = 10, market_id = null } = req.query
            let where: any = {}

            if (market_id) {
                const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

                if (!find_market) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid market id!')
                }

                where.market_id = find_market.id
            }

            const orders = await PositionReport.findAndCountAll({
                where: { status: 'OPEN', ...where },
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

    async normalModeBfCfOrders(data: any, position: any, segment: any, transaction: any) {

        try {
            let { user_id, order_status, exchange, market_id, user, brokerage = true, instrument_token, device, order_client_brokers = null, live_price, quantity, order_type, ip_address, mode, lot } = data;
            let order_mode = 'MARKET';

            const market: any = await MarketAccess.findOne({ where: { id: segment?.market_access_id }, raw: true })

            if (!market) {
                return { status: false, message: "Market not found!" }
            }

            if (mode === 'PRO') {
                const user = await ProUsers.findOne({ where: { user_id }, raw: true })
                if (!user) {
                    return { status: false, message: "Pro user not found!" }
                }
                user_id = user?.id
            }

            const wallet = await UserWallet.findOne({ where: { user_id }, raw: true })
            let wallet_balance = parseFloat(String(wallet?.balance || '0.0'))
            let blocked_margin_balance = parseFloat(String(wallet?.blocked_margin || '0.0'))

            let today = moment()
            const next_monday = today.clone().day(8).startOf('day');
            let bf_created_at = next_monday.format("YYYY-MM-DD HH:mm:ss.SSSZ");

            let find_brokerage: any = null;
            if (mode === 'PRO') {
                find_brokerage = await ProBrokerageDetails.findOne({ where: { user_id, exchange }, raw: true })
            } else {
                find_brokerage = await BrokerageDetails.findOne({ where: { user_id, exchange }, raw: true })
            }
            const brokerage_type = find_brokerage?.brokerage_type?.toUpperCase() || null;
            const intraday_comm = parseFloat(find_brokerage.intraday_comm);

            const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number) => {
                if (!brokerage || !brokerage_type || orderQty <= 0) {
                    return 0;
                }

                if (brokerage) {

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
                }
                return 0
            };

            const lotSize = Number(segment?.lot_size) || 1;
            const toLot = (qty: number) => Number((qty / lotSize).toFixed(4));

            const normalBuy = async (quantity: number) => {

                let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });

                if (!position) {
                    position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await Handler.getTodayCondition() }, transaction });
                }

                const existingBuyAmount = Number(position?.buy_amount || 0);
                const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                const orderLot = toLot(quantity);
                const orderCostRaw = await roundUp((live_price * quantity) + orderBrokerage);
                const orderCost = Number(orderCostRaw);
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
                        base_price: orderCost,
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
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
                        description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                    }, { silent: true, transaction });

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
                        order_status: order_status,
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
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
                        status: 'OPEN'
                    }, { silent: true, transaction });

                } else if (position.status?.toUpperCase() === 'CLOSED') {

                    await PositionReport.update({
                        user_id,
                        script_name: segment?.name,
                        symbol: segment?.tradingsymbol,
                        total_lot: Number(orderLot.toFixed(4)),
                        available_lot: Number(orderLot.toFixed(4)),
                        order_status: order_status,
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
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
                        status: 'OPEN'
                    }, { where: { id: position.id }, silent: true, transaction });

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
                        order_status: order_status,
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
                        mode,
                        market_id: segment?.market_access_id,
                        expiry: segment?.expiry,
                        lot_size: segment?.lot_size,
                        available_quantity: total_available_quantity,
                        buy_average: buyAverage,
                        buy_amount: totalBuyAmount,
                        buy_quantity,
                        close_date: null
                    }, { where: { id: position.id }, silent: true, transaction });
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

                if (!position) {
                    position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await Handler.getTodayCondition() }, transaction });
                }

                if (!position || position.status?.toUpperCase() === 'CLOSED') {
                    return { status: false, message: 'No open position available for SELL!' };
                }

                const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                const orderLot = toLot(quantity);
                const sellProceedsRaw = await roundUp((live_price * quantity) - orderBrokerage);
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
                        net_amount,
                        base_price: sellProceeds,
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
                    close_date: status === 'CLOSED' ? moment().format('YYYY-MM-DD') : null
                }, { where: { user_id, instrument_token }, transaction });

                if (orderBrokerage >= 1) {
                    const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                }

                return { status: true };
            }

            const shortSell = async (quantity: number) => {
                let position: any = await PositionReport.findOne({ where: { user_id, instrument_token, status: 'OPEN' }, transaction });

                if (!position) {
                    position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await Handler.getTodayCondition() }, transaction });
                }

                const starting_wallet_balance = Number(wallet_balance.toFixed(2));
                const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                const orderLot = toLot(quantity);
                const grossProceedsRaw = await roundUp(live_price * quantity);
                const grossProceeds = Number(grossProceedsRaw);
                const sellProceedsRaw = await roundUp(grossProceeds - orderBrokerage);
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
                        base_price: sellProceeds,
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
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
                        description: `${order_type?.toUpperCase()} ${segment?.segment} Shares.`
                    }, { silent: true, transaction });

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
                        order_status: order_status,
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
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
                        status: 'OPEN'
                    }, { silent: true, transaction });
                } else if (isFreshShort) {
                    await PositionReport.update({
                        total_quantity: updatedTotalQuantity,
                        available_quantity: updatedAvailableQty,
                        total_lot: updatedTotalLot,
                        available_lot: updatedAvailableLot,
                        order_status: order_status,
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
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
                        close_date: null
                    }, { where: { id: position.id }, silent: true, transaction });
                } else {
                    await PositionReport.update({
                        total_quantity: updatedTotalQuantity,
                        available_quantity: updatedAvailableQty,
                        total_lot: updatedTotalLot,
                        available_lot: updatedAvailableLot,
                        order_status: order_status,
                        createdAt: bf_created_at,
                        updatedAt: bf_created_at,
                        sell_average: overallSellAverage,
                        sell_amount: sell_amount,
                        sell_quantity: totalSellQty,
                        bea: -Number(newNetShortValue.toFixed(2)),
                        blocked_margin: Number(newBlockedGross.toFixed(2)),
                        status: 'OPEN',
                        close_date: null
                    }, { where: { id: position.id }, silent: true, transaction });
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

                if (!position) {
                    position = await PositionReport.findOne({ where: { user_id, instrument_token, createdAt: await Handler.getTodayCondition() }, transaction });
                }

                if (!position || position.status?.toUpperCase() === 'CLOSED') {
                    return { status: false, message: 'No open short position available for BUY!' };
                }

                const orderBrokerage = await calculateBrokerageForOrder(quantity, live_price);
                const orderLot = toLot(quantity);
                const buyCostRaw = await roundUp((live_price * quantity) + orderBrokerage);
                const buyCost = Number(buyCostRaw);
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
                        base_price: buyCost,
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
                    close_date: status === 'CLOSED' ? moment().format('YYYY-MM-DD') : null
                }, { where: { user_id, instrument_token }, transaction });


                if (orderBrokerage >= 1) {
                    const assignBrokerage = await Handler.assignBrokerage(user_id, orderBrokerage, brokerage_type, segment?.lot_size, market.name, quantity, transaction)
                }

                return { status: true };
            };


            if (order_type === 'BUY') {

                if (position?.sell_quantity > position?.buy_quantity) {

                    if (quantity <= position?.available_quantity) {
                        const coverShort = await shortBuy(quantity);
                        if (!coverShort.status) throw new Error(coverShort.message);
                    } else {
                        const coverShort = await shortBuy(position?.available_quantity);
                        if (!coverShort.status) throw new Error(coverShort.message);

                        const extraBuyQty = quantity - position?.available_quantity;
                        const newBuy: any = await normalBuy(extraBuyQty);
                        if (!newBuy.status) throw new Error(newBuy.message);
                    }
                } else {
                    const buyOrder: any = await normalBuy(quantity);
                    if (!buyOrder.status) throw new Error(buyOrder.message);
                }
            }

            if (order_type === 'SELL') {

                if (position?.sell_quantity < position?.buy_quantity) {

                    if (quantity <= position?.available_quantity) {
                        const sellResult = await normalSell(quantity);
                        if (!sellResult.status) throw new Error(sellResult.message);
                    } else {
                        const sellExisting = await normalSell(position?.available_quantity);
                        if (!sellExisting.status) throw new Error(sellExisting.message);

                        const extraSellQty = quantity - position?.available_quantity;
                        const newShortSell: any = await shortSell(extraSellQty);
                        if (!newShortSell.status) throw new Error(newShortSell.message);
                    }

                } else {
                    const shortSellOrder: any = await shortSell(quantity);
                    if (!shortSellOrder.status) throw new Error(shortSellOrder.message);
                }

            } return { status: true }
        } catch (error: any) {
            console.error("Error:", error);
            return { status: false, message: RES_MESSAGE.EM500 }
        }
    }

    async getScriptWiseData(user_id: number, orders: any[]) {
        try {
            const formatNumber = (num: number, decimals: number = 2): string =>
                Number(num).toLocaleString("en-IN", {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                });
            const formatDate = (dateStr: string): string => {
                const d = new Date(dateStr);
                const date = d.toLocaleDateString("en-GB");
                const time = d.toLocaleTimeString("en-GB");
                return `${date}<br>${time}`;
            };
            const grouped: Record<string, any[]> = {};
            for (const o of orders) {
                const key = o.symbol;
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(o);
            }
            const result = Object.entries(grouped).map(([symbol, symbolOrders]) => {
                const scriptName = symbol;
                const buyTransactions: any[] = [];
                const sellTransactions: any[] = [];
                for (const o of symbolOrders) {
                    const transaction = {
                        type: o.order_status || "NRM",
                        lot: o.lot ? o.lot.toFixed(2) : "0.00",
                        qty: o.quantity?.toString() || "0",
                        tRate: formatNumber(Number(o.net_price)),
                        nRate: o.net_price?.toString() || "0",
                        netAmt:
                            o.order_type === "BUY"
                                ? formatNumber(Number(o.net_amount))
                                : "-" + formatNumber(Number(o.net_amount)),
                        date: formatDate(o.execute_time),
                    };
                    if (o.order_type === "BUY") buyTransactions.push(transaction);
                    else sellTransactions.push(transaction);
                }
                const calcTotals = (transactions: any[]): any => {
                    if (!transactions.length)
                        return {
                            lot: "0",
                            tRate: "0.00",
                            nRate: "0.00",
                            netAmt: "0.00",
                        };

                    const lot = transactions.reduce(
                        (a: number, b: any) => a + parseFloat(b.lot),
                        0
                    );
                    const netAmt = transactions.reduce(
                        (a: number, b: any) =>
                            a + Math.abs(parseFloat(b.netAmt.replace(/,/g, ""))),
                        0
                    );
                    const tRate =
                        transactions.reduce(
                            (a: number, b: any) =>
                                a + parseFloat(b.nRate) * parseFloat(b.lot),
                            0
                        ) / (lot || 1);

                    return {
                        lot: formatNumber(lot, 0),
                        tRate: formatNumber(tRate),
                        nRate: formatNumber(tRate),
                        netAmt: formatNumber(netAmt),
                    };
                };

                const buyTotal = calcTotals(buyTransactions);
                const sellTotal = calcTotals(sellTransactions);

                const profitLoss = formatNumber(
                    parseFloat(sellTotal.netAmt.replace(/,/g, "")) -
                    parseFloat(buyTotal.netAmt.replace(/,/g, ""))
                );

                return {
                    scriptName,
                    buyTransactions,
                    sellTransactions,
                    buyTotal,
                    sellTotal,
                    profitLoss,
                };
            });
            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                "data fetch successfully!",
                result
            );
        } catch (error: any) {
            console.error("Error:", error);
            return {
                status: false,
                message: "Error generating script wise data!",
            };
        }
    }

    // async generateBillService(req: any) {

    //     let transaction: any = await db.transaction();

    //     try {

    //         let { rate = 1, id } = req.body;

    //         const find_valan = await Valan.findOne({ where: { id }, raw: true, transaction })

    //         if (!find_valan) {
    //             return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not exists!')
    //         }

    //         // if (find_valan.is_generated) {
    //         //     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan aleready generated!')
    //         // }

    //         const startOfDay = moment(find_valan.start_date).startOf("day").toDate();
    //         const endOfDay = moment(find_valan.end_date).endOf("day").toDate();

    //         if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
    //             return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
    //         }
    //         const today = moment().startOf("day");
    //         const endDateCheck = moment(find_valan.end_date).startOf("day");

    //         // if (!today.isSame(endDateCheck)) {
    //         //     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You can generate bill only on ${find_valan.end_date} date`);
    //         // }

    //         const getValanCondition = () => {
    //             const startOfDay = moment(find_valan.start_date).startOf('day').toDate();
    //             const endOfDay = moment(find_valan.end_date).endOf('day').toDate();

    //             return { [Op.between]: [startOfDay, endOfDay] }
    //         }

    //         const clients = await Users.findAll({ where: { id: 19, account_type_id: db_config.ROLE.CLIENT }, raw: true, transaction })
    //         let market = await MarketAccess.findOne({ where: { id: find_valan.market_id }, transaction })
    //         const all_brokers = await BrokerDetails.findAll({ attributes: ['broker_id'], raw: true, transaction });
    //         let all_positions = await PositionReport.findAll({ where: { market_id: find_valan?.market_id, status: 'OPEN', createdAt: await getValanCondition() }, raw: true, transaction });

    //         await Order.update({ status: 'CANCEL' }, { where: { market_id: find_valan?.market_id, status: 'PENDING' }, transaction })
    //         await redis.set(`force_complete_pending_order:market_id${find_valan?.market_id}`, "1");

    //         for (const client of clients) {
    //             const clientPositions = all_positions.filter((el: any) => el.user_id == client.id)

    //             for (const position of clientPositions) {
    //                 const orderClientBrokers = all_brokers
    //                     .filter((el) => el.user_id == client.id)
    //                     .map((el) => ({ broker_id: el.broker_id, client_id: client.id }));

    //                 const cfOrderType = position.sell_quantity < position.buy_quantity ? 'SELL' : 'BUY';
    //                 const bfOrderType = position.sell_quantity < position.buy_quantity ? 'BUY' : 'SELL';
    //                 const availableQuantity = position.available_quantity;

    //                 let live_price: number = 0;

    //                 const RedisKey = `stock:${position?.instrument_token}`;
    //                 const RedisData = await redis.get(RedisKey);

    //                 if (!RedisData) {
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
    //                 }

    //                 const LiveData = JSON.parse(RedisData);
    //                 live_price = parseFloat(LiveData.last_price);

    //                 if (live_price <= 0) {
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Live Price!")
    //                 }

    //                 const cfData = {
    //                     order_status: 'CF',
    //                     quantity: availableQuantity,
    //                     info: req?.info,
    //                     order_client_brokers: orderClientBrokers,
    //                     user_id: client.id,
    //                     brokerage: false,
    //                     instrument_token: position.instrument_token,
    //                     device: req.info.device,
    //                     live_price: live_price,
    //                     order_type: cfOrderType,
    //                     order_mode: 'MARKET',
    //                     ip_address: req.ip_address,
    //                     mode: position.mode,
    //                     bfcf_for: 'GENERATE_BILL_CLOSED'
    //                 };
    //                 const cfOrderJob = await BfCfQueue.add('bfcf', cfData);
    //                 await BfCfQueueEventsReady;

    //                 try {
    //                     await cfOrderJob.waitUntilFinished(BfCfQueueEvents);
    //                 } catch (error: any) {
    //                     console.error('Order processing failed:', error);
    //                     const message = error?.message || 'Order processing failed';
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
    //                 }
    //                 const bfData = {
    //                     order_status: 'BF',
    //                     quantity: availableQuantity,
    //                     info: req?.info,
    //                     order_client_brokers: orderClientBrokers,
    //                     user_id: client.id,
    //                     brokerage: false,
    //                     instrument_token: position.instrument_token,
    //                     device: req.info.device,
    //                     live_price: live_price,
    //                     order_type: bfOrderType,
    //                     order_mode: 'MARKET',
    //                     ip_address: req.ip_address,
    //                     mode: position.mode,
    //                     bfcf_for: 'GENERATE_BILL_OPEN'
    //                 };
    //                 const bfOrderJob = await BfCfQueue.add('bfcf', bfData);
    //                 await BfCfQueueEventsReady;

    //                 try {
    //                     await bfOrderJob.waitUntilFinished(BfCfQueueEvents);
    //                 } catch (error: any) {
    //                     console.error('Order processing failed:', error);
    //                     const message = error?.message || 'Order processing failed';
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
    //                 }

    //             }

    //             let find_positions = await PositionReport.findAll({ attributes: ['id', 'status', 'sell_quantity', 'buy_quantity', 'buy_amount', 'sell_amount', 'profit', 'loss', 'mtm'], where: { user_id: client.id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true, transaction });
    //             let net_profit_loss = 0

    //             for (const position of find_positions) {
    //                 net_profit_loss += Number(position.mtm)
    //             }

    //             if (net_profit_loss != 0) {
    //                 const partnership = await Handler.getAllUplineUsersPartnership(client?.id)
    //                 const find_brokers = await BrokerDetails.findAll({ where: { user_id: client?.id } })

    //                 for (const partner of partnership) {
    //                     const partnerAmount = (net_profit_loss * partner.partnership) / 100;

    //                     const find_wallet = await UserWallet.findOne({ where: { user_id: partner.user_id }, transaction });
    //                     const find_ledger = await UserLedger.findOne({ where: { user_id: partner.user_id }, transaction });

    //                     if (find_wallet && find_ledger) {
    //                         const lastBill = await UplineBill.findOne({
    //                             where: { user_id: partner.user_id },
    //                             order: [['id', 'DESC']],
    //                             transaction
    //                         });

    //                         const currentBalance = lastBill ? Number(lastBill.balance) : 0;
    //                         let newBalance = currentBalance;
    //                         let debitAmount = 0;
    //                         let creditAmount = 0;
    //                         let transactionType = '';
    //                         let description = '';

    //                         if (net_profit_loss < 0) {
    //                             creditAmount = Math.abs(partnerAmount);
    //                             newBalance = currentBalance + creditAmount;
    //                             transactionType = 'CREDIT';
    //                             description = `Partnership credit for net loss - ${partner.partnership}%`;

    //                             await UserWallet.update({ balance: Number(find_wallet.balance) + creditAmount }, { where: { user_id: partner.user_id }, transaction });
    //                             await UserLedger.update({ balance: Number(find_ledger.balance) + creditAmount }, { where: { user_id: partner.user_id }, transaction });

    //                             await UserWalletHistory.create({
    //                                 user_id: partner.user_id,
    //                                 amount: creditAmount,
    //                                 transaction_type: 'CREDIT',
    //                                 description: description,
    //                                 user_mode: partner?.mode
    //                             }, { transaction });

    //                             await UserLedgerHistory.create({
    //                                 user_id: partner.user_id,
    //                                 amount: creditAmount,
    //                                 transaction_type: 'CREDIT',
    //                                 description: description,
    //                                 mode: partner?.mode
    //                             }, { transaction });

    //                         } else {
    //                             debitAmount = Math.abs(partnerAmount);
    //                             newBalance = currentBalance - debitAmount;
    //                             transactionType = 'DEBIT';
    //                             description = `Partnership debit for net profit - ${partner.partnership}%`;

    //                             await UserWallet.update({ balance: Number(find_wallet.balance) - debitAmount }, { where: { user_id: partner.user_id }, transaction });
    //                             await UserLedger.update({ balance: Number(find_ledger.balance) - debitAmount }, { where: { user_id: partner.user_id }, transaction });

    //                             await UserWalletHistory.create({
    //                                 user_id: partner.user_id,
    //                                 amount: debitAmount,
    //                                 transaction_type: 'DEBIT',
    //                                 description: description,
    //                                 user_mode: partner?.mode
    //                             }, { transaction });

    //                             await UserLedgerHistory.create({
    //                                 user_id: partner.user_id,
    //                                 amount: debitAmount,
    //                                 transaction_type: 'DEBIT',
    //                                 description: description,
    //                                 user_mode: partner?.mode
    //                             }, { transaction });
    //                         }
    //                         let upline_bill: any = {
    //                             user_id: partner.user_id,
    //                             client_id: client?.id,
    //                             tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
    //                             book_name: 'BILL',
    //                             valan_id: id,
    //                             transaction_type: transactionType,
    //                             remarks: description,
    //                             debit: debitAmount,
    //                             credit: creditAmount,
    //                             balance: newBalance,
    //                             client_pnl: net_profit_loss
    //                         }
    //                         await UplineBill.create(upline_bill, { transaction });
    //                     } else {
    //                     }
    //                 }
    //             }

    //             let all_orders = await Order.findAll({ where: { user_id: client?.id, market_id: find_valan?.market_id, createdAt: await getValanCondition() }, raw: true, transaction });
    //             const script_wise_data = await this.createScriptBillService(req, { user_id: client?.id, valan_id: id, orders: all_orders }, transaction)
    //         }

    //         //@ts-ignore
    //         await Valan.update({ is_generated: true, generated_time: moment().format('YYYY-MM-DD HH:mm:ss') }, { where: { id }, transaction });

    //         await redis.del(`force_complete_pending_order:market_id${find_valan?.market_id}`);
    //         await transaction.commit()
    //         return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', clients.length)

    //     } catch (error: any) {
    //         console.error("Error:", error);
    //         if (transaction && !transaction?.finished) {
    //             try { await transaction.rollback(); } catch { }
    //         }
    //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    //     }
    // }

    //current new in use
    // async generateBillService(req: any) {

    //     let transaction: any = await db.transaction();

    //     try {

    //         let { rate = 1, id } = req.body;

    //         const find_valan = await Valan.findOne({ where: { id }, raw: true, transaction })

    //         if (!find_valan) {
    //             return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not exists!')
    //         }

    //         const startOfDay = moment(find_valan.start_date).startOf("day").toDate();
    //         const endOfDay = moment(find_valan.end_date).endOf("day").toDate();

    //         if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
    //             return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
    //         }
    //         const today = moment().startOf("day");
    //         const endDateCheck = moment(find_valan.end_date).startOf("day");

    //         const getValanCondition = () => {
    //             const startOfDay = moment(find_valan.start_date).startOf('day').toDate();
    //             const endOfDay = moment(find_valan.end_date).endOf('day').toDate();

    //             return { [Op.between]: [startOfDay, endOfDay] }
    //         }

    //         const clients = await Users.findAll({ where: { id: 19, account_type_id: db_config.ROLE.CLIENT }, raw: true, transaction })
    //         let market = await MarketAccess.findOne({ where: { id: find_valan.market_id }, transaction })
    //         const all_brokers = await BrokerDetails.findAll({ attributes: ['broker_id'], raw: true, transaction });
    //         let all_positions = await PositionReport.findAll({ where: { market_id: find_valan?.market_id, status: 'OPEN', createdAt: await getValanCondition() }, raw: true, transaction });

    //         await Order.update({ status: 'CANCEL' }, { where: { market_id: find_valan?.market_id, status: 'PENDING' }, transaction })
    //         await redis.set(`force_complete_pending_order:market_id${find_valan?.market_id}`, "1");

    //         for (const client of clients) {
    //             const clientPositions = all_positions.filter((el: any) => el.user_id == client.id)

    //             for (const position of clientPositions) {
    //                 const orderClientBrokers = all_brokers
    //                     .filter((el) => el.user_id == client.id)
    //                     .map((el) => ({ broker_id: el.broker_id, client_id: client.id }));

    //                 const cfOrderType = position.sell_quantity < position.buy_quantity ? 'SELL' : 'BUY';
    //                 const bfOrderType = position.sell_quantity < position.buy_quantity ? 'BUY' : 'SELL';
    //                 const availableQuantity = position.available_quantity;

    //                 let live_price: number = 0;

    //                 const RedisKey = `stock:${position?.instrument_token}`;
    //                 const RedisData = await redis.get(RedisKey);

    //                 if (!RedisData) {
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
    //                 }

    //                 const LiveData = JSON.parse(RedisData);
    //                 live_price = parseFloat(LiveData.last_price);

    //                 if (live_price <= 0) {
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Live Price!")
    //                 }

    //                 const cfData = {
    //                     order_status: 'CF',
    //                     quantity: availableQuantity,
    //                     info: req?.info,
    //                     order_client_brokers: orderClientBrokers,
    //                     user_id: client.id,
    //                     brokerage: false,
    //                     instrument_token: position.instrument_token,
    //                     device: req.info.device,
    //                     live_price: live_price,
    //                     order_type: cfOrderType,
    //                     order_mode: 'MARKET',
    //                     ip_address: req.ip_address,
    //                     mode: position.mode,
    //                     bfcf_for: 'GENERATE_BILL_CLOSED'
    //                 };
    //                 const cfOrderJob = await BfCfQueue.add('bfcf', cfData);
    //                 await BfCfQueueEventsReady;

    //                 try {
    //                     await cfOrderJob.waitUntilFinished(BfCfQueueEvents);
    //                 } catch (error: any) {
    //                     console.error('Order processing failed:', error);
    //                     const message = error?.message || 'Order processing failed';
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
    //                 }
    //                 const bfData = {
    //                     order_status: 'BF',
    //                     quantity: availableQuantity,
    //                     info: req?.info,
    //                     order_client_brokers: orderClientBrokers,
    //                     user_id: client.id,
    //                     brokerage: false,
    //                     instrument_token: position.instrument_token,
    //                     device: req.info.device,
    //                     live_price: live_price,
    //                     order_type: bfOrderType,
    //                     order_mode: 'MARKET',
    //                     ip_address: req.ip_address,
    //                     mode: position.mode,
    //                     bfcf_for: 'GENERATE_BILL_OPEN'
    //                 };
    //                 const bfOrderJob = await BfCfQueue.add('bfcf', bfData);
    //                 await BfCfQueueEventsReady;

    //                 try {
    //                     await bfOrderJob.waitUntilFinished(BfCfQueueEvents);
    //                 } catch (error: any) {
    //                     console.error('Order processing failed:', error);
    //                     const message = error?.message || 'Order processing failed';
    //                     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
    //                 }

    //             }

    //             let find_positions = await PositionReport.findAll({ attributes: ['id', 'status', 'sell_quantity', 'buy_quantity', 'buy_amount', 'sell_amount', 'profit', 'loss', 'mtm'], where: { user_id: client.id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true, transaction });
    //             let net_profit_loss = 0

    //             for (const position of find_positions) {
    //                 net_profit_loss += Number(position.mtm)
    //             }

    //             if (net_profit_loss != 0) {
    //                 const partnership = await Handler.getAllUplineUsersPartnership(client?.id)

    //                 // Find all broker details for this client OUTSIDE the partner loop
    //                 const allBrokerDetails = await BrokerDetails.findAll({
    //                     where: {
    //                         user_id: client.id,
    //                     },
    //                     transaction
    //                 });

    //                 // Collect all unique broker_ids
    //                 const brokerIds = [...new Set(allBrokerDetails.map(bd => bd.broker_id))];

    //                 // Fetch all broker users at once
    //                 const brokerUsers = await Users.findAll({
    //                     where: { id: brokerIds },
    //                     attributes: ['id', 'username', 'created_by'],
    //                     raw: true,
    //                     transaction
    //                 });

    //                 // Create a map for quick lookup: broker_id -> broker user object
    //                 const brokerUserMap = new Map(brokerUsers.map(broker => [broker.id, broker]));

    //                 console.log('Broker Details:', allBrokerDetails);
    //                 console.log('Broker Users:', brokerUsers);

    //                 for (const partner of partnership) {
    //                     // Calculate partner's GROSS amount (before broker cuts)
    //                     const partnerGrossAmount = (net_profit_loss * partner.partnership) / 100;

    //                     const find_wallet = await UserWallet.findOne({ where: { user_id: partner.user_id }, transaction });
    //                     const find_ledger = await UserLedger.findOne({ where: { user_id: partner.user_id }, transaction });

    //                     if (find_wallet && find_ledger) {
    //                         const lastBill = await UplineBill.findOne({
    //                             where: { user_id: partner.user_id },
    //                             order: [['id', 'DESC']],
    //                             transaction
    //                         });

    //                         let currentBalance = lastBill ? Number(lastBill.balance) : 0;

    //                         // Filter broker details for this specific partner
    //                         // Only include brokers where created_by matches partner.user_id
    //                         const partnerBrokerDetails = allBrokerDetails.filter(brokerDetail => {
    //                             const broker = brokerUserMap.get(brokerDetail.broker_id);
    //                             return broker && broker.created_by === partner.user_id;
    //                         });

    //                         console.log(`Partner ${partner.user_id} - Valid Brokers:`, partnerBrokerDetails);

    //                         // Calculate broker distributions from partner's GROSS amount
    //                         const brokerDistributions = [];
    //                         let totalBrokerShare = 0;

    //                         for (const brokerDetail of partnerBrokerDetails) {
    //                             // Broker ka share partner ke GROSS amount se calculate hoga
    //                             const brokerShare = (partnerGrossAmount * brokerDetail.broker_partnership) / 100;
    //                             totalBrokerShare += brokerShare;

    //                             const brokerInfo = brokerUserMap.get(brokerDetail.broker_id);

    //                             brokerDistributions.push({
    //                                 broker_id: brokerDetail.broker_id,
    //                                 broker_username: brokerInfo?.username || 'Unknown',
    //                                 broker_partnership: brokerDetail.broker_partnership,
    //                                 broker_amount: brokerShare
    //                             });
    //                         }

    //                         // Partner's NET amount (after broker cuts)
    //                         const partnerNetAmount = partnerGrossAmount - totalBrokerShare;

    //                         console.log(`Partner ${partner.user_id} Distribution:`, {
    //                             grossAmount: partnerGrossAmount,
    //                             totalBrokerShare: totalBrokerShare,
    //                             netAmount: partnerNetAmount,
    //                             brokerCount: brokerDistributions.length
    //                         });

    //                         // ========================================
    //                         // STEP 1: Process Broker Distributions FIRST
    //                         // ========================================
    //                         for (const brokerDist of brokerDistributions) {
    //                             const broker_wallet = await UserWallet.findOne({
    //                                 where: { user_id: brokerDist.broker_id },
    //                                 transaction
    //                             });
    //                             const broker_ledger = await UserLedger.findOne({
    //                                 where: { user_id: brokerDist.broker_id },
    //                                 transaction
    //                             });

    //                             if (broker_wallet && broker_ledger) {
    //                                 const brokerLastBill = await UplineBill.findOne({
    //                                     where: { user_id: brokerDist.broker_id },
    //                                     order: [['id', 'DESC']],
    //                                     transaction
    //                                 });

    //                                 const brokerCurrentBalance = brokerLastBill ? Number(brokerLastBill.balance) : 0;
    //                                 let brokerNewBalance = brokerCurrentBalance;
    //                                 let brokerDebitAmount = 0;
    //                                 let brokerCreditAmount = 0;
    //                                 let brokerTransactionType = '';
    //                                 let brokerDescription = '';

    //                                 if (net_profit_loss < 0) {
    //                                     // Client Loss = Broker gets CREDITED (broker receives from partner)
    //                                     brokerCreditAmount = Math.abs(brokerDist.broker_amount);
    //                                     brokerNewBalance = brokerCurrentBalance + brokerCreditAmount;
    //                                     brokerTransactionType = 'CREDIT';
    //                                     brokerDescription = `Broker share ${brokerDist.broker_partnership}% received from partner ${partner.user_id}`;

    //                                     // Add to broker's wallet/ledger
    //                                     await UserWallet.update({
    //                                         balance: Number(broker_wallet.balance) + brokerCreditAmount
    //                                     }, { where: { user_id: brokerDist.broker_id }, transaction });

    //                                     // await UserLedger.update({
    //                                     //     balance: Number(broker_ledger.balance) + brokerCreditAmount
    //                                     // }, { where: { user_id: brokerDist.broker_id }, transaction });

    //                                     // Broker's wallet/ledger history
    //                                     await UserWalletHistory.create({
    //                                         user_id: brokerDist.broker_id,
    //                                         amount: brokerCreditAmount,
    //                                         transaction_type: 'CREDIT',
    //                                         description: brokerDescription,
    //                                         user_mode: partner?.mode
    //                                     }, { transaction });

    //                                     // await UserLedgerHistory.create({
    //                                     //     user_id: brokerDist.broker_id,
    //                                     //     amount: brokerCreditAmount,
    //                                     //     transaction_type: 'CREDIT',
    //                                     //     description: brokerDescription,
    //                                     //     mode: partner?.mode
    //                                     // }, { transaction });

    //                                 } else {
    //                                     // Client Profit = Broker gets DEBITED (broker pays partner)
    //                                     brokerDebitAmount = Math.abs(brokerDist.broker_amount);
    //                                     brokerNewBalance = brokerCurrentBalance - brokerDebitAmount;
    //                                     brokerTransactionType = 'DEBIT';
    //                                     brokerDescription = `Broker share ${brokerDist.broker_partnership}% paid to partner ${partner.user_id}`;

    //                                     // Deduct from broker's wallet/ledger
    //                                     await UserWallet.update({
    //                                         balance: Number(broker_wallet.balance) - brokerDebitAmount
    //                                     }, { where: { user_id: brokerDist.broker_id }, transaction });

    //                                     await UserLedger.update({
    //                                         balance: Number(broker_ledger.balance) - brokerDebitAmount
    //                                     }, { where: { user_id: brokerDist.broker_id }, transaction });

    //                                     // Broker's wallet/ledger history
    //                                     // await UserWalletHistory.create({
    //                                     //     user_id: brokerDist.broker_id,
    //                                     //     amount: brokerDebitAmount,
    //                                     //     transaction_type: 'DEBIT',
    //                                     //     description: brokerDescription,
    //                                     //     user_mode: partner?.mode
    //                                     // }, { transaction });

    //                                     // await UserLedgerHistory.create({
    //                                     //     user_id: brokerDist.broker_id,
    //                                     //     amount: brokerDebitAmount,
    //                                     //     transaction_type: 'DEBIT',
    //                                     //     description: brokerDescription,
    //                                     //     mode: partner?.mode
    //                                     // }, { transaction });
    //                                 }

    //                                 // Create broker's upline bill entry
    //                                 await UplineBill.create({
    //                                     user_id: brokerDist.broker_id,
    //                                     client_id: client?.id,
    //                                     tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
    //                                     book_name: 'BILL',
    //                                     valan_id: id,
    //                                     transaction_type: brokerTransactionType,
    //                                     remarks: brokerDescription,
    //                                     debit: brokerDebitAmount,
    //                                     credit: brokerCreditAmount,
    //                                     balance: brokerNewBalance,
    //                                     client_pnl: net_profit_loss,
    //                                     partnership_percent: brokerDist.broker_partnership,
    //                                     partner_amount: Math.abs(partnerGrossAmount)
    //                                 } as any, { transaction });
    //                             }
    //                         }

    //                         // ========================================
    //                         // STEP 2: Process Partner's GROSS Amount
    //                         // ========================================
    //                         let partnerGrossDebit = 0;
    //                         let partnerGrossCredit = 0;
    //                         let partnerTransactionType = '';
    //                         let partnerDescription = '';

    //                         if (net_profit_loss < 0) {
    //                             // Client Loss = Partner gets CREDITED
    //                             partnerGrossCredit = Math.abs(partnerGrossAmount);
    //                             currentBalance = currentBalance + partnerGrossCredit;
    //                             partnerTransactionType = 'CREDIT';
    //                             partnerDescription = `Partnership credit ${partner.partnership}% for client loss`;

    //                         } else {
    //                             // Client Profit = Partner gets DEBITED
    //                             partnerGrossDebit = Math.abs(partnerGrossAmount);
    //                             currentBalance = currentBalance - partnerGrossDebit;
    //                             partnerTransactionType = 'DEBIT';
    //                             partnerDescription = `Partnership debit ${partner.partnership}% for client profit`;
    //                         }

    //                         // Create partner's GROSS upline bill entry (main partnership entry)
    //                         await UplineBill.create({
    //                             user_id: partner.user_id,
    //                             client_id: client?.id,
    //                             tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
    //                             book_name: 'BILL',
    //                             valan_id: id,
    //                             transaction_type: partnerTransactionType,
    //                             remarks: partnerDescription,
    //                             debit: partnerGrossDebit,
    //                             credit: partnerGrossCredit,
    //                             balance: currentBalance,
    //                             client_pnl: net_profit_loss,
    //                             partnership_percent: partner.partnership,
    //                             partner_amount: Math.abs(partnerGrossAmount)
    //                         } as any, { transaction });

    //                         // ========================================
    //                         // STEP 3: Create Broker Share Entries in Partner's Bill
    //                         // ========================================
    //                         for (const brokerDist of brokerDistributions) {
    //                             let brokerShareDebit = 0;
    //                             let brokerShareCredit = 0;
    //                             let brokerShareType = '';
    //                             let brokerShareRemarks = '';

    //                             if (net_profit_loss < 0) {
    //                                 // Loss: Partner credited gross, now debiting broker share
    //                                 brokerShareDebit = Math.abs(brokerDist.broker_amount);
    //                                 currentBalance = currentBalance - brokerShareDebit;
    //                                 brokerShareType = 'DEBIT';
    //                                 brokerShareRemarks = `Broker share ${brokerDist.broker_partnership}% paid to ${brokerDist.broker_username}`;
    //                             } else {
    //                                 // Profit: Partner debited gross, now crediting broker share received
    //                                 brokerShareCredit = Math.abs(brokerDist.broker_amount);
    //                                 currentBalance = currentBalance + brokerShareCredit;
    //                                 brokerShareType = 'CREDIT';
    //                                 brokerShareRemarks = `Broker share ${brokerDist.broker_partnership}% received from ${brokerDist.broker_username}`;
    //                             }

    //                             // Create broker share entry in partner's bill
    //                             await UplineBill.create({
    //                                 user_id: partner.user_id,
    //                                 client_id: client?.id,
    //                                 tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
    //                                 book_name: 'BROKER_SHARE',
    //                                 valan_id: id,
    //                                 transaction_type: brokerShareType,
    //                                 remarks: brokerShareRemarks,
    //                                 debit: brokerShareDebit,
    //                                 credit: brokerShareCredit,
    //                                 balance: currentBalance,
    //                                 client_pnl: net_profit_loss,
    //                                 partnership_percent: brokerDist.broker_partnership,
    //                                 partner_amount: Math.abs(partnerGrossAmount)
    //                             } as any, { transaction });
    //                         }

    //                         // ========================================
    //                         // STEP 4: Finally Update Partner's Wallet/Ledger with NET Amount
    //                         // ========================================
    //                         let partnerNetDebit = 0;
    //                         let partnerNetCredit = 0;
    //                         let partnerNetDescription = '';

    //                         if (net_profit_loss < 0) {
    //                             // Net credit to partner (gross credit - broker debits)
    //                             partnerNetCredit = Math.abs(partnerNetAmount);
    //                             partnerNetDescription = `Net partnership credit ${partner.partnership}% (after ${brokerDistributions.length} broker shares)`;

    //                             await UserWallet.update({
    //                                 balance: Number(find_wallet.balance) + partnerNetCredit
    //                             }, { where: { user_id: partner.user_id }, transaction });

    //                             // await UserLedger.update({
    //                             //     balance: Number(find_ledger.balance) + partnerNetCredit
    //                             // }, { where: { user_id: partner.user_id }, transaction });

    //                             await UserWalletHistory.create({
    //                                 user_id: partner.user_id,
    //                                 amount: partnerNetCredit,
    //                                 transaction_type: 'CREDIT',
    //                                 description: partnerNetDescription,
    //                                 user_mode: partner?.mode
    //                             }, { transaction });

    //                             // await UserLedgerHistory.create({
    //                             //     user_id: partner.user_id,
    //                             //     amount: partnerNetCredit,
    //                             //     transaction_type: 'CREDIT',
    //                             //     description: partnerNetDescription,
    //                             //     mode: partner?.mode
    //                             // }, { transaction });

    //                         } else {
    //                             // Net debit from partner (gross debit - broker credits)
    //                             partnerNetDebit = Math.abs(partnerNetAmount);
    //                             partnerNetDescription = `Net partnership debit ${partner.partnership}% (after ${brokerDistributions.length} broker shares)`;

    //                             await UserWallet.update({
    //                                 balance: Number(find_wallet.balance) - partnerNetDebit
    //                             }, { where: { user_id: partner.user_id }, transaction });

    //                             // await UserLedger.update({
    //                             //     balance: Number(find_ledger.balance) - partnerNetDebit
    //                             // }, { where: { user_id: partner.user_id }, transaction });

    //                             await UserWalletHistory.create({
    //                                 user_id: partner.user_id,
    //                                 amount: partnerNetDebit,
    //                                 transaction_type: 'DEBIT',
    //                                 description: partnerNetDescription,
    //                                 user_mode: partner?.mode
    //                             }, { transaction });

    //                             // await UserLedgerHistory.create({
    //                             //     user_id: partner.user_id,
    //                             //     amount: partnerNetDebit,
    //                             //     transaction_type: 'DEBIT',
    //                             //     description: partnerNetDescription,
    //                             //     mode: partner?.mode
    //                             // }, { transaction });
    //                         }
    //                     }
    //                 }
    //             }

    //             let all_orders = await Order.findAll({ where: { user_id: client?.id, market_id: find_valan?.market_id, createdAt: await getValanCondition() }, raw: true, transaction });
    //             const script_wise_data = await this.createScriptBillService(req, { user_id: client?.id, valan_id: id, orders: all_orders }, transaction)
    //         }

    //         //@ts-ignore
    //         await Valan.update({ is_generated: true, generated_time: moment().format('YYYY-MM-DD HH:mm:ss') }, { where: { id }, transaction });

    //         await redis.del(`force_complete_pending_order:market_id${find_valan?.market_id}`);
    //         await transaction.commit()
    //         return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', clients.length)

    //     } catch (error: any) {
    //         console.error("Error:", error);
    //         if (transaction && !transaction?.finished) {
    //             try { await transaction.rollback(); } catch { }
    //         }
    //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    //     }
    // }

    async generateBillService(req: any) {
        let transaction: any = await db.transaction();

        try {
            let { rate = 1, id } = req.body;

            const find_valan = await Valan.findOne({ where: { id }, raw: true, transaction })

            if (!find_valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not exists!')
            }

            if (find_valan.is_generated) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan aleready generated!')
            }

            const startOfDay = moment(find_valan.start_date).startOf("day").toDate();
            const endOfDay = moment(find_valan.end_date).endOf("day").toDate();

            if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
            }

            const getValanCondition = () => {
                const startOfDay = moment(find_valan.start_date).startOf('day').toDate();
                const endOfDay = moment(find_valan.end_date).endOf('day').toDate();

                return { [Op.between]: [startOfDay, endOfDay] }
            }

            // Track user-wise final amounts
            const userFinalAmounts: Map<number, { username: string, amount: number, pro_amount: number, normal_amount: number }> = new Map();

            const upsertFinalAmount = (
                userId: number,
                username: string,
                deltas: { amount?: number; pro_amount?: number; normal_amount?: number }
            ) => {
                const existing = userFinalAmounts.get(userId);
                userFinalAmounts.set(userId, {
                    username: existing?.username || username || 'Unknown',
                    amount: (existing?.amount || 0) + (deltas.amount || 0),
                    pro_amount: (existing?.pro_amount || 0) + (deltas.pro_amount || 0),
                    normal_amount: (existing?.normal_amount || 0) + (deltas.normal_amount || 0),
                });
            };

            const clients = await Users.findAll({ where: { account_type_id: db_config.ROLE.CLIENT }, raw: true, transaction })
            let market = await MarketAccess.findOne({ where: { id: find_valan.market_id }, transaction })
            const all_brokers = await BrokerDetails.findAll({ attributes: ['broker_id'], raw: true, transaction });
            let all_positions = await PositionReport.findAll({ where: { market_id: find_valan?.market_id, status: 'OPEN', createdAt: await getValanCondition() }, raw: true, transaction });

            await Order.update({ status: 'CANCEL' }, { where: { market_id: find_valan?.market_id, status: 'PENDING' }, transaction })
            await redis.set(`force_complete_pending_order:market_id${find_valan?.market_id}`, "1");

            for (const client of clients) {
                const clientPositions = all_positions.filter((el: any) => el.user_id == client.id)

                for (const position of clientPositions) {
                    const orderClientBrokers = all_brokers
                        .filter((el) => el.user_id == client.id)
                        .map((el) => ({ broker_id: el.broker_id, client_id: client.id }));

                    const cfOrderType = position.sell_quantity < position.buy_quantity ? 'SELL' : 'BUY';
                    const bfOrderType = position.sell_quantity < position.buy_quantity ? 'BUY' : 'SELL';
                    const availableQuantity = position.available_quantity;
                    const availableLot = position.available_lot;

                    let live_price: number = 0;

                    const RedisKey = `stock:${position?.instrument_token}`;
                    const RedisData = await redis.get(RedisKey);

                    if (!RedisData) {
                        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Live Price Data Not Found!")
                    }

                    const LiveData = JSON.parse(RedisData);
                    live_price = parseFloat(LiveData.last_price);

                    if (live_price <= 0) {
                        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Live Price!")
                    }

                    const cfData = {
                        order_status: 'CF',
                        lot: availableLot,
                        quantity: availableQuantity,
                        info: req?.info,
                        order_client_brokers: orderClientBrokers,
                        user_id: client.id,
                        brokerage: false,
                        instrument_token: position.instrument_token,
                        device: req.info.device,
                        live_price: live_price,
                        order_type: cfOrderType,
                        order_mode: 'MARKET',
                        ip_address: req.ip_address,
                        mode: position.mode,
                        bfcf_for: 'GENERATE_BILL_CLOSED'
                    };
                    const cfOrderJob = await BfCfQueue.add('bfcf', cfData);
                    await BfCfQueueEventsReady;

                    try {
                        await cfOrderJob.waitUntilFinished(BfCfQueueEvents);
                    } catch (error: any) {
                        console.error('Order processing failed:', error);
                        const message = error?.message || 'Order processing failed';
                        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
                    }
                    const bfData = {
                        order_status: 'BF',
                        lot: availableLot,
                        quantity: availableQuantity,
                        info: req?.info,
                        order_client_brokers: orderClientBrokers,
                        user_id: client.id,
                        brokerage: false,
                        instrument_token: position.instrument_token,
                        device: req.info.device,
                        live_price: live_price,
                        order_type: bfOrderType,
                        order_mode: 'MARKET',
                        ip_address: req.ip_address,
                        mode: position.mode,
                        bfcf_for: 'GENERATE_BILL_OPEN'
                    };
                    const bfOrderJob = await BfCfQueue.add('bfcf', bfData);
                    await BfCfQueueEventsReady;

                    try {
                        await bfOrderJob.waitUntilFinished(BfCfQueueEvents);
                    } catch (error: any) {
                        console.error('Order processing failed:', error);
                        const message = error?.message || 'Order processing failed';
                        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, message);
                    }

                }

                const all_orders = await Order.findAll({ where: { user_id: client?.id, market_id: find_valan?.market_id, createdAt: await getValanCondition() }, raw: true, transaction });

                let find_positions = await PositionReport.findAll({ attributes: ['id', 'status', 'sell_quantity', 'buy_quantity', 'buy_amount', 'sell_amount', 'profit', 'loss', 'mtm'], where: { user_id: client.id, market_id: find_valan?.market_id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true, transaction });
                let net_profit_loss = 0

                for (const position of find_positions) {
                    net_profit_loss += Number(position.mtm)
                }

                console.log(net_profit_loss, 'net_profit_lossnet_profit_loss---net_profit_loss---->')

                let { pro_profit_loss, normal_profit_loss } = this.calculateModeWiseProfitLoss(all_orders);
                const modeWiseTotal = pro_profit_loss + normal_profit_loss;
                if (Math.abs(modeWiseTotal - net_profit_loss) > 0.01) {
                    const variance = net_profit_loss - modeWiseTotal;
                    normal_profit_loss += variance;
                }

                if (net_profit_loss != 0) {
                    const partnership = await Handler.getAllUplineUsersPartnership(client?.id)

                    upsertFinalAmount(client?.id, client?.username, {
                        amount: net_profit_loss,
                        pro_amount: pro_profit_loss,
                        normal_amount: normal_profit_loss
                    });
                    // Find all broker details for this client OUTSIDE the partner loop
                    const allBrokerDetails = await BrokerDetails.findAll({
                        where: {
                            user_id: client.id,
                        },
                        transaction
                    });

                    // Collect all unique broker_ids
                    const brokerIds = [...new Set(allBrokerDetails.map(bd => bd.broker_id))];

                    // Fetch all broker users at once
                    const brokerUsers = await Users.findAll({
                        where: { id: brokerIds },
                        attributes: ['id', 'username', 'created_by', 'accountcode'],
                        raw: true,
                        transaction
                    });

                    // Create a map for quick lookup: broker_id -> broker user object
                    const brokerUserMap = new Map(brokerUsers.map(broker => [broker.id, broker]));

                    console.log('Broker Details:', allBrokerDetails);
                    console.log('Broker Users:', brokerUsers);

                    for (const partner of partnership) {
                        // Calculate partner's GROSS amount (before broker cuts)
                        const partnerGrossAmount = (net_profit_loss * partner.partnership) / 100;
                        const partnerProGross = (pro_profit_loss * partner.partnership) / 100;
                        const partnerNormalGross = (normal_profit_loss * partner.partnership) / 100;
                        const partnerGrossModeTotal = partnerProGross + partnerNormalGross;

                        const find_wallet = await UserWallet.findOne({ where: { user_id: partner.user_id }, transaction });
                        const find_ledger = await UserLedger.findOne({ where: { user_id: partner.user_id }, transaction });

                        if (find_wallet && find_ledger) {
                            const lastBill = await UplineBill.findOne({
                                where: { user_id: partner.user_id },
                                order: [['id', 'DESC']],
                                transaction
                            });

                            let currentBalance = lastBill ? Number(lastBill.balance) : 0;

                            // Filter broker details for this specific partner
                            const partnerBrokerDetails = allBrokerDetails.filter(brokerDetail => {
                                const broker = brokerUserMap.get(brokerDetail.broker_id);
                                return broker && broker.created_by === partner.user_id;
                            });

                            console.log(`Partner ${partner.user_id} - Valid Brokers:`, partnerBrokerDetails);

                            // Calculate broker distributions from partner's GROSS amount
                            const brokerDistributions = [];
                            let totalBrokerShare = 0;
                            const splitPartnerAmountByMode = (amount: number) => {
                                if (partnerGrossModeTotal === 0) {
                                    return { pro: 0, normal: amount };
                                }
                                const proShare = (partnerProGross / partnerGrossModeTotal) * amount;
                                return { pro: proShare, normal: amount - proShare };
                            };

                            for (const brokerDetail of partnerBrokerDetails) {
                                const brokerShare = (partnerGrossAmount * brokerDetail.broker_partnership) / 100;
                                totalBrokerShare += brokerShare;

                                const brokerInfo = brokerUserMap.get(brokerDetail.broker_id);
                                const brokerModeShare = splitPartnerAmountByMode(brokerShare);

                                brokerDistributions.push({
                                    broker_id: brokerDetail.broker_id,
                                    broker_username: brokerInfo?.username || 'Unknown',
                                    broker_accountcode: brokerInfo?.accountcode || 'Unknown',
                                    broker_partnership: brokerDetail.broker_partnership,
                                    broker_amount: brokerShare,
                                    pro_amount: brokerModeShare.pro,
                                    normal_amount: brokerModeShare.normal,
                                });
                            }

                            // Partner's NET amount (after broker cuts)
                            const partnerNetAmount = partnerGrossAmount - totalBrokerShare;
                            const brokerModeTotals = splitPartnerAmountByMode(totalBrokerShare);
                            const partnerNetProShare = partnerProGross - brokerModeTotals.pro;
                            const partnerNetNormalShare = partnerNormalGross - brokerModeTotals.normal;

                            console.log(`Partner ${partner.user_id} Distribution:`, {
                                grossAmount: partnerGrossAmount,
                                totalBrokerShare: totalBrokerShare,
                                netAmount: partnerNetAmount,
                                brokerCount: brokerDistributions.length
                            });

                            // ========================================
                            // STEP 1: Process Broker Distributions FIRST
                            // ========================================
                            for (const brokerDist of brokerDistributions) {
                                const broker_wallet = await UserWallet.findOne({
                                    where: { user_id: brokerDist.broker_id },
                                    transaction
                                });
                                const broker_ledger = await UserLedger.findOne({
                                    where: { user_id: brokerDist.broker_id },
                                    transaction
                                });

                                if (broker_wallet && broker_ledger) {
                                    const brokerLastBill = await UplineBill.findOne({
                                        where: { user_id: brokerDist.broker_id },
                                        order: [['id', 'DESC']],
                                        transaction
                                    });

                                    const brokerCurrentBalance = brokerLastBill ? Number(brokerLastBill.balance) : 0;
                                    let brokerNewBalance = brokerCurrentBalance;
                                    let brokerDebitAmount = 0;
                                    let brokerCreditAmount = 0;
                                    let brokerTransactionType = '';
                                    let brokerDescription = '';

                                    // Get broker username
                                    const brokerUser = brokerUserMap.get(brokerDist.broker_id);
                                    const brokerUsername = brokerUser?.username || 'Unknown';

                                    if (net_profit_loss < 0) {
                                        // Client Loss = Broker gets CREDITED
                                        brokerCreditAmount = Math.abs(brokerDist.broker_amount);
                                        brokerNewBalance = brokerCurrentBalance + brokerCreditAmount;
                                        brokerTransactionType = 'CREDIT';
                                        brokerDescription = `Broker share ${brokerDist.broker_partnership}% received from partner ${partner.accountcode}`;

                                        // Update wallet
                                        await UserWallet.update({
                                            balance: Number(broker_wallet.balance) + brokerCreditAmount
                                        }, { where: { user_id: brokerDist.broker_id }, transaction });

                                        // Track final amount for broker
                                        upsertFinalAmount(brokerDist.broker_id, brokerUsername, {
                                            amount: -brokerDist.broker_amount,
                                            pro_amount: -brokerDist.pro_amount,
                                            normal_amount: -brokerDist.normal_amount
                                        });

                                        // Wallet history
                                        await UserWalletHistory.create({
                                            user_id: brokerDist.broker_id,
                                            amount: brokerCreditAmount,
                                            transaction_type: 'CREDIT',
                                            description: brokerDescription,
                                            user_mode: partner?.mode
                                        }, { transaction });

                                    } else {
                                        // Client Profit = Broker gets DEBITED
                                        brokerDebitAmount = Math.abs(brokerDist.broker_amount);
                                        brokerNewBalance = brokerCurrentBalance - brokerDebitAmount;
                                        brokerTransactionType = 'DEBIT';
                                        brokerDescription = `Broker share ${brokerDist.broker_partnership}% paid to partner ${partner.accountcode}`;

                                        // Update wallet
                                        await UserWallet.update({
                                            balance: Number(broker_wallet.balance) - brokerDebitAmount
                                        }, { where: { user_id: brokerDist.broker_id }, transaction });

                                        // Track final amount for broker
                                        upsertFinalAmount(brokerDist.broker_id, brokerUsername, {
                                            amount: -brokerDist.broker_amount,
                                            pro_amount: -brokerDist.pro_amount,
                                            normal_amount: -brokerDist.normal_amount
                                        });

                                        // Wallet history
                                        await UserWalletHistory.create({
                                            user_id: brokerDist.broker_id,
                                            amount: brokerDebitAmount,
                                            transaction_type: 'DEBIT',
                                            description: brokerDescription,
                                            user_mode: partner?.mode
                                        }, { transaction });
                                    }

                                    // Create broker's upline bill entry
                                    await UplineBill.create({
                                        user_id: brokerDist.broker_id,
                                        client_id: partner?.user_id,
                                        tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
                                        book_name: 'BILL',
                                        valan_id: id,
                                        transaction_type: brokerTransactionType,
                                        remarks: brokerDescription,
                                        debit: brokerDebitAmount,
                                        credit: brokerCreditAmount,
                                        is_link: false,
                                        balance: brokerNewBalance,
                                        client_pnl: net_profit_loss,
                                        partnership_percent: brokerDist.broker_partnership,
                                        partner_amount: Math.abs(partnerGrossAmount)
                                    } as any, { transaction });
                                }
                            }

                            // ========================================
                            // STEP 2: Process Partner's GROSS Amount
                            // ========================================
                            let partnerGrossDebit = 0;
                            let partnerGrossCredit = 0;
                            let partnerTransactionType = '';
                            let partnerDescription = '';

                            if (net_profit_loss < 0) {
                                // Client Loss = Partner gets CREDITED
                                partnerGrossCredit = Math.abs(partnerGrossAmount);
                                currentBalance = currentBalance + partnerGrossCredit;
                                partnerTransactionType = 'CREDIT';
                                partnerDescription = `Partnership credit ${partner.partnership}% for client loss`;

                            } else {
                                // Client Profit = Partner gets DEBITED
                                partnerGrossDebit = Math.abs(partnerGrossAmount);
                                currentBalance = currentBalance - partnerGrossDebit;
                                partnerTransactionType = 'DEBIT';
                                partnerDescription = `Partnership debit ${partner.partnership}% for client profit`;
                            }

                            // Create partner's GROSS upline bill entry
                            await UplineBill.create({
                                user_id: partner.user_id,
                                client_id: client?.id,
                                tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
                                book_name: 'BILL',
                                valan_id: id,
                                transaction_type: partnerTransactionType,
                                remarks: partnerDescription,
                                remark_link : `/ledger-report/${id}/${partner.user_id}`,
                                debit: partnerGrossDebit,
                                credit: partnerGrossCredit,
                                balance: currentBalance,
                                client_pnl: net_profit_loss,
                                partnership_percent: partner.partnership,
                                partner_amount: Math.abs(partnerGrossAmount)
                            } as any, { transaction });

                            // ========================================
                            // STEP 3: Create Broker Share Entries in Partner's Bill
                            // ========================================
                            for (const brokerDist of brokerDistributions) {
                                let brokerShareDebit = 0;
                                let brokerShareCredit = 0;
                                let brokerShareType = '';
                                let brokerShareRemarks = '';

                                if (net_profit_loss < 0) {
                                    // Loss: Partner credited gross, now debiting broker share
                                    brokerShareDebit = Math.abs(brokerDist.broker_amount);
                                    currentBalance = currentBalance - brokerShareDebit;
                                    brokerShareType = 'DEBIT';
                                    brokerShareRemarks = `Broker share ${brokerDist.broker_partnership}% paid to ${brokerDist.broker_accountcode}`;
                                } else {
                                    // Profit: Partner debited gross, now crediting broker share received
                                    brokerShareCredit = Math.abs(brokerDist.broker_amount);
                                    currentBalance = currentBalance + brokerShareCredit;
                                    brokerShareType = 'CREDIT';
                                    brokerShareRemarks = `Broker share ${brokerDist.broker_partnership}% received from ${brokerDist.broker_accountcode}`;
                                }

                                // Create broker share entry in partner's bill
                                await UplineBill.create({
                                    user_id: partner.user_id,
                                    client_id: client?.id,
                                    tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
                                    book_name: 'BROKER_SHARE',
                                    valan_id: id,
                                    transaction_type: brokerShareType,
                                    remarks: brokerShareRemarks,
                                    debit: brokerShareDebit,
                                    credit: brokerShareCredit,
                                    balance: currentBalance,
                                    is_link: false,
                                    client_pnl: net_profit_loss,
                                    partnership_percent: brokerDist.broker_partnership,
                                    partner_amount: Math.abs(partnerGrossAmount)
                                } as any, { transaction });
                            }

                            // ========================================
                            // STEP 4: Update Partner's Wallet with NET Amount
                            // ========================================
                            let partnerNetDebit = 0;
                            let partnerNetCredit = 0;
                            let partnerNetDescription = '';

                            if (net_profit_loss < 0) {
                                // Net credit to partner
                                partnerNetCredit = Math.abs(partnerNetAmount);
                                partnerNetDescription = `Net partnership credit ${partner.partnership}% (after ${brokerDistributions.length} broker shares)`;

                                await UserWallet.update({
                                    balance: Number(find_wallet.balance) + partnerNetCredit
                                }, { where: { user_id: partner.user_id }, transaction });

                                // Track final amount for partner
                                upsertFinalAmount(partner.user_id, partner.username || 'Unknown', {
                                    amount: -partnerNetAmount,
                                    pro_amount: -partnerNetProShare,
                                    normal_amount: -partnerNetNormalShare
                                });

                                await UserWalletHistory.create({
                                    user_id: partner.user_id,
                                    amount: partnerNetCredit,
                                    transaction_type: 'CREDIT',
                                    description: partnerNetDescription,
                                    user_mode: partner?.mode
                                }, { transaction });

                            } else {
                                // Net debit from partner
                                partnerNetDebit = Math.abs(partnerNetAmount);
                                partnerNetDescription = `Net partnership debit ${partner.partnership}% (after ${brokerDistributions.length} broker shares)`;

                                await UserWallet.update({
                                    balance: Number(find_wallet.balance) - partnerNetDebit
                                }, { where: { user_id: partner.user_id }, transaction });

                                // Track final amount for partner
                                upsertFinalAmount(partner.user_id, partner.username || 'Unknown', {
                                    amount: -partnerNetAmount,
                                    pro_amount: -partnerNetProShare,
                                    normal_amount: -partnerNetNormalShare
                                });

                                await UserWalletHistory.create({
                                    user_id: partner.user_id,
                                    amount: partnerNetDebit,
                                    transaction_type: 'DEBIT',
                                    description: partnerNetDescription,
                                    user_mode: partner?.mode
                                }, { transaction });
                            }
                        }
                    }
                }

                const script_wise_data = await this.createScriptBillService(req, { user_id: client?.id, valan_id: id, orders: all_orders }, transaction)
            }

            // ========================================
            // FINAL STEP: Update Ledger for All Users
            // ========================================
            const finalAmountArray = [];

            for (const [userId, data] of userFinalAmounts.entries()) {
                if (data.amount !== 0) {
                    const userLedger = await UserLedger.findOne({
                        where: { user_id: userId },
                        transaction
                    });

                    if (userLedger) {
                        const transactionType = data.amount > 0 ? 'CREDIT' : 'DEBIT';

                        const recived_brokerage: any = await UserWalletHistory.sum('amount', { where: { user_id: userId, is_brokerage: true, createdAt: await getValanCondition() } }) || 0
                        const brokerageAmount = Math.abs(Number(recived_brokerage)) || 0;
                        const totalWithBrokerage = data.amount + brokerageAmount;
                        const absoluteAmount = await Handler.roundUpValue(totalWithBrokerage, 'round');

                        let proAmount = data.pro_amount;
                        let normalAmount = data.normal_amount;
                        const baseTotal = proAmount + normalAmount;
                        const deltaToDistribute = totalWithBrokerage - baseTotal;

                        if (deltaToDistribute !== 0) {
                            const proWeight = Math.abs(proAmount);
                            const normalWeight = Math.abs(normalAmount);
                            const weightTotal = proWeight + normalWeight;

                            if (weightTotal === 0) {
                                normalAmount += deltaToDistribute;
                            } else {
                                const proDelta = deltaToDistribute * (proWeight / weightTotal);
                                proAmount += proDelta;
                                normalAmount += (deltaToDistribute - proDelta);
                            }
                        }

                        let roundedProAmount = await Handler.roundUpValue(proAmount, 'round');
                        let roundedNormalAmount = await Handler.roundUpValue(normalAmount, 'round');
                        if (roundedProAmount + roundedNormalAmount !== absoluteAmount) {
                            const correction = absoluteAmount - (roundedProAmount + roundedNormalAmount);
                            roundedNormalAmount += correction;
                        }

                        // Update ledger balance
                        const newLedgerBalance = data.amount > 0
                            ? Number(userLedger.balance) + Math.abs(absoluteAmount)
                            : Number(userLedger.balance) - Math.abs(absoluteAmount);

                        await UserLedger.update({
                            balance: newLedgerBalance
                        }, { where: { user_id: userId }, transaction });

                        const user = await Users.findOne({ where: { id: userId }, raw: true })

                        // Create ledger history
                        await UserLedgerHistory.create({
                            user_id: userId,
                            amount: absoluteAmount,
                            transaction_type: transactionType,
                            description: 'Generate Bill',
                            user_mode: user?.mode
                        }, { transaction });

                        finalAmountArray.push({
                            user_id: userId,
                            username: data.username,
                            final_amount: absoluteAmount,
                            pro_amount: await Handler.roundUpValue(roundedProAmount, 'round'),
                            normal_amount: await Handler.roundUpValue(roundedNormalAmount, 'round'),
                            message: 'Generate Bill'
                        });
                    }
                }
            }

            console.log('Final Amounts Summary:', finalAmountArray);

            //@ts-ignore
            await Valan.update({ is_generated: true, generated_time: moment().format('YYYY-MM-DD HH:mm:ss') }, { where: { id }, transaction });

            for (let index = 0; index < finalAmountArray.length; index++) {
                const element = finalAmountArray[index];
                let obj: any = { ...element, amount: element?.final_amount, valan_id: id };

                const existingRecord = await ValanFinalUserEntry.findOne({
                    where: { user_id: element.user_id, valan_id: id },
                    transaction
                });

                if (existingRecord) {
                    await ValanFinalUserEntry.update({ amount: obj.amount, pro_amount: obj.pro_amount, normal_amount: obj.normal_amount }, { where: { user_id: element.user_id, valan_id: id }, transaction });
                } else {
                    await ValanFinalUserEntry.create(obj, { transaction });
                }
            }

            await redis.del(`force_complete_pending_order:market_id${find_valan?.market_id}`);
            await transaction.commit()

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Bill generated successfully!', {
                clients_processed: clients.length,
                final_amounts: finalAmountArray
            })

        } catch (error: any) {
            console.error("Error:", error);
            if (transaction && !transaction?.finished) {
                try { await transaction.rollback(); } catch { }
            }
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async transformOrdersToScriptWise(orders: any[]) {
        const formatNumber = (num: number, decimals: number = 2): string =>
            Number(num).toLocaleString("en-IN", {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            });

        const formatDate = (dateStr: string): string => {
            const d = new Date(dateStr);
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            const hours = String(d.getHours()).padStart(2, '0');
            const minutes = String(d.getMinutes()).padStart(2, '0');
            const seconds = String(d.getSeconds()).padStart(2, '0');
            return `${day}/${month}/${year}<br>${hours}:${minutes}:${seconds}`;
        };

        const grouped: Record<string, any[]> = {};
        for (const o of orders) {
            const key = o.symbol;
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(o);
        }

        return Object.entries(grouped).map(([symbol, symbolOrders]) => {
            const scriptName = symbol;
            const buyTransactions: any[] = [];
            const sellTransactions: any[] = [];

            for (const o of symbolOrders) {
                const transaction = {
                    order_id: o.id,
                    type: o.mode || "NRM",
                    lot: o.lot ? o.lot.toFixed(2) : "0.00",
                    qty: o.quantity?.toString() || "0",
                    tRate: formatNumber(Number(o.net_price)),
                    nRate: o.net_price?.toString() || "0",
                    netAmt: formatNumber(Number(o.net_amount)),
                    brokerage: formatNumber(Number(o.brokerage || 0)),
                    mode: o.mode,
                    date: formatDate(o.execute_time),
                };

                if (o.order_type === "BUY") {
                    buyTransactions.push(transaction);
                } else {
                    sellTransactions.push({
                        ...transaction,
                        netAmt: "-" + transaction.netAmt
                    });
                }
            }

            return {
                scriptName,
                buyTransactions,
                sellTransactions
            };
        });
    }

    private calculateModeWiseProfitLoss(orders: any[]) {
        const modeWisePnL = {
            pro_profit_loss: 0,
            normal_profit_loss: 0
        };

        if (!Array.isArray(orders) || !orders.length) {
            return modeWisePnL;
        }

        for (const order of orders) {
            if (!order) continue;
            if (order.status && order.status !== 'EXECUTED') continue;

            const mode = String(order.mode || 'NORMAL').toUpperCase();
            const netAmount = Math.abs(Number(order.net_amount) || 0);
            const orderType = String(order.order_type || '').toUpperCase();

            if (!(orderType === 'BUY' || orderType === 'SELL')) continue;

            const targetKey = mode === 'PRO' ? 'pro_profit_loss' : 'normal_profit_loss';

            if (orderType === 'BUY') {
                modeWisePnL[targetKey] -= netAmount;
            } else if (orderType === 'SELL') {
                modeWisePnL[targetKey] += netAmount;
            }
        }

        return modeWisePnL;
    }

    async createScriptBillService(req: any, data: any, transaction: any) {
        try {
            const { user_id, orders, valan_id } = data;
            if (!user_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "user_id is required!");
            }

            const find_user = await Users.findOne({ where: { id: user_id }, raw: true, transaction })

            if (!find_user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "user not exists!");
            }

            if (!orders || !Array.isArray(orders) || orders.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "orders array is required!");
            }
            const scriptWiseData: any = await this.transformOrdersToScriptWise(orders);
            const billsToCreate: any[] = [];
            const buyTransactionsToCreate: any[] = [];
            const sellTransactionsToCreate: any[] = [];
            for (const scriptData of scriptWiseData) {
                let buyTotalLots = 0, buyTotalRate = 0, buyTotalAmount = 0, buyTotalNetRate = 0;
                scriptData.buyTransactions.forEach((tx: any) => {
                    buyTotalLots += parseFloat(tx.lot);
                    buyTotalRate += parseFloat(tx.tRate.replace(/,/g, ''));
                    buyTotalNetRate += parseFloat(tx.nRate);
                    buyTotalAmount += parseFloat(tx.netAmt.replace(/,/g, ''));
                });
                const buyAvgNetRate = scriptData.buyTransactions.length > 0
                    ? buyTotalNetRate / scriptData.buyTransactions.length
                    : 0;
                let sellTotalLots = 0, sellTotalRate = 0, sellTotalAmount = 0, sellTotalNetRate = 0;
                scriptData.sellTransactions.forEach((tx: any) => {
                    sellTotalLots += parseFloat(tx.lot);
                    sellTotalRate += parseFloat(tx.tRate.replace(/,/g, ''));
                    sellTotalNetRate += parseFloat(tx.nRate);
                    sellTotalAmount += Math.abs(parseFloat(tx.netAmt.replace(/,/g, '').replace('-', '')));
                });
                const sellAvgNetRate = scriptData.sellTransactions.length > 0
                    ? sellTotalNetRate / scriptData.sellTransactions.length
                    : 0;
                const profitLoss = sellTotalAmount - buyTotalAmount;
                billsToCreate.push({
                    user_id,
                    valan_id,
                    script_name: scriptData.scriptName,
                    total_buy_lots: buyTotalLots,
                    total_buy_rate: buyTotalRate,
                    total_buy_net_rate: buyAvgNetRate,
                    total_buy_amount: buyTotalAmount,
                    total_sell_lots: sellTotalLots,
                    total_sell_rate: sellTotalRate,
                    total_sell_net_rate: sellAvgNetRate,
                    total_sell_amount: sellTotalAmount,
                    profit_loss: profitLoss,
                    created_by: req.user?.id,
                    ip_address: req.ip_address
                });
            }
            const scriptBills = await ScriptWiseBill.bulkCreate(billsToCreate, {
                transaction,
                returning: true
            });
            scriptBills.forEach((scriptBill, index) => {
                const scriptData = scriptWiseData[index];
                scriptData.buyTransactions.forEach((tx: any) => {
                    const cleanDate = tx.date.replace('<br>', ' ');
                    const transDate = moment(cleanDate, 'DD/MM/YYYY HH:mm:ss', true);
                    const netAmount = parseFloat(tx.netAmt.replace(/,/g, ''));

                    buyTransactionsToCreate.push({
                        order_id: tx.order_id,
                        script_wise_bill_id: scriptBill.id,
                        transaction_type: tx.type || 'NRM',
                        lot_size: parseFloat(tx.lot),
                        quantity: parseInt(tx.qty),
                        total_rate: parseFloat(tx.tRate.replace(/,/g, '')),
                        net_rate: parseFloat(tx.nRate),
                        net_amount: netAmount,
                        brokerage: tx.brokerage,
                        mode: tx.mode,
                        transaction_date: transDate.isValid() ? transDate.toDate() : new Date()
                    });
                });
                scriptData.sellTransactions.forEach((tx: any) => {
                    const cleanDate = tx.date.replace('<br>', ' ');
                    const transDate = moment(cleanDate, 'DD/MM/YYYY HH:mm:ss', true);
                    const netAmount = parseFloat(tx.netAmt.replace(/,/g, '').replace('-', ''));

                    sellTransactionsToCreate.push({
                        order_id: tx.order_id,
                        script_wise_bill_id: scriptBill.id,
                        transaction_type: tx.type || 'NRM',
                        lot_size: parseFloat(tx.lot),
                        quantity: parseInt(tx.qty),
                        total_rate: parseFloat(tx.tRate.replace(/,/g, '')),
                        net_rate: parseFloat(tx.nRate),
                        net_amount: netAmount,
                        brokerage: tx.brokerage,
                        mode: tx.mode,
                        transaction_date: transDate.isValid() ? transDate.toDate() : new Date()
                    });
                });
            });
            if (buyTransactionsToCreate.length > 0) {
                await BuyTransaction.bulkCreate(buyTransactionsToCreate, { transaction });
            }
            if (sellTransactionsToCreate.length > 0) {
                await SellTransaction.bulkCreate(sellTransactionsToCreate, { transaction });
            }

            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                'Bill generated',
                null
            );

        } catch (error: any) {
            console.error("Error:", error);
            await transaction.rollback();
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getCreatedBillsService(req: any) {
        try {
            const { valan_id, user_id } = req.body;
            if (!valan_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "valan_id is required!");
            }

            const bills = await ScriptWiseBill.findAll({
                where: {
                    valan_id,
                    user_id: user_id ? user_id : req?.user?.id
                },
                attributes: ['id', 'script_name', 'profit_loss'],
                order: [['createdAt', 'DESC']]
            });
            if (!bills || bills.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, 'Bills not found!');
            }

            const createdBills = bills.map((bill: any) => ({
                id: bill.id,
                script_name: bill.script_name
            }));

            const scriptWisePnL = bills.map((bill: any) => ({
                user_id: user_id ? user_id : req?.user?.id,
                script_name: bill.script_name,
                pnl: bill.profit_loss
            }));

            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                'Bills retrieved successfully!',
                {
                    createdBills,
                    scriptWisePnL
                }
            );

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getLedgerReportService(req: any) {
        try {

            const { user_id, valan_id } = req.body

            const user = await Users.findByPk(user_id, { attributes: ['id', 'account_type_id'] });

            if (!user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
            }

            const valan: any = await Valan.findByPk(valan_id, { raw: true });

            if (!valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not found!')
            }

            if (user.account_type_id == db_config.ROLE.CLIENT) {
                const client_report = await this.getClientLedgerReportService(req)
                return client_report
            } else if (user.account_type_id == db_config.ROLE.BROKER) {
                const broker_report = await this.getBrokerBillService(req)
                return broker_report
            } else {
                const upline_report = await this.getUplineBillService(req)
                return upline_report
            }

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getClientLedgerReportService(req: any) {
        try {
            const { valan_id, user_id } = req.body;
            const user = await Users.findByPk(user_id, { attributes: ['id', 'username', 'accountcode', 'opening_balance_wallet_history_id'] });

            if (!user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
            }

            const openingBalance: any = await UserWalletHistory.findOne({ where: { id: user?.opening_balance_wallet_history_id }, raw: true })
            const client_wallet: any = await UserWallet.findOne({ where: { user_id }, raw: true })

            const valan: any = await Valan.findByPk(valan_id, { raw: true });

            if (!valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not found!')
            }

            const bills = await ScriptWiseBill.findAll({
                where: {
                    valan_id,
                    user_id: user_id ? user_id : req?.user?.id
                },
                include: [
                    {
                        model: BuyTransaction,
                        as: 'buyTransactions',
                        order: [['transaction_date', 'ASC']]
                    },
                    {
                        model: SellTransaction,
                        as: 'sellTransactions',
                        order: [['transaction_date', 'ASC']]
                    }
                ],
                order: [['createdAt', 'ASC']]
            });
            if (!bills || bills.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, 'Bills not found!');
            }

            const ledgerTransactions: any[] = [];
            bills.forEach((bill: any) => {
                (bill.buyTransactions || []).forEach((tx: any) => {
                    const netAmount = tx.net_amount;

                    ledgerTransactions.push({
                        date: moment(tx.transaction_date).format('DD/MM/YYYY'),
                        sortDate: moment(tx.transaction_date, 'DD/MM/YYYY').toDate(),
                        bookName: "BILL",
                        vNo: bill.valan_id.toString(),
                        remark: `Settlement No : Buy of ${bill.script_name}`,
                        remarkLink: `/script-wise-bill/${valan_id}/${user_id}`,
                        debit: Math.abs(netAmount).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }),
                        debitValue: Math.abs(netAmount),
                        credit: "0.00",
                        is_link: true,
                        creditValue: 0
                    });
                });
                (bill.sellTransactions || []).forEach((tx: any) => {
                    const netAmount = tx.net_amount;

                    ledgerTransactions.push({
                        date: moment(tx.transaction_date).format('DD/MM/YYYY'),
                        sortDate: moment(tx.transaction_date, 'DD/MM/YYYY').toDate(),
                        bookName: "BILL",
                        vNo: bill.valan_id.toString(),
                        remark: `Settlement No : Sell of ${bill.script_name}`,
                        remarkLink: `/script-wise-bill/${valan_id}/${user_id}`,
                        debit: "0.00",
                        debitValue: 0,
                        credit: netAmount.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }),
                        is_link: true,
                        creditValue: netAmount
                    });
                });
            });
            const other_history = await Handler.getUserOtherWalletHistory(user_id, valan?.start_date, valan?.end_date)
            for (const element of other_history) {

                ledgerTransactions.push({
                    date: moment(element?.date).format('DD/MM/YYYY'),
                    sortDate: moment(element?.date, 'DD/MM/YYYY').toDate(),
                    bookName: element.bookName || "BILL",
                    vNo: element.vNo,
                    remark: element.remark,
                    remarkLink: `/script-wise-bill/${valan_id}/${user_id}`,
                    debit: element.debit.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    debitValue: parseFloat(element.debit.replace(/,/g, '') || 0),
                    credit: element.credit.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    is_link: false,
                    creditValue: parseFloat(element.credit.replace(/,/g, '') || 0)
                });
            }
            ledgerTransactions.sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime());
            let runningBalance = 0;

            for (const tx of ledgerTransactions) {
                const debitValue = parseFloat(tx.debitValue) || 0;
                const creditValue = parseFloat(tx.creditValue) || 0;
                runningBalance = runningBalance + creditValue - debitValue;
                tx.balance = `${Math.abs(runningBalance).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })} ${runningBalance >= 0 ? 'CR' : 'DR'}`;
            }
            ledgerTransactions.forEach((tx: any) => {
                delete tx.sortDate;
                delete tx.debitValue;
                delete tx.creditValue;
            });
            const totalDebit = ledgerTransactions.reduce((sum, tx) => {
                return sum + parseFloat(tx.debit.replace(/,/g, '') || 0);
            }, 0);

            const totalCredit = ledgerTransactions.reduce((sum, tx) => {
                return sum + parseFloat(tx.credit.replace(/,/g, '') || 0);
            }, 0);
            const ledgerReport = {
                template: "client-ledger-report",
                reportConfig: {
                    runDateTime: moment(valan?.generated_time).format('YYYY-MM-DD HH:mm:ss'),
                    period: `${valan.start_date} To ${valan.end_date}`,
                    clientCode: user.accountcode,
                    openingBalance: `${(openingBalance?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CR`,
                    walletBalance: client_wallet?.balance || 0
                },
                transactions: ledgerTransactions,
                totals: {
                    debit: totalDebit.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    credit: totalCredit.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    closingBalance: isNaN(runningBalance) || runningBalance === null
                        ? '0.00 CR'
                        : runningBalance >= 0
                            ? `${Math.abs(runningBalance).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })} CR`
                            : `${Math.abs(runningBalance).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })} DR`
                }
            };

            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                'Ledger report retrieved successfully!',
                ledgerReport
            );

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getScriptWiseBillService(req: any) {
        try {
            const { valan_id, user_id } = req.body;
            const user = await Users.findByPk(user_id, { attributes: ['id', 'username', 'accountcode'] });

            if (!user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
            }

            const valan = await Valan.findByPk(valan_id, { raw: true });

            if (!valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not found!')
            }

            const bills = await ScriptWiseBill.findAll({
                where: { valan_id, user_id: user_id ? user_id : req?.user?.id },
                include: [
                    {
                        model: BuyTransaction,
                        as: 'buyTransactions',
                        order: [['transaction_date', 'ASC']]
                    },
                    {
                        model: SellTransaction,
                        as: 'sellTransactions',
                        order: [['transaction_date', 'ASC']]
                    }
                ],
                order: [['createdAt', 'DESC']]
            });
            if (!bills || bills.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, 'Script bills not found!');
            }

            const formattedBills = bills.map((bill: any) => ({
                id: bill.id,
                scriptName: bill.script_name,
                buyTransactions: (bill.buyTransactions || []).map((tx: any) => ({
                    type: tx.transaction_type,
                    mode: tx.mode,
                    lot: tx.lot_size.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    qty: tx.quantity.toString(),
                    tRate: tx.total_rate.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    nRate: tx.net_rate.toString(),
                    netAmt: tx.net_amount.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    date: moment(tx.transaction_date).format('DD/MM/YYYY<br>HH:mm:ss')
                })),
                sellTransactions: (bill.sellTransactions || []).map((tx: any) => ({
                    date: moment(tx.transaction_date).format('DD/MM/YYYY<br>HH:mm:ss'),
                    mode: tx.mode,
                    type: tx.transaction_type,
                    lot: tx.lot_size.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    qty: tx.quantity.toString(),
                    tRate: tx.total_rate.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    nRate: tx.net_rate.toString(),
                    netAmt: '-' + tx.net_amount.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })
                })),
                buyTotal: {
                    lot: bill.total_buy_lots.toLocaleString('en-IN', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                    }),
                    tRate: bill.total_buy_rate.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    nRate: bill.total_buy_net_rate,
                    netAmt: bill.total_buy_amount.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })
                },
                sellTotal: {
                    lot: bill.total_sell_lots.toLocaleString('en-IN', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                    }),
                    tRate: bill.total_sell_rate.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }),
                    nRate: bill.total_sell_net_rate,
                    netAmt: Math.abs(bill.total_sell_amount).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })
                },
                profitLoss: bill.profit_loss.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })
            }));

            let obj: any = {
                report: formattedBills,
                details: {
                    //@ts-ignore
                    runDateTime: moment(valan?.generated_time).format('YYYY-MM-DD HH:mm:ss'),
                    period: `${valan.start_date} - ${valan.end_date}`,
                    clientCode: user.accountcode
                }
            }

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Script bills retrieved successfully!', obj);

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getUplineBillService(req: any) {
        try {
            const { user_id, valan_id } = req.body

            if (!user_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'user_id is required!')
            }
            const user = await Users.findByPk(user_id, {
                attributes: ['id', 'username', 'accountcode', 'opening_balance_wallet_history_id']
            });

            if (!user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
            }

            const valan: any = await Valan.findByPk(valan_id, { raw: true });

            if (!valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not found!')
            }
            const openingBalanceRecord: any = await UserWalletHistory.findOne({ where: { id: user.opening_balance_wallet_history_id }, raw: true })

            const balance: any = await UserWallet.findOne({ where: { user_id }, raw: true })

            const openingBalance = openingBalanceRecord ? Number(openingBalanceRecord.amount) : 0;
            const transactions = await UplineBill.findAll({
                where: {
                    user_id: user_id,
                    valan_id: valan_id,
                },
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Valan,
                        as: 'valan',
                        attributes: ['id', 'name']
                    }
                ],
                order: [['tr_date', 'ASC'], ['id', 'ASC']]
            });
            const formattedTransactions: any[] = [];

            transactions.forEach(txn => {
                const clientName = txn.client?.accountcode || txn.client?.username || 'Unknown';
                const remarkText = txn.remarks || `${txn.transaction_type} transaction`;

                formattedTransactions.push({
                    date: moment(txn.tr_date).format('DD/MM/YYYY'),
                    sortDate: moment(txn.tr_date, 'DD/MM/YYYY').toDate(),
                    bookName: txn.book_name,
                    vNo: txn.valan?.id || txn.valan_id || '-',
                    remark: remarkText,
                    remarkLink: txn?.remark_link ? txn?.remark_link : `/ledger-report/${txn.valan_id}/${txn.user_id}`,
                    clientPnl: Number(txn.client_pnl).toFixed(2),
                    debit: Number(txn.debit).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    debitValue: Number(txn.debit),
                    credit: Number(txn.credit).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    creditValue: Number(txn.credit),
                    is_link: txn.is_link,
                    clientCode: clientName
                });
            });
            const other_history = await Handler.getUserOtherWalletHistory(user_id, valan?.start_date, valan?.end_date);
            for (const element of other_history) {

                formattedTransactions.push({
                    date: moment(element?.date).format('DD/MM/YYYY'),
                    sortDate: moment(element?.date, 'DD/MM/YYYY').toDate(),
                    bookName: element.bookName || "BILL",
                    vNo: element.vNo || '-',
                    remark: element.remark,
                    remarkLink: null,
                    clientPnl: '0.00',
                    debit: element.debit,
                    debitValue: parseFloat(element.debit.replace(/,/g, '') || 0),
                    credit: element.credit,
                    creditValue: parseFloat(element.credit.replace(/,/g, '') || 0),
                    is_link: false,
                    clientCode: user.accountcode || user.username
                });
            }
            formattedTransactions.sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime());
            let runningBalance = 0;

            for (const tx of formattedTransactions) {
                const debitValue = parseFloat(tx.debitValue) || 0;
                const creditValue = parseFloat(tx.creditValue) || 0;
                runningBalance = runningBalance + creditValue - debitValue;
                tx.balance = `${Math.abs(runningBalance).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })} ${runningBalance >= 0 ? 'CR' : 'DR'}`;
            }
            let totalDebit = 0;
            let totalCredit = 0;

            formattedTransactions.forEach(tx => {
                totalDebit += parseFloat(tx.debitValue) || 0;
                totalCredit += parseFloat(tx.creditValue) || 0;
            });
            formattedTransactions.forEach((tx: any) => {
                delete tx.sortDate;
                delete tx.debitValue;
                delete tx.creditValue;
            });

            const closingBalance = runningBalance;
            const response = {
                template: "other-ledger-report",
                reportConfig: {
                    admin: user.username || 'ADMIN',
                    runDateTime: moment(valan?.generated_time).format('YYYY-MM-DD HH:mm:ss'),
                    period: `${valan.start_date} To ${valan.end_date}`,
                    clientCode: user.accountcode || user.username,
                    openingBalance: `${Math.abs(openingBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${openingBalance < 0 ? ' DR' : openingBalance > 0 ? ' CR' : ''}`,
                    walletBalance: `${balance?.balance || 0}`
                },
                transactions: formattedTransactions,
                totals: {
                    debit: totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    credit: totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    closingBalance: `${Math.abs(closingBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${closingBalance < 0 ? 'DR' : closingBalance > 0 ? 'CR' : ''}`
                }
            };

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, response);

        } catch (error) {
            console.error('Error fetching upline bill ledger report:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
        }
    }

    async getBrokerBillService(req: any) {
        try {
            const { user_id, valan_id } = req.body

            if (!user_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'user_id is required!')
            }
            const user = await Users.findByPk(user_id, {
                attributes: ['id', 'username', 'accountcode', 'opening_balance_wallet_history_id']
            });

            if (!user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
            }

            const openingBalanceRecord: any = await UserWalletHistory.findOne({ where: { id: user?.opening_balance_wallet_history_id }, raw: true })

            const valan: any = await Valan.findOne({ where: { id: valan_id }, raw: true });

            if (!valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not found!')
            }

            const balance: any = await UserWallet.findOne({ where: { user_id }, raw: true })

            const openingBalance = openingBalanceRecord?.amount || 0;
            const transactions = await UplineBill.findAll({
                where: {
                    user_id: user_id,
                    valan_id: valan_id,
                },
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Valan,
                        as: 'valan',
                        attributes: ['id', 'name']
                    }
                ],
                order: [['tr_date', 'ASC'], ['id', 'ASC']]
            });
            const formattedTransactions: any[] = [];

            transactions.forEach(txn => {
                const clientName = txn.client?.accountcode || txn.client?.username || 'Unknown';
                const remarkText = txn.remarks || `${txn.transaction_type} transaction`;

                formattedTransactions.push({
                    date: moment(txn.tr_date).format('DD/MM/YYYY'),
                    sortDate: moment(txn.tr_date, 'DD/MM/YYYY').toDate(),
                    bookName: txn.book_name,
                    vNo: txn.valan?.id || txn.valan_id || '-',
                    remark: remarkText,
                    remarkLink: txn?.remark_link ? txn?.remark_link : `/ledger-report/${txn.valan_id}/${txn.user_id}`,
                    settlement_amount: Number(txn.partner_amount).toFixed(2),
                    debit: Number(txn.debit).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    debitValue: Number(txn.debit),
                    credit: Number(txn.credit).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    creditValue: Number(txn.credit),
                    is_link: txn.is_link,
                    clientCode: clientName
                });
            });
            const other_history = await Handler.getUserOtherWalletHistory(user_id, valan?.start_date, valan?.end_date);
            for (const element of other_history) {

                formattedTransactions.push({
                    date: moment(element?.date).format('DD/MM/YYYY'),
                    sortDate: moment(element?.date, 'DD/MM/YYYY').toDate(),
                    bookName: element.bookName || "BILL",
                    vNo: element.vNo || '-',
                    remark: element.remark,
                    remarkLink: null,
                    settlement_amount: '0.00',
                    debit: element.debit,
                    debitValue: parseFloat(element.debit.replace(/,/g, '') || 0),
                    credit: element.credit,
                    creditValue: parseFloat(element.credit.replace(/,/g, '') || 0),
                    is_link: false,
                    clientCode: user.accountcode || user.username
                });
            }
            formattedTransactions.sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime());
            let runningBalance = 0;

            for (const tx of formattedTransactions) {
                const debitValue = parseFloat(tx.debitValue) || 0;
                const creditValue = parseFloat(tx.creditValue) || 0;
                runningBalance = runningBalance + creditValue - debitValue;
                tx.balance = `${Math.abs(runningBalance).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })} ${runningBalance >= 0 ? 'CR' : 'DR'}`;
            }
            let totalDebit = 0;
            let totalCredit = 0;

            formattedTransactions.forEach(tx => {
                totalDebit += parseFloat(tx.debitValue) || 0;
                totalCredit += parseFloat(tx.creditValue) || 0;
            });
            formattedTransactions.forEach((tx: any) => {
                delete tx.sortDate;
                delete tx.debitValue;
                delete tx.creditValue;
            });

            const closingBalance = runningBalance;
            const response = {
                template: "broker-ledger-report",
                reportConfig: {
                    admin: user.username || 'ADMIN',
                    runDateTime: moment(valan?.generated_time).format('YYYY-MM-DD HH:mm:ss'),
                    period: `${valan.start_date} To ${valan.end_date}`,
                    clientCode: user.accountcode || user.username,
                    openingBalance: `${Math.abs(openingBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CR`,
                    walletBalance: `${balance?.balance || 0}`
                },
                transactions: formattedTransactions,
                totals: {
                    debit: totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    credit: totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    closingBalance: `${Math.abs(closingBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${closingBalance < 0 ? 'DR' : closingBalance > 0 ? 'CR' : ''}`
                }
            };

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, response);

        } catch (error) {
            console.error('Error fetching upline bill ledger report:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
        }
    }

    async getValanUserListService(req: any) {
        try {

            const { valan_id, page_no = 1, limit = 10 } = req.body

            const valan = await Valan.findByPk(valan_id, {
                attributes: ['id', 'start_date', 'end_date'],
                raw: true
            });

            if (!valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not found!')
            }

            const upline_users = await UplineBill.findAll({ attributes: ['user_id'], where: { valan_id }, raw: true });
            const valan_users = await ScriptWiseBill.findAll({ attributes: ['user_id'], where: { valan_id }, raw: true });

            let users = await Users.findAndCountAll({
                where: { id: { [Op.in]: [...(upline_users?.map((el) => el.user_id) || []), ...(valan_users?.map((el) => el.user_id) || [])] } },
                attributes: ["id", "username", "accountcode", "account_type_id", [Sequelize.literal(`CASE WHEN "Users"."account_type_id" = ${db_config.ROLE.CLIENT} THEN TRUE ELSE FALSE END`), "script_wise_bill",], [Sequelize.literal(`${valan_id}`), "valan_id"]],
                order: [['accountcode', 'ASC']]
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Valan user list fetch successfully!', users)

        } catch (error) {
            console.error('Error fetching upline bill ledger report:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
        }
    }

}

export default new ValanService();
