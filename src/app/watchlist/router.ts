import WatchListService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import { FastifyInstance } from 'fastify';
import handleAuthorization from '../../middleware/handleAuthorization';
import isAdmin from '../../middleware/isAdmin';
import dtoValidationMiddleware from '../../middleware/validation';
import { updateMarketStatus } from '../../dto/watchlist';

class WatchListRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getStockList(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.getStockListService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async addScript(req: any, reply: any): Promise<void> {
    try {
      const result = await WatchListService.addScript(req);
      reply.status(result?.success?.statusCode || result?.error?.statusCode).send(result);

    } catch (error: any) {
      reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));

      // reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  private async removeAllScripts(req: any, reply: any): Promise<void> {
    try {
      await WatchListService.removeAllScripts(req, reply);
    } catch (error: any) {
      reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAddedScripts(req: any, reply: any): Promise<void> {
    try {
      const result = await WatchListService.getAddedScripts(req);
      reply.status(result?.success?.statusCode || result?.error?.statusCode).send(result);

    } catch (error: any) {
      console.error("Error in wrapper getAddedScripts:", error);
      reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));

      // reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  // private async AddOrders(req: any, reply: any): Promise<void> {
  //   try {
  //     await WatchListService.addOrder(req, reply);
  //   } catch (error: any) {
  //     reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
  //   }
  // }

  // private async getTodayExecutedOrders(req: any, reply: any): Promise<void> {
  //   try {
  //     await WatchListService.getTodayExecutedOrder(req, reply);
  //   } catch (error: any) {
  //     console.error('Controller error:', error);
  //     reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
  //   }
  // }

  private async getScriptsByExchangeType(req: any, reply: any): Promise<void> {
    try {
      await WatchListService.getScriptsByExchangeType(req, reply);
    } catch (error: any) {
      console.error('Controller error:', error);
      reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // private async updateCoreList(req: any, res: any): Promise<void> {
  //   try {
  //     const result = await WatchListService.updateCoreListService(req);
  //     res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
  //   } catch (error: any) {
  //     res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
  //   }
  // }

  private async getAllMarket(req: any, res: any) {
    try {
      const result = await WatchListService.getAllMarketService(req);
      res.status(result?.success?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateMarketWatchlistStatus(req: any, res: any) {
    try {
      const result = await WatchListService.updateMarketWatchlistStatusService(req);
      res.status(result?.success?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes(app: FastifyInstance): void {
    app.get("/getList", { preHandler: [handleAuthorization([])] }, this.getStockList.bind(this));
    // app.get('/orders/history/today', { preHandler: [handleAuthorization()] }, this.getTodayExecutedOrders);
    // app.post("/updateCoreList", { preHandler: [handleAuthorization()] }, this.updateCoreList.bind(this));
    app.get('/scripts/:exchangeType', { preHandler: [handleAuthorization()] }, this.getScriptsByExchangeType.bind(this));
    app.post('/add-script', { preHandler: [handleAuthorization([])] }, this.addScript.bind(this));
    // app.post('/orders/add', { preHandler: [handleAuthorization()] }, this.AddOrders.bind(this))
    app.get('/added-scripts', { preHandler: [handleAuthorization([])] }, this.getAddedScripts.bind(this));
    app.delete('/remove-all', { preHandler: [handleAuthorization([])] }, this.removeAllScripts.bind(this));
    app.post('/', { preHandler: [isAdmin, dtoValidationMiddleware(updateMarketStatus)] }, this.updateMarketWatchlistStatus.bind(this));
    app.get('/', { preHandler: [isAdmin] }, this.getAllMarket.bind(this));
  }
}

export default new WatchListRouterClass().router.bind(new WatchListRouterClass());
