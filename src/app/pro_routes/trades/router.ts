import { FastifyInstance } from 'fastify';
import TradesService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';

class TradesRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getExecuteTrades(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getExecuteTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getPendingTrades(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getPendingTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getCloseTrades(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getCloseTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    //order
    app.get('/execute-trades', { preHandler: handleAuthorization([1]) }, this.getExecuteTrades.bind(this));
    app.get('/pending-trades', { preHandler: handleAuthorization([1]) }, this.getPendingTrades.bind(this));
    app.get('/close-trades', { preHandler: handleAuthorization([1]) }, this.getCloseTrades.bind(this));
  }

}

export default new TradesRouterClass().router.bind(new TradesRouterClass());