import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { BrokerRefresh } from "../../models/broker_refresh";
import { Users } from "../../models/users";
import { MarketAccess } from "../../models/marketaccess";
import { Valan } from "../../models/valan";
import { Op } from 'sequelize';
import { BrokerDetails } from "../../models/brokerdetails";
import db_config from "../../config";
import { ScriptWiseBill } from "../../models/script_wise_bill";
import ValanService from '../valan/service';
import { db } from "../../config/db";
import { Order } from "../../models/order";
import moment from 'moment';
import { ProBrokerageDetails } from "../../models/pro_brokerage_details";
import { BrokerageDetails } from "../../models/brokeragedetails";
import { ProUsers } from "../../models/pro_users";
import { TokenToUse } from "../../models/TokenToUse";
import { SellTransaction } from "../../models/sell_transaction";
import { BuyTransaction } from "../../models/buy_transaction";
import { UserWallet } from "../../models/user_wallet";
import { UserLedger } from "../../models/user_ledger";
import { UplineBill } from "../../models/upline_bill";
import { UserWalletHistory } from "../../models/user_wallet_history";
import { UserLedgerHistory } from "../../models/user_ledger_history";
import { ProBrokerDetails } from "../../models/pro_broker_details";

class BrokerRefreshService {

    async createBrokerRefreshService(req: any) {
        try {
            let { client_id, broker_id, market_id, valan_id, mode } = req.body;
            const created_by = req.user?.id;
            const ip_address = req.ip_address;

            if (mode == 'PRO') {

                const clientExists = await ProUsers.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true });
                if (!clientExists) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Client not found!");

                const brokerExists = await ProUsers.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER }, raw: true });
                if (!brokerExists) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker not found!");

                const broker_details = await ProBrokerDetails.findOne({ where: { user_id: client_id, broker_id }, raw: true });
                if (!broker_details) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker not connected to client!");


                client_id = clientExists?.user_id
                broker_id = brokerExists?.user_id

            } else {

                const clientExists = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true });
                if (!clientExists) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Client not found!");

                const brokerExists = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER }, raw: true });
                if (!brokerExists) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker not found!");

                const broker_details = await BrokerDetails.findOne({ where: { user_id: client_id, broker_id }, raw: true });
                if (!broker_details) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker not connected to client!");
            }

            const marketExists = await MarketAccess.findOne({ where: { id: market_id }, raw: true });
            if (!marketExists) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Market not found!");

            const valanExists = await Valan.findOne({ where: { id: valan_id }, raw: true });
            if (!valanExists) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Valan not found!");

            let obj: any = {
                client_id,
                broker_id,
                market_id,
                valan_id,
                mode,
                created_by,
                ip_address
            }

            const brokerRefresh = await BrokerRefresh.create(obj);
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "Broker refresh entry created successfully!", brokerRefresh);

        } catch (error: any) {
            console.error("Create broker refresh error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    // Get all broker refresh entries with related data
    async getAllBrokerRefreshService(req: any) {
        try {
            const { page_no = 1, limit = 10 } = req.query;

            const data = await BrokerRefresh.findAndCountAll({
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'broker',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Valan,
                        as: 'valan',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                order: [['createdAt', 'DESC']],
                limit: parseInt(limit),
                offset: (parseInt(page_no) - 1) * parseInt(limit)
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Broker refresh entries retrieved successfully!", data);

        } catch (error: any) {
            console.error("Get all broker refresh error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    // Get broker refresh by ID
    async getBrokerRefreshByIdService(req: any) {
        try {
            const { id } = req.params;

            if (!id) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'ID required!');

            const brokerRefresh = await BrokerRefresh.findByPk(id, {
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'broker',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Valan,
                        as: 'valan',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ]
            });

            if (!brokerRefresh) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker refresh entry not found!");

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Broker refresh entry retrieved successfully!", brokerRefresh);

        } catch (error: any) {
            console.error("Get broker refresh by ID error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async calculateModeWisePnL(data: any) {

        let result = {
            normal_pnl: 0,
            pro_pnl: 0
        };

        let buyNormal = 0, buyPro = 0;
        let sellNormal = 0, sellPro = 0;

        data.forEach((item: any) => {

            // Buy
            item.buyTransactions?.forEach((buy: any) => {
                const mode = buy.mode;
                const netAmt = Number(buy.netAmt);

                if (mode === "NORMAL") buyNormal += netAmt;
                else if (mode === "PRO") buyPro += netAmt;
            });

            // Sell
            item.sellTransactions?.forEach((sell: any) => {
                const mode = sell.mode;
                const netAmt = Math.abs(Number(sell.netAmt));

                if (mode === "NORMAL") sellNormal += netAmt;
                else if (mode === "PRO") sellPro += netAmt;
            });

        });

        // Final PNL Mode Wise
        result.normal_pnl = Math.round(sellNormal - buyNormal);
        result.pro_pnl = Math.round(sellPro - buyPro);

        return result;
    }

    async getScriptWiseBillService(data: any, transaction: any) {
        try {
            const { valan_id, user_id } = data;

            const bills = await ScriptWiseBill.findAll({
                where: { valan_id, user_id },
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
                order: [['createdAt', 'DESC']],
                transaction
            });

            if (!bills || bills.length === 0) {
                return { status: false, message: 'Script bills not found!' };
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

            return { status: true, data: formattedBills }

        } catch (error: any) {
            console.error("Error:", error);
            return { status: false, message: RES_MESSAGE.EM500 };
        }
    }

    async calculateModeWiseProfitLoss(orders: any[]) {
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

    async UpdateBrokerageService(req: any) {
        let transaction: any = await db.transaction();

        try {
            const { broker_refresh_id } = req.body;

            const brokerRefresh = await BrokerRefresh.findByPk(broker_refresh_id, { transaction, raw: true });

            if (!brokerRefresh) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker refresh entry not found!");
            }

            let response = null;

            if (brokerRefresh?.mode === 'PRO') {
                response = await this.UpdateBrokerageForProMode(req, transaction)
            } else {
                response = await this.UpdateBrokerageForNormalMode(req, transaction)
            }

            if (response.error) {
                await transaction.rollback();
                return response
            } else {

                let last_update = await moment().format('YYYY-MM-DD HH:mm:ss')
                let refresh_count = Number(brokerRefresh) + 1

                await BrokerRefresh.update({ last_update, refresh_count }, { where: { id: broker_refresh_id }, transaction });

                await transaction.commit();
                return response
            }


        } catch (error: any) {
            console.error("Update broker refresh error:", error);
            if (transaction && !transaction?.finished) {
                try { await transaction.rollback(); } catch { }
            }
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async UpdateBrokerageForNormalMode(req: any, transaction: any) {

        try {
            const { broker_refresh_id } = req.body;

            const brokerRefresh = await BrokerRefresh.findByPk(broker_refresh_id, { transaction, raw: true });

            if (!brokerRefresh) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker refresh entry not found!");
            }

            const broker_details = await BrokerDetails.findOne({ where: { user_id: brokerRefresh?.client_id, broker_id: brokerRefresh?.broker_id }, raw: true, transaction });

            if (!broker_details) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker not connected to client!");
            }

            let valan_id = brokerRefresh?.valan_id;

            const find_valan = await Valan.findOne({ where: { id: valan_id }, raw: true, transaction });

            if (!find_valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not exists!');
            }

            const find_market = await MarketAccess.findOne({ where: { id: find_valan?.market_id }, raw: true, transaction });

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Market not exists!');
            }

            const getValanCondition = () => {
                const startOfDay = moment(find_valan.start_date).startOf('day').toDate();
                const endOfDay = moment(find_valan.end_date).endOf('day').toDate();
                return { [Op.between]: [startOfDay, endOfDay] };
            };

            const users = await Users.findAll({
                where: {
                    id: brokerRefresh?.client_id,
                    account_type_id: db_config.ROLE.CLIENT
                },
                // where: { id: { [Op.in]: find_users?.map((el) => el.user_id) }, account_type_id: db_config.ROLE.CLIENT },
                transaction,
                raw: true
            });

            let mode = brokerRefresh?.mode;

            let sell_transaction = await SellTransaction.findAll({ where: { mode }, raw: true });
            let buy_transaction = await BuyTransaction.findAll({ where: { mode }, raw: true });

            let updatedCount = 0;
            // Track user-wise final amounts
            const userFinalAmounts: Map<number, { username: string, amount: number, pro_amount: number, normal_amount: number }> = new Map();

            const upsertFinalAmount = (
                userId: number,
                username: string,
                deltas: { amount?: number; pro_amount?: number; normal_amount?: number }
            ) => {
                const key = Number(userId);
                if (!key) return;
                const existing = userFinalAmounts.get(key);
                userFinalAmounts.set(key, {
                    username: existing?.username || username || 'Unknown',
                    amount: (existing?.amount || 0) + (deltas.amount || 0),
                    pro_amount: (existing?.pro_amount || 0) + (deltas.pro_amount || 0),
                    normal_amount: (existing?.normal_amount || 0) + (deltas.normal_amount || 0),
                });
            };

            for (let index = 0; index < users.length; index++) {
                const client = users[index];
                let find_brokerage: any = null;
                const old_script_bill_client = await this.getScriptWiseBillService({ valan_id, user_id: client?.id }, transaction);
                const old_difference = await this.calculateModeWisePnL(old_script_bill_client?.data);

                if (mode === 'PRO') {
                    const user = await ProUsers.findOne({ where: { user_id: client?.id } });
                    find_brokerage = await ProBrokerageDetails.findOne({ where: { user_id: user?.id, exchange: find_market?.name }, raw: true });
                } else {
                    find_brokerage = await BrokerageDetails.findOne({ where: { user_id: client?.id, exchange: find_market?.name }, raw: true });
                }

                const brokerage_type = (find_brokerage?.brokerage_type || '').toUpperCase();
                const intraday_comm = find_brokerage ? parseFloat(find_brokerage.intraday_comm || '0') : 0;

                const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number, lot_size: number) => {
                    if (!brokerage_type || orderQty <= 0) {
                        return 0;
                    }

                    let amount = 0;
                    if (brokerage_type === 'PERCENT') {
                        amount = (intraday_comm / 100) * tradePrice * orderQty;
                    } else if (brokerage_type === 'LOT') {
                        const lotSize = lot_size || 1;
                        const lots = orderQty / lotSize;
                        amount = intraday_comm * lots;
                    } else if (brokerage_type === 'FIX') {
                        amount = intraday_comm;
                    }

                    if (amount <= 0) {
                        return 0;
                    }

                    return await Handler.roundUpValue(amount, 'round');
                };

                const all_orders = await Order.findAll({
                    where: {
                        user_id: client?.id,
                        market_id: find_valan?.market_id,
                        createdAt: await getValanCondition(),
                        mode
                    },
                    raw: true,
                    transaction
                });

                const updatedScriptWiseBillIds = new Set<number>();

                for (let index = 0; index < all_orders.length; index++) {
                    const order = all_orders[index];

                    // Use price from order as live_price
                    const live_price = order?.price;
                    const quantity = order?.quantity;
                    const lot_size = order?.lot_size;

                    // Calculate new brokerage with live_price
                    let new_brokerage = await calculateBrokerageForOrder(quantity, live_price, lot_size);

                    // Calculate net_rate and net_amount
                    let net_rate = 0;
                    let net_amount = 0;
                    let total_rate = live_price * quantity;

                    if (order?.order_type === 'BUY') {
                        // For BUY: net_rate = total_rate + brokerage, then divide by quantity
                        net_amount = total_rate + new_brokerage;
                        net_rate = net_amount / quantity;
                    } else {
                        // For SELL: net_rate = total_rate - brokerage, then divide by quantity
                        net_amount = total_rate - new_brokerage;
                        net_rate = net_amount / quantity;
                    }

                    // Round values
                    net_rate = await Handler.roundUpValue(net_rate, 'round');
                    net_amount = await Handler.roundUpValue(net_amount, 'round');
                    total_rate = await Handler.roundUpValue(total_rate, 'round');

                    let bill_transaction = null;

                    if (order?.order_type === 'BUY') {
                        bill_transaction = await buy_transaction.find((el) => el.order_id == order?.id);

                        if (bill_transaction && Number(bill_transaction?.brokerage) != Number(new_brokerage)) {
                            console.log('Difference found in BUY order:', {
                                order_id: order?.id,
                                old_brokerage: Number(bill_transaction.brokerage),
                                new_brokerage: Number(new_brokerage),
                                old_net_rate: Number(bill_transaction.net_rate),
                                new_net_rate: net_rate,
                                old_net_amount: Number(bill_transaction.net_amount),
                                new_net_amount: net_amount
                            });

                            await Order.update({ net_price: net_rate, net_amount: net_amount, base_price: net_amount, brokerage: new_brokerage }, { where: { id: order?.id }, transaction })

                            if (Number(new_brokerage) - Number(order?.brokerage) > 0) {
                                let credits = await Handler.assignBrokerageSelectedBroker(client?.id?.toString(), brokerRefresh?.broker_id, Number(new_brokerage) - Number(order?.brokerage), brokerage_type, lot_size?.toString(), find_brokerage?.exchange, order?.quantity, mode, transaction)

                                if (credits?.status) {
                                    let data = credits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            } else {
                                const debits = await Handler.debitBrokerageSelectedBroker(client?.id, brokerRefresh?.broker_id, Math.abs(Number(new_brokerage) - Number(order?.brokerage)), brokerage_type, lot_size, find_brokerage?.exchange, order?.quantity, mode, transaction)

                                if (debits?.status) {
                                    let data = debits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: -element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            }

                            // Update BuyTransaction
                            await BuyTransaction.update(
                                {
                                    total_rate: net_rate,
                                    net_rate: net_rate,
                                    net_amount: net_amount,
                                    brokerage: new_brokerage
                                },
                                {
                                    where: { id: bill_transaction.id },
                                    transaction
                                }
                            );
                            updatedScriptWiseBillIds.add(bill_transaction.script_wise_bill_id);
                            updatedCount++;
                        }
                    } else {
                        bill_transaction = await sell_transaction.find((el) => el.order_id == order?.id);

                        if (bill_transaction && Number(bill_transaction?.brokerage) != Number(new_brokerage)) {
                            console.log('Difference found in SELL order:', {
                                order_id: order?.id,
                                old_brokerage: Number(bill_transaction.brokerage),
                                new_brokerage: Number(new_brokerage),
                                old_net_rate: Number(bill_transaction.net_rate),
                                new_net_rate: net_rate,
                                old_net_amount: Number(bill_transaction.net_amount),
                                new_net_amount: net_amount
                            });

                            await Order.update({ net_price: net_rate, net_amount: net_amount, base_price: net_amount, brokerage: new_brokerage }, { where: { id: order?.id }, transaction })

                            if (Number(new_brokerage) - Number(order?.brokerage) > 0) {
                                let credits = await Handler.assignBrokerageSelectedBroker(client?.id?.toString(), brokerRefresh?.broker_id, Number(new_brokerage) - Number(order?.brokerage), brokerage_type, lot_size?.toString(), find_brokerage?.exchange, order?.quantity, mode, transaction)

                                if (credits?.status) {
                                    let data = credits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            } else {
                                const debits = await Handler.debitBrokerageSelectedBroker(client?.id, brokerRefresh?.broker_id, Math.abs(Number(new_brokerage) - Number(order?.brokerage)), brokerage_type, lot_size, find_brokerage?.exchange, order?.quantity, mode, transaction)

                                if (debits?.status) {
                                    let data = debits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: -element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            }

                            // Update SellTransaction
                            await SellTransaction.update(
                                {
                                    total_rate: net_rate,
                                    net_rate: net_rate,
                                    net_amount: net_amount,
                                    brokerage: new_brokerage
                                },
                                {
                                    where: { id: bill_transaction.id },
                                    transaction
                                }
                            );
                            updatedScriptWiseBillIds.add(bill_transaction.script_wise_bill_id);
                            updatedCount++;
                        }
                    }
                }

                // ========================================
                // UPDATE SCRIPT_WISE_BILL AFTER BROKERAGE UPDATES
                // ========================================

                // Get all unique script_wise_bill_ids from updated transactions

                // for (let index = 0; index < all_orders.length; index++) {
                //     const order = all_orders[index];

                //     if (order?.order_type === 'BUY') {
                //         const bill_transaction = await buy_transaction.find((el) => el.order_id == order?.id);
                //         if (bill_transaction) {
                //             updatedScriptWiseBillIds.add(bill_transaction.script_wise_bill_id);
                //         }
                //     } else {
                //         const bill_transaction = await sell_transaction.find((el) => el.order_id == order?.id);
                //         if (bill_transaction) {
                //             updatedScriptWiseBillIds.add(bill_transaction.script_wise_bill_id);
                //         }
                //     }
                // }

                // Update each affected script_wise_bill record
                for (const scriptWiseBillId of updatedScriptWiseBillIds) {
                    // Fetch all buy transactions for this script_wise_bill
                    const buyTransactions = await BuyTransaction.findAll({
                        where: { script_wise_bill_id: scriptWiseBillId },
                        transaction
                    });

                    // Fetch all sell transactions for this script_wise_bill
                    const sellTransactions = await SellTransaction.findAll({
                        where: { script_wise_bill_id: scriptWiseBillId },
                        transaction
                    });

                    // Calculate buy totals
                    let total_buy_lots = 0;
                    let total_buy_rate = 0;
                    let total_buy_net_rate = 0;
                    let total_buy_amount = 0;

                    buyTransactions.forEach(bt => {
                        total_buy_lots += Number(bt.lot_size);
                        total_buy_rate += Number(bt.total_rate) * Number(bt.quantity);
                        total_buy_net_rate += Number(bt.net_rate) * Number(bt.quantity);
                        total_buy_amount += Number(bt.net_amount);
                    });

                    // Calculate sell totals
                    let total_sell_lots = 0;
                    let total_sell_rate = 0;
                    let total_sell_net_rate = 0;
                    let total_sell_amount = 0;

                    sellTransactions.forEach(st => {
                        total_sell_lots += Number(st.lot_size);
                        total_sell_rate += Number(st.total_rate) * Number(st.quantity);
                        total_sell_net_rate += Number(st.net_rate) * Number(st.quantity);
                        total_sell_amount += Number(st.net_amount);
                    });

                    // Calculate profit/loss
                    const profit_loss = total_sell_amount - total_buy_amount;

                    // Round all values
                    total_buy_lots = await Handler.roundUpValue(total_buy_lots, 'round');
                    total_buy_rate = await Handler.roundUpValue(total_buy_rate, 'round');
                    total_buy_net_rate = await Handler.roundUpValue(total_buy_net_rate, 'round');
                    total_buy_amount = await Handler.roundUpValue(total_buy_amount, 'round');
                    total_sell_lots = await Handler.roundUpValue(total_sell_lots, 'round');
                    total_sell_rate = await Handler.roundUpValue(total_sell_rate, 'round');
                    total_sell_net_rate = await Handler.roundUpValue(total_sell_net_rate, 'round');
                    total_sell_amount = await Handler.roundUpValue(total_sell_amount, 'round');
                    const rounded_profit_loss = await Handler.roundUpValue(profit_loss, 'round');

                    // Update script_wise_bill
                    await ScriptWiseBill.update(
                        {
                            total_buy_lots,
                            total_buy_rate,
                            total_buy_net_rate,
                            total_buy_amount,
                            total_sell_lots,
                            total_sell_rate,
                            total_sell_net_rate,
                            total_sell_amount,
                            profit_loss: rounded_profit_loss
                        },
                        {
                            where: { id: scriptWiseBillId },
                            transaction
                        }
                    );

                    console.log(`Updated script_wise_bill ID ${scriptWiseBillId}:`, {
                        total_buy_amount,
                        total_sell_amount,
                        profit_loss: rounded_profit_loss
                    });
                }

                console.log(`Updated ${updatedScriptWiseBillIds.size} script_wise_bill records`);


                // ========================================
                // RECALCULATE P&L AFTER BROKERAGE UPDATES
                // ========================================
                const script_bill_client = await this.getScriptWiseBillService({ valan_id, user_id: client?.id }, transaction);
                const difference = await this.calculateModeWisePnL(script_bill_client?.data);

                let total_old_deference = old_difference.normal_pnl + old_difference.pro_pnl;
                let total_new_deference = difference.normal_pnl + difference.pro_pnl;
                let net_profit_loss = total_new_deference - total_old_deference;

                // ========================================
                // CALCULATE MODE-WISE P&L FROM UPDATED ORDERS
                // ========================================
                //@ts-ignore
                let { pro_profit_loss, normal_profit_loss } = this.calculateModeWiseProfitLoss(all_orders);

                // Adjust for any rounding differences
                const modeWiseTotal = pro_profit_loss + normal_profit_loss;
                if (Math.abs(modeWiseTotal - net_profit_loss) > 0.01) {
                    const variance = net_profit_loss - modeWiseTotal;
                    normal_profit_loss += variance;
                }

                console.log('Client P&L Details:', {
                    client_id: client?.id,
                    net_profit_loss,
                    pro_profit_loss,
                    normal_profit_loss,
                    old_total: total_old_deference,
                    new_total: total_new_deference
                });

                if (net_profit_loss != 0) {
                    const partnership = await Handler.getAllUplineUsersPartnership(client?.id);

                    const client_wallet: any = await UserWallet.findOne({
                        where: { user_id: client?.id },
                        transaction
                    });

                    await UserWallet.update({
                        balance: net_profit_loss >= 0 ? (Number(client_wallet.balance) + net_profit_loss) : (Number(client_wallet.balance) - Math.abs(net_profit_loss))
                    }, { where: { user_id: client?.id }, transaction });

                    await UserWalletHistory.create({
                        user_id: client?.id,
                        amount: Math.abs(net_profit_loss),
                        transaction_type: net_profit_loss >= 0 ? 'CREDIT' : 'DEBIT',
                        description: `Pnl Credit(Broker Refresh)`,
                        user_mode: mode
                    }, { transaction });

                    upsertFinalAmount(client?.id, client?.username, {
                        amount: net_profit_loss,
                        pro_amount: pro_profit_loss,
                        normal_amount: normal_profit_loss
                    });

                    // Find all broker details for this client OUTSIDE the partner loop
                    const allBrokerDetails = await BrokerDetails.findAll({
                        where: {
                            user_id: client.id,
                            broker_id: brokerRefresh?.broker_id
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
                                        book_name: 'BROKER REFRESH',
                                        valan_id: valan_id,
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
                                book_name: 'BROKER REFRESH',
                                valan_id: valan_id,
                                transaction_type: partnerTransactionType,
                                remarks: partnerDescription,
                                remark_link : `/ledger-report/${valan_id}/${partner.user_id}`,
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
                                    valan_id: valan_id,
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
            }

            // ========================================
            // FINAL STEP: Update Ledger for All Users (if needed)
            // ========================================
            // Add ledger update logic here similar to generateBillService if required

            console.log('Updating ledgers for users:', Array.from(userFinalAmounts.entries()));

            for (const [userId, amounts] of userFinalAmounts.entries()) {
                const userLedger = await UserLedger.findOne({
                    where: { user_id: userId },
                    transaction
                });

                if (userLedger) {
                    const currentLedgerBalance = Number(userLedger.balance);

                    // Client profit = negative amount (they get debited)
                    // Client loss = positive amount (they get credited)
                    const ledgerAdjustment = amounts.amount; // Invert for ledger perspective
                    const newLedgerBalance = currentLedgerBalance + ledgerAdjustment;

                    await UserLedger.update(
                        { balance: newLedgerBalance },
                        { where: { user_id: userId }, transaction }
                    );

                    // Create ledger history entry
                    const transactionType = ledgerAdjustment > 0 ? 'CREDIT' : 'DEBIT';
                    const absoluteAmount = Math.abs(ledgerAdjustment);

                    let description = '';
                    if (amounts.amount < 0) {
                        description = `Bill settlement - Client profit (Pro: ${Math.abs(amounts.pro_amount).toFixed(2)}, Normal: ${Math.abs(amounts.normal_amount).toFixed(2)})`;
                    } else {
                        description = `Bill settlement - Client loss (Pro: ${Math.abs(amounts.pro_amount).toFixed(2)}, Normal: ${Math.abs(amounts.normal_amount).toFixed(2)})`;
                    }

                    await UserLedgerHistory.create({
                        user_id: userId,
                        amount: absoluteAmount,
                        transaction_type: transactionType,
                        description: description,
                        user_mode: mode
                    }, { transaction });

                    console.log(`Updated ledger for user ${amounts.username} (ID: ${userId}):`, {
                        old_balance: currentLedgerBalance,
                        adjustment: ledgerAdjustment,
                        new_balance: newLedgerBalance,
                        client_pnl: amounts.amount,
                        pro_amount: amounts.pro_amount,
                        normal_amount: amounts.normal_amount
                    });
                } else {
                    console.warn(`No ledger found for user ${userId} (${amounts.username})`);
                }
            }


            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                `Broker refresh completed successfully! Updated ${updatedCount} transactions.`,
                { broker_refresh_id, updated_transactions: updatedCount }
            );

        } catch (error: any) {
            console.error("Update Normal broker refresh error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async UpdateBrokerageForProMode(req: any, transaction: any) {

        try {
            const { broker_refresh_id } = req.body;

            const brokerRefresh = await BrokerRefresh.findByPk(broker_refresh_id, { transaction, raw: true });

            if (!brokerRefresh) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker refresh entry not found!");
            }

            const find_pro_broker = await ProUsers.findOne({ where: { user_id: brokerRefresh?.broker_id }, raw: true, transaction })

            if (!find_pro_broker) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Pro broker not found!");
            }

            const find_pro_client = await ProUsers.findOne({ where: { user_id: brokerRefresh?.client_id }, raw: true, transaction })

            //@ts-ignore
            let pro_broker_id = find_pro_broker?.id

            const broker_details = await ProBrokerDetails.findOne({ where: { user_id: find_pro_client?.id, broker_id: find_pro_broker?.id }, raw: true, transaction });

            if (!broker_details) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker not connected to client!");
            }


            let valan_id = brokerRefresh?.valan_id;

            const find_valan = await Valan.findOne({ where: { id: valan_id }, raw: true, transaction });

            if (!find_valan) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Valan not exists!');
            }

            const find_market = await MarketAccess.findOne({ where: { id: find_valan?.market_id }, raw: true, transaction });

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Market not exists!');
            }

            const getValanCondition = () => {
                const startOfDay = moment(find_valan.start_date).startOf('day').toDate();
                const endOfDay = moment(find_valan.end_date).endOf('day').toDate();
                return { [Op.between]: [startOfDay, endOfDay] };
            };

            const users = await ProUsers.findAll({
                where: {
                    user_id: brokerRefresh?.client_id,
                    account_type_id: db_config.ROLE.CLIENT
                },
                transaction,
                raw: true
            });

            let mode = 'PRO';

            let sell_transaction = await SellTransaction.findAll({ where: { mode }, raw: true });
            let buy_transaction = await BuyTransaction.findAll({ where: { mode }, raw: true });

            let updatedCount = 0;
            // Track user-wise final amounts
            const userFinalAmounts: Map<number, { username: string, amount: number, pro_amount: number, normal_amount: number }> = new Map();

            const upsertFinalAmount = (userId: number, username: string, deltas: { amount?: number; pro_amount?: number; normal_amount?: number }) => {
                const key = Number(userId);
                if (!key) return;
                const existing = userFinalAmounts.get(key);
                userFinalAmounts.set(key, {
                    username: existing?.username || username || 'Unknown',
                    amount: (existing?.amount || 0) + (deltas.amount || 0),
                    pro_amount: (existing?.pro_amount || 0) + (deltas.pro_amount || 0),
                    normal_amount: (existing?.normal_amount || 0) + (deltas.normal_amount || 0),
                });
            };

            for (let index = 0; index < users.length; index++) {
                const client = users[index];
                const old_script_bill_client = await this.getScriptWiseBillService({ valan_id, user_id: client?.user_id }, transaction);
                const old_difference = await this.calculateModeWisePnL(old_script_bill_client?.data);

                let find_brokerage: any = await ProBrokerageDetails.findOne({ where: { user_id: client?.id, exchange: find_market?.name }, raw: true });

                const brokerage_type = (find_brokerage?.brokerage_type || '').toUpperCase();
                const intraday_comm = find_brokerage ? parseFloat(find_brokerage.intraday_comm || '0') : 0;

                const calculateBrokerageForOrder = async (orderQty: number, tradePrice: number, lot_size: number) => {
                    if (!brokerage_type || orderQty <= 0) {
                        return 0;
                    }

                    let amount = 0;
                    if (brokerage_type === 'PERCENT') {
                        amount = (intraday_comm / 100) * tradePrice * orderQty;
                    } else if (brokerage_type === 'LOT') {
                        const lotSize = lot_size || 1;
                        const lots = orderQty / lotSize;
                        amount = intraday_comm * lots;
                    } else if (brokerage_type === 'FIX') {
                        amount = intraday_comm;
                    }

                    if (amount <= 0) {
                        return 0;
                    }

                    return await Handler.roundUpValue(amount, 'round');
                };

                const all_orders = await Order.findAll({
                    where: {
                        user_id: client?.user_id,
                        market_id: find_valan?.market_id,
                        createdAt: await getValanCondition(),
                        mode
                    },
                    raw: true,
                    transaction
                });

                const updatedScriptWiseBillIds = new Set<number>();

                for (let index = 0; index < all_orders.length; index++) {
                    const order = all_orders[index];

                    // Use price from order as live_price
                    const live_price = order?.price;
                    const quantity = order?.quantity;
                    const lot_size = order?.lot_size;

                    // Calculate new brokerage with live_price
                    let new_brokerage = await calculateBrokerageForOrder(quantity, live_price, lot_size);

                    // Calculate net_rate and net_amount
                    let net_rate = 0;
                    let net_amount = 0;
                    let total_rate = live_price * quantity;

                    if (order?.order_type === 'BUY') {
                        // For BUY: net_rate = total_rate + brokerage, then divide by quantity
                        net_amount = total_rate + new_brokerage;
                        net_rate = net_amount / quantity;
                    } else {
                        // For SELL: net_rate = total_rate - brokerage, then divide by quantity
                        net_amount = total_rate - new_brokerage;
                        net_rate = net_amount / quantity;
                    }

                    // Round values
                    net_rate = await Handler.roundUpValue(net_rate, 'round');
                    net_amount = await Handler.roundUpValue(net_amount, 'round');
                    total_rate = await Handler.roundUpValue(total_rate, 'round');

                    let bill_transaction = null;

                    if (order?.order_type === 'BUY') {
                        bill_transaction = await buy_transaction.find((el) => el.order_id == order?.id);

                        if (bill_transaction && Number(bill_transaction?.brokerage) != Number(new_brokerage)) {
                            console.log('Difference found in BUY order:', {
                                order_id: order?.id,
                                old_brokerage: Number(bill_transaction.brokerage),
                                new_brokerage: Number(new_brokerage),
                                old_net_rate: Number(bill_transaction.net_rate),
                                new_net_rate: net_rate,
                                old_net_amount: Number(bill_transaction.net_amount),
                                new_net_amount: net_amount
                            });

                            await Order.update({ net_price: net_rate, net_amount: net_amount, base_price: net_amount, brokerage: new_brokerage }, { where: { id: order?.id }, transaction })

                            if (Number(new_brokerage) - Number(order?.brokerage) > 0) {
                                let credits = await Handler.assignBrokerageSelectedBroker(client?.id?.toString(), brokerRefresh?.broker_id, Number(new_brokerage) - Number(order?.brokerage), brokerage_type, lot_size?.toString(), find_brokerage?.exchange, order?.quantity, mode, transaction)
                                console.log('buy transaction credit brokerage log:', credits)
                                if (credits?.status) {
                                    let data = credits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            } else {
                                const debits = await Handler.debitBrokerageSelectedBroker(client?.id, brokerRefresh?.broker_id, Math.abs(Number(new_brokerage) - Number(order?.brokerage)), brokerage_type, lot_size, find_brokerage?.exchange, order?.quantity, mode, transaction)
                                console.log('buy transaction debit brokerage log:', debits)
                                if (debits?.status) {
                                    let data = debits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: -element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            }

                            // Update BuyTransaction
                            await BuyTransaction.update(
                                {
                                    total_rate: net_rate,
                                    net_rate: net_rate,
                                    net_amount: net_amount,
                                    brokerage: new_brokerage
                                },
                                {
                                    where: { id: bill_transaction.id },
                                    transaction
                                }
                            );
                            updatedScriptWiseBillIds.add(bill_transaction.script_wise_bill_id);
                            updatedCount++;
                        }
                    } else {
                        bill_transaction = await sell_transaction.find((el) => el.order_id == order?.id);

                        if (bill_transaction && Number(bill_transaction?.brokerage) != Number(new_brokerage)) {
                            console.log('Difference found in SELL order:', {
                                order_id: order?.id,
                                old_brokerage: Number(bill_transaction.brokerage),
                                new_brokerage: Number(new_brokerage),
                                old_net_rate: Number(bill_transaction.net_rate),
                                new_net_rate: net_rate,
                                old_net_amount: Number(bill_transaction.net_amount),
                                new_net_amount: net_amount
                            });

                            await Order.update({ net_price: net_rate, net_amount: net_amount, base_price: net_amount, brokerage: new_brokerage }, { where: { id: order?.id }, transaction })

                            if (Number(new_brokerage) - Number(order?.brokerage) > 0) {
                                let credits = await Handler.assignBrokerageSelectedBroker(client?.id?.toString(), brokerRefresh?.broker_id, Number(new_brokerage) - Number(order?.brokerage), brokerage_type, lot_size?.toString(), find_brokerage?.exchange, order?.quantity, mode, transaction)
                                console.log('sell transaction credit brokerage log:', credits)

                                if (credits?.status) {
                                    let data = credits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            } else {
                                const debits = await Handler.debitBrokerageSelectedBroker(client?.id, brokerRefresh?.broker_id, Math.abs(Number(new_brokerage) - Number(order?.brokerage)), brokerage_type, lot_size, find_brokerage?.exchange, order?.quantity, mode, transaction)
                                console.log('sell transaction debit brokerage log:', debits)

                                if (debits?.status) {
                                    let data = debits?.data || []

                                    for (let index = 0; index < data.length; index++) {
                                        const element = data[index];

                                        upsertFinalAmount(element?.user_id, '', {
                                            amount: -element?.amount,
                                            pro_amount: 0,
                                            normal_amount: 0
                                        });

                                    }

                                }

                            }

                            // Update SellTransaction
                            await SellTransaction.update(
                                {
                                    total_rate: net_rate,
                                    net_rate: net_rate,
                                    net_amount: net_amount,
                                    brokerage: new_brokerage
                                },
                                {
                                    where: { id: bill_transaction.id },
                                    transaction
                                }
                            );
                            updatedScriptWiseBillIds.add(bill_transaction.script_wise_bill_id);
                            updatedCount++;
                        }
                    }
                }

                // Update each affected script_wise_bill record
                for (const scriptWiseBillId of updatedScriptWiseBillIds) {
                    // Fetch all buy transactions for this script_wise_bill
                    const buyTransactions = await BuyTransaction.findAll({
                        where: { script_wise_bill_id: scriptWiseBillId },
                        transaction
                    });

                    // Fetch all sell transactions for this script_wise_bill
                    const sellTransactions = await SellTransaction.findAll({
                        where: { script_wise_bill_id: scriptWiseBillId },
                        transaction
                    });

                    // Calculate buy totals
                    let total_buy_lots = 0;
                    let total_buy_rate = 0;
                    let total_buy_net_rate = 0;
                    let total_buy_amount = 0;

                    buyTransactions.forEach(bt => {
                        total_buy_lots += Number(bt.lot_size);
                        total_buy_rate += Number(bt.total_rate) * Number(bt.quantity);
                        total_buy_net_rate += Number(bt.net_rate) * Number(bt.quantity);
                        total_buy_amount += Number(bt.net_amount);
                    });

                    // Calculate sell totals
                    let total_sell_lots = 0;
                    let total_sell_rate = 0;
                    let total_sell_net_rate = 0;
                    let total_sell_amount = 0;

                    sellTransactions.forEach(st => {
                        total_sell_lots += Number(st.lot_size);
                        total_sell_rate += Number(st.total_rate) * Number(st.quantity);
                        total_sell_net_rate += Number(st.net_rate) * Number(st.quantity);
                        total_sell_amount += Number(st.net_amount);
                    });

                    // Calculate profit/loss
                    const profit_loss = total_sell_amount - total_buy_amount;

                    // Round all values
                    total_buy_lots = await Handler.roundUpValue(total_buy_lots, 'round');
                    total_buy_rate = await Handler.roundUpValue(total_buy_rate, 'round');
                    total_buy_net_rate = await Handler.roundUpValue(total_buy_net_rate, 'round');
                    total_buy_amount = await Handler.roundUpValue(total_buy_amount, 'round');
                    total_sell_lots = await Handler.roundUpValue(total_sell_lots, 'round');
                    total_sell_rate = await Handler.roundUpValue(total_sell_rate, 'round');
                    total_sell_net_rate = await Handler.roundUpValue(total_sell_net_rate, 'round');
                    total_sell_amount = await Handler.roundUpValue(total_sell_amount, 'round');
                    const rounded_profit_loss = await Handler.roundUpValue(profit_loss, 'round');

                    // Update script_wise_bill
                    await ScriptWiseBill.update(
                        {
                            total_buy_lots,
                            total_buy_rate,
                            total_buy_net_rate,
                            total_buy_amount,
                            total_sell_lots,
                            total_sell_rate,
                            total_sell_net_rate,
                            total_sell_amount,
                            profit_loss: rounded_profit_loss
                        },
                        {
                            where: { id: scriptWiseBillId },
                            transaction
                        }
                    );

                    console.log(`Updated script_wise_bill ID ${scriptWiseBillId}:`, {
                        total_buy_amount,
                        total_sell_amount,
                        profit_loss: rounded_profit_loss
                    });
                }

                console.log(`Updated ${updatedScriptWiseBillIds.size} script_wise_bill records`);


                // ========================================
                // RECALCULATE P&L AFTER BROKERAGE UPDATES
                // ========================================
                const script_bill_client = await this.getScriptWiseBillService({ valan_id, user_id: client?.user_id }, transaction);
                const difference = await this.calculateModeWisePnL(script_bill_client?.data);

                let total_old_deference = old_difference.normal_pnl + old_difference.pro_pnl;
                let total_new_deference = difference.normal_pnl + difference.pro_pnl;
                let net_profit_loss = total_new_deference - total_old_deference;

                // ========================================
                // CALCULATE MODE-WISE P&L FROM UPDATED ORDERS
                // ========================================
                //@ts-ignore
                let { pro_profit_loss, normal_profit_loss } = this.calculateModeWiseProfitLoss(all_orders);

                // Adjust for any rounding differences
                const modeWiseTotal = pro_profit_loss + normal_profit_loss;
                if (Math.abs(modeWiseTotal - net_profit_loss) > 0.01) {
                    const variance = net_profit_loss - modeWiseTotal;
                    normal_profit_loss += variance;
                }

                console.log('Client P&L Details:', {
                    client_id: client?.user_id,
                    net_profit_loss,
                    pro_profit_loss,
                    normal_profit_loss,
                    old_total: total_old_deference,
                    new_total: total_new_deference
                });

                // ========================================
                // Net PNL
                // ========================================

                if (net_profit_loss != 0) {
                    const partnership = await Handler.getAllUplineProUsersPartnership(client?.user_id);
                    const client_wallet: any = await UserWallet.findOne({
                        where: { user_id: client?.user_id },
                        transaction
                    });

                    await UserWallet.update({
                        balance: net_profit_loss >= 0 ? (Number(client_wallet.balance) + net_profit_loss) : (Number(client_wallet.balance) - Math.abs(net_profit_loss))
                    }, { where: { user_id: client?.user_id }, transaction });

                    await UserWalletHistory.create({
                        user_id: client?.user_id,
                        amount: Math.abs(net_profit_loss),
                        transaction_type: net_profit_loss >= 0 ? 'CREDIT' : 'DEBIT',
                        description: `Pnl Credit(Broker Refresh)`,
                        user_mode: mode
                    }, { transaction });

                    upsertFinalAmount(client?.user_id, client?.username, {
                        amount: net_profit_loss,
                        pro_amount: pro_profit_loss,
                        normal_amount: normal_profit_loss
                    });

                    // Find all broker details for this client OUTSIDE the partner loop
                    const allBrokerDetails = await ProBrokerDetails.findAll({
                        where: {
                            user_id: client.id,
                            broker_id: pro_broker_id
                        },
                        raw: true,
                        transaction
                    });

                    // Collect all unique broker_ids
                    const brokerIds = [...new Set(allBrokerDetails.map(bd => bd.broker_id))];

                    // Fetch all broker users at once
                    const brokerUsers = await ProUsers.findAll({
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
                                return broker && broker.created_by === partner.id;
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

                                const find_normal_broker: any = await ProUsers.findOne({ where: { id: brokerDetail.broker_id }, raw: true, transaction })

                                brokerDistributions.push({
                                    broker_user_id: find_normal_broker.user_id,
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
                                    where: { user_id: brokerDist.broker_user_id },
                                    transaction
                                });
                                const broker_ledger = await UserLedger.findOne({
                                    where: { user_id: brokerDist.broker_user_id },
                                    transaction
                                });

                                if (broker_wallet && broker_ledger) {
                                    const brokerLastBill = await UplineBill.findOne({
                                        where: { user_id: brokerDist.broker_user_id },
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
                                        }, { where: { user_id: brokerDist.broker_user_id }, transaction });

                                        // Track final amount for broker
                                        upsertFinalAmount(brokerDist.broker_user_id, brokerUsername, {
                                            amount: -brokerDist.broker_amount,
                                            pro_amount: -brokerDist.pro_amount,
                                            normal_amount: -brokerDist.normal_amount
                                        });

                                        // Wallet history
                                        await UserWalletHistory.create({
                                            user_id: brokerDist.broker_user_id,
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
                                        }, { where: { user_id: brokerDist.broker_user_id }, transaction });

                                        // Track final amount for broker
                                        upsertFinalAmount(brokerDist.broker_user_id, brokerUsername, {
                                            amount: -brokerDist.broker_amount,
                                            pro_amount: -brokerDist.pro_amount,
                                            normal_amount: -brokerDist.normal_amount
                                        });

                                        // Wallet history
                                        await UserWalletHistory.create({
                                            user_id: brokerDist.broker_user_id,
                                            amount: brokerDebitAmount,
                                            transaction_type: 'DEBIT',
                                            description: brokerDescription,
                                            user_mode: partner?.mode
                                        }, { transaction });
                                    }

                                    // Create broker's upline bill entry
                                    await UplineBill.create({
                                        user_id: brokerDist.broker_user_id,
                                        client_id: partner?.user_id,
                                        tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
                                        book_name: 'BROKER REFRESH',
                                        valan_id: valan_id,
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
                                client_id: client?.user_id,
                                tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
                                book_name: 'BROKER REFRESH',
                                valan_id: valan_id,
                                transaction_type: partnerTransactionType,
                                remarks: partnerDescription,
                                remark_link : `/ledger-report/${valan_id}/${partner.user_id}`,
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
                                    client_id: client?.user_id,
                                    tr_date: moment().format('YYYY-MM-DD HH:mm:ssZ'),
                                    book_name: 'BROKER_SHARE',
                                    valan_id: valan_id,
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
            }

            // ========================================
            // FINAL STEP: Update Ledger for All Users (if needed)
            // ========================================
            // Add ledger update logic here similar to generateBillService if required

            console.log('Updating ledgers for users:', Array.from(userFinalAmounts.entries()));

            for (const [userId, amounts] of userFinalAmounts.entries()) {

                // const user = await ProUsers.findOne({ where: { id: user_id }, raw: true, transaction })
                // let userId = user?.user_id

                const userLedger = await UserLedger.findOne({
                    where: { user_id: userId },
                    transaction
                });

                if (userLedger) {
                    const currentLedgerBalance = Number(userLedger.balance);

                    // Client profit = negative amount (they get debited)
                    // Client loss = positive amount (they get credited)
                    const ledgerAdjustment = amounts.amount; // Invert for ledger perspective
                    const newLedgerBalance = currentLedgerBalance + ledgerAdjustment;

                    await UserLedger.update(
                        { balance: newLedgerBalance },
                        { where: { user_id: userId }, transaction }
                    );

                    // Create ledger history entry
                    const transactionType = ledgerAdjustment > 0 ? 'CREDIT' : 'DEBIT';
                    const absoluteAmount = Math.abs(ledgerAdjustment);

                    let description = '';
                    if (amounts.amount < 0) {
                        description = `Bill settlement - Client profit (Pro: ${Math.abs(amounts.pro_amount).toFixed(2)}, Normal: ${Math.abs(amounts.normal_amount).toFixed(2)})`;
                    } else {
                        description = `Bill settlement - Client loss (Pro: ${Math.abs(amounts.pro_amount).toFixed(2)}, Normal: ${Math.abs(amounts.normal_amount).toFixed(2)})`;
                    }

                    await UserLedgerHistory.create({
                        user_id: userId,
                        amount: absoluteAmount,
                        transaction_type: transactionType,
                        description: description,
                        user_mode: mode
                    }, { transaction });

                    console.log(`Updated ledger for user ${amounts.username} (ID: ${userId}):`, {
                        old_balance: currentLedgerBalance,
                        adjustment: ledgerAdjustment,
                        new_balance: newLedgerBalance,
                        client_pnl: amounts.amount,
                        pro_amount: amounts.pro_amount,
                        normal_amount: amounts.normal_amount
                    });
                } else {
                    console.warn(`No ledger found for user ${userId} (${amounts.username})`);
                }
            }


            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                `Broker refresh completed successfully! Updated ${updatedCount} transactions.`,
                { broker_refresh_id, updated_transactions: updatedCount }
            );

        } catch (error: any) {
            console.error("Update Normal broker refresh error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteBrokerRefreshService(req: any) {

        try {
            const { id } = req.params;

            if (!id) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'ID required!');

            const brokerRefresh = await BrokerRefresh.findByPk(id, { raw: true });

            if (!brokerRefresh) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Broker refresh entry not found!");
            }

            await await BrokerRefresh.destroy({ where: { id } });
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Broker refresh entry delete successfully!", brokerRefresh);

        } catch (error: any) {
            console.error("Delete broker refresh error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new BrokerRefreshService();
