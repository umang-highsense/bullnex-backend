import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { AllToken } from "../../models/AllToken";
import { TokenToUse } from "../../models/TokenToUse";
import { Op } from 'sequelize';
import moment from 'moment';
import redis from "../../config/redis";

class CronService {

    async destroyTokenService(req: any) {
        try {

            const date = moment().format('YYYY-MM-DD');
            const destroy = await TokenToUse.destroy({ where: { expiry: { [Op.lt]: date } } });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Cron Exicuted!", null)

        } catch (error: any) {
            console.error("Destroy Token error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async cancelAllPendingOrdersService(req: any) {
        try {

            await redis.set("force_complete_pending_order:all_order_cancel_by_cron", "1", "EX", 30);
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Cron Exicuted! All Orders Canceled!", null)

        } catch (error: any) {
            console.error("Cancel All Pending Orders error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new CronService();
