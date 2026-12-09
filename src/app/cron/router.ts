import { FastifyInstance } from 'fastify';
import CronService from './service'
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';

class CronRouterClass {

    public router(app: FastifyInstance) {
        this.initializeRoutes(app);
    }

    private async destroyToken(req: any, res: any): Promise<void> {
        try {
            const result = await CronService.destroyTokenService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cancelAllPendingOrders(req: any, res: any): Promise<void> {
        try {
            const result = await CronService.cancelAllPendingOrdersService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private initializeRoutes = (app: FastifyInstance) => {
        app.get('/destroy-expiry-tokes', this.destroyToken.bind(this));
        app.get('/cancel-all-pending-orders', this.cancelAllPendingOrders.bind(this));
    }

}

export default new CronRouterClass().router.bind(new CronRouterClass());