import Handler from "../../../common/handler";
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import { BannedAndBlockedScript } from "../../../models/BannedAndBlockedScript";

class BlockedScriptService {

    async getBlockedScriptsService(req: any, reply: any) {
        try {

            const { page_no = 1, limit = 10 } = req?.query

            const userId = req.user?.id;

            if (!userId) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, "Unauthorized: User not found in request");

            const scripts = await BannedAndBlockedScript.findAndCountAll({
                order: [["createdAt", "DESC"]],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Blocked scripts fetched successfully", scripts);

        } catch (err: any) {
            console.error("Error fetching blocked scripts:", err);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }
}

export default new BlockedScriptService();