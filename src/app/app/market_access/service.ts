import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { db } from "../../../config/db";
import { MarketAccess } from "../../../models/marketaccess";

class MarketAccessService {

    async getMarketAccess(req: any) {
        try {

            const markets = await MarketAccess.findAll({ attributes: ['id', 'name', 'is_open_for_watchlist'], order: [['id', 'ASC']], raw: true })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Market Data Fetch Successfully!", markets)

        } catch (error: any) {
            console.log('Get Market Access Error :- ', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
        }
    }

    async updateMarketAccessBlock(req: any, reply: any) {
        const transaction = await db.transaction();

        try {

            const { is_block, market_access_id } = req.body;

            if (typeof is_block !== "boolean") return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "is_block must be true or false");

            const marketAccess = await MarketAccess.findByPk(market_access_id, { transaction });

            if (!marketAccess) {
                await transaction.rollback();
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Market access not found");
            }

            marketAccess.is_block = is_block;
            await marketAccess.save({ transaction });

            await transaction.commit();
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Market access block updated to!", null)

        } catch (error: any) {
            await transaction.rollback();
            console.error("Error - Update Market Access Block :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

}

export default new MarketAccessService();