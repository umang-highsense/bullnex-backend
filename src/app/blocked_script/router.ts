import { FastifyInstance } from "fastify";
import BlockedScriptService from "./service";
import { upload } from "../../middleware/uploadBlockedScript";
import handleAuthorization from "../../middleware/handleAuthorization";
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import isAdmin from "../../middleware/isAdmin";

class BlockedScriptRouter {
    public router(app: FastifyInstance) {
        this.initializeRoutes(app);
    }

    private async uploadBlockScript(req: any, res: any): Promise<void> {
        try {
            const result = await BlockedScriptService.uploadBlockScriptService(req, res);
            res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
        } catch (error) {
            console.error("Error in upload blocked script:", error);
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async getBlockedScripts(req: any, res: any): Promise<void> {
        try {
            const result = await BlockedScriptService.getBlockedScriptsService(req, res);
            res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
        } catch (error) {
            console.error("Error in get blocked scripts:", error);
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private initializeRoutes(app: FastifyInstance) {
        app.post("/upload", { preHandler: [isAdmin, upload] }, this.uploadBlockScript);
        app.get("/list", { preHandler: [isAdmin] }, this.getBlockedScripts);
    }
}

export default new BlockedScriptRouter().router.bind(new BlockedScriptRouter());
