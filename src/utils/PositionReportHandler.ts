import redis from "../config/redis";
import { Order } from "../models/order";
import { PositionReport } from "../models/PositionReport";
import { TokenToUse } from "../models/TokenToUse";
import { Users } from "../models/users";
import moment from 'moment'

const positionUpdateCache = new Map<string, NodeJS.Timeout>();
const positionUpdateLocks = new Map<string, Promise<void>>();

export async function updatePositionReport(userId: number, instrument_token: string) {
    const executedOrders = await Order.findAll({
        where: { user_id: userId, instrument_token, status: "EXECUTED" },
        order: [["createdAt", "ASC"]],
        raw: true,
    });

    let currentBuyQty = 0;
    let currentBuyCost = 0;
    let currentSellQty = 0;
    let currentSellCost = 0;
    let realizedPL = 0;

    for (const order of executedOrders) {
        if (order.order_type === "BUY") {
            if (currentSellQty > 0) {
                const closeQty = Math.min(order.quantity, currentSellQty);
                const currentSellAvg = currentSellCost / currentSellQty;
                realizedPL += (currentSellAvg - order.price) * closeQty;

                currentSellQty -= closeQty;
                currentSellCost -= currentSellAvg * closeQty;

                const remainingBuyQty = order.quantity - closeQty;
                if (remainingBuyQty > 0) {
                    currentBuyQty += remainingBuyQty;
                    currentBuyCost += order.price * remainingBuyQty;
                }
            } else {
                currentBuyQty += order.quantity;
                currentBuyCost += order.price * order.quantity;
            }
        } else if (order.order_type === "SELL") {
            if (currentBuyQty > 0) {
                const closeQty = Math.min(order.quantity, currentBuyQty);
                const currentBuyAvg = currentBuyCost / currentBuyQty;
                realizedPL += (order.price - currentBuyAvg) * closeQty;

                currentBuyQty -= closeQty;
                currentBuyCost -= currentBuyAvg * closeQty;

                const remainingSellQty = order.quantity - closeQty;
                if (remainingSellQty > 0) {
                    currentSellQty += remainingSellQty;
                    currentSellCost += order.price * remainingSellQty;
                }
            } else {
                currentSellQty += order.quantity;
                currentSellCost += order.price * order.quantity;
            }
        }
    }

    const currentBuyAvg = currentBuyQty > 0 ? currentBuyCost / currentBuyQty : 0;
    const currentSellAvg = currentSellQty > 0 ? currentSellCost / currentSellQty : 0;
    const netQty = currentBuyQty - currentSellQty;

    let bea = 0;
    if (netQty !== 0) {
        bea = netQty > 0 ? currentBuyAvg : currentSellAvg;
    }

    const redisKey = `stock:${instrument_token}`;
    let currentRate = 0;
    try {
        const redisData = await redis.get(redisKey);
        if (redisData) {
            const parsed = JSON.parse(redisData);
            currentRate = Math.round(Number(parsed?.last_price ?? 0));
        }
    } catch (e) {
        console.warn(`Failed to parse redis data for ${redisKey}`);
    }

    let unrealizedPL = 0;
    if (netQty > 0) {
        unrealizedPL = (currentRate - currentBuyAvg) * netQty;
    } else if (netQty < 0) {
        unrealizedPL = (currentSellAvg - currentRate) * Math.abs(netQty);
    }

    const totalPL = realizedPL + unrealizedPL;
    const mtm = unrealizedPL;

    const existingReport = await PositionReport.findOne({
        where: { user_id: userId, instrument_token },
    });

    if (existingReport) {
        await PositionReport.update(
            {
                buy_qty: currentBuyQty,
                buy_avg: currentBuyAvg,
                sell_qty: currentSellQty,
                sell_avg: currentSellAvg,
                net_qty: netQty,
                bea,
                current_rate: currentRate,
                conv_rate: 0,
                mtm: netQty === 0 ? 0 : mtm, // MTM should be 0 for closed positions
                profit_or_loss: totalPL,
                status: netQty === 0 ? "CLOSED" : "OPEN",
            },
            { where: { user_id: userId, instrument_token } }
        );
    } else {
        const user = await Users.findOne({
            where: { id: userId },
            attributes: ["username"],
            raw: true,
        });
        if (!user) throw new Error("User not found");

        const find_segment = await TokenToUse.findOne({
            where: { instrument_token },
            attributes: ["segment"],
            raw: true,
        });
        if (!find_segment) {
            throw { success: null, error: { status: false, statusCode: 400, message: "Invalid Instrument Token Segment!" } };
        }

        await PositionReport.create({
            user_id: userId,
            client_name: user.username || "TODO",
            segment: find_segment.segment || "",
            instrument_token,
            buy_qty: currentBuyQty,
            buy_avg: currentBuyAvg,
            sell_qty: currentSellQty,
            sell_avg: currentSellAvg,
            net_qty: netQty,
            bea,
            current_rate: currentRate,
            conv_rate: 0,
            mtm: netQty === 0 ? 0 : mtm, // MTM should be 0 for closed positions
            profit_or_loss: totalPL,
            status: netQty === 0 ? "CLOSED" : "OPEN",
            close_date: netQty === 0 ? moment().format('YYYY-MM-DD') : null
        });
    }
}

export async function debouncedUpdatePositionReport(userId: number, instrument_token: string) {
    const cacheKey = `${userId}_${instrument_token}`;

    if (positionUpdateLocks.has(cacheKey)) {
        await positionUpdateLocks.get(cacheKey);
        return;
    }

    if (positionUpdateCache.has(cacheKey)) {
        clearTimeout(positionUpdateCache.get(cacheKey)!);
    }

    let resolveUpdate: (() => void) | undefined;
    const updatePromise = new Promise<void>((resolve) => {
        resolveUpdate = resolve;
    });
    positionUpdateLocks.set(cacheKey, updatePromise);

    const timeout = setTimeout(async () => {
        try {
            await updatePositionReport(userId, instrument_token);
        } catch (error) {
            console.error("Error in debounced position update:", error);
        } finally {
            positionUpdateCache.delete(cacheKey);
            positionUpdateLocks.delete(cacheKey);
            if (resolveUpdate) {
                resolveUpdate();
            }
        }
    }, 2000);

    positionUpdateCache.set(cacheKey, timeout);
}

export async function forceUpdatePositionReport(userId: number, instrument_token: string) {
    const cacheKey = `${userId}_${instrument_token}`;

    if (positionUpdateCache.has(cacheKey)) {
        clearTimeout(positionUpdateCache.get(cacheKey)!);
        positionUpdateCache.delete(cacheKey);
    }

    if (positionUpdateLocks.has(cacheKey)) {
        console.log("Waiting for existing position update to complete before force update");
        await positionUpdateLocks.get(cacheKey);
    }

    let resolveUpdate: (() => void) | undefined;

    const updatePromise = new Promise<void>((resolve) => {
        resolveUpdate = resolve;
    });
    positionUpdateLocks.set(cacheKey, updatePromise);

    try {
        await updatePositionReport(userId, instrument_token);
    } finally {
        positionUpdateLocks.delete(cacheKey);
        if (resolveUpdate) {
            resolveUpdate();
        }
    }
}

export function getPositionUpdateCacheStatus() {
    return {
        totalPending: positionUpdateCache.size,
        pendingUpdates: Array.from(positionUpdateCache.keys()),
    };
}
