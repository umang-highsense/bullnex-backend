import { FastifyInstance } from 'fastify';
import BrokerRefreshService from './service';
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { CreateBrokerRefreshDto, UpdateBrokerageDto } from '../../dto/broker_refresh';

class BrokerRefreshRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createBrokerRefresh(req: any, res: any): Promise<void> {
    try {
      const result = await BrokerRefreshService.createBrokerRefreshService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in createBrokerRefresh:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllBrokerRefresh(req: any, res: any): Promise<void> {
    try {
      const result = await BrokerRefreshService.getAllBrokerRefreshService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAllBrokerRefresh:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getBrokerRefreshById(req: any, res: any): Promise<void> {
    try {
      const result = await BrokerRefreshService.getBrokerRefreshByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getBrokerRefreshById:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async UpdateBrokerage(req: any, res: any): Promise<void> {
    try {
      const result = await BrokerRefreshService.UpdateBrokerageService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in UpdateBrokerage:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteBrokerRefresh(req: any, res: any): Promise<void> {
    try {
      const result = await BrokerRefreshService.deleteBrokerRefreshService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in deleteBrokerRefresh:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(CreateBrokerRefreshDto)] }, this.createBrokerRefresh.bind(this));
    app.get('/', { preHandler: handleAuthorization() }, this.getAllBrokerRefresh.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getBrokerRefreshById.bind(this));
    app.post('/update-brokerage', { preHandler: [handleAuthorization(), dtoValidationMiddleware(UpdateBrokerageDto)] }, this.UpdateBrokerage.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization()] }, this.deleteBrokerRefresh.bind(this));
  };
}

export default new BrokerRefreshRouterClass().router.bind(new BrokerRefreshRouterClass());