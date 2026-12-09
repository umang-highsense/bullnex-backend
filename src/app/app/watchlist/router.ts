import WatchListService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import { FastifyInstance } from 'fastify';
import handleAuthorization from '../../../middleware/handleAuthorization';
import isAdmin from '../../../middleware/isAdmin';
import dtoValidationMiddleware from '../../../middleware/validation';
import { updateMarketStatus } from '../../../dto/watchlist';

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

  private async getAddExpiry(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.getAddExpiryService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getScriptsByExpiryScriptId(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.getScriptsByExpiryScriptIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async addScript(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.addScript(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async removeAllScripts(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.removeAllScripts(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

    private async addExpiry(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.addExpiry(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAddedScripts(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.getAddedScripts(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getScriptsByExchangeType(req: any, res: any): Promise<void> {
    try {
      const result = await WatchListService.getScriptsByExchangeType(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllMarket(req: any, res: any) {
    try {
      const result = await WatchListService.getAllMarketService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateMarketWatchlistStatus(req: any, res: any) {
    try {
      const result = await WatchListService.updateMarketWatchlistStatusService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes(app: FastifyInstance): void {
    app.get("/get-list", { preHandler: [handleAuthorization([56])] }, this.getStockList.bind(this));
    app.get("/get-add-expiry-list", { preHandler: [handleAuthorization([56])] }, this.getAddExpiry.bind(this));
    app.get("/get-script-list/:id", { preHandler: [handleAuthorization([56])] }, this.getScriptsByExpiryScriptId.bind(this));
    app.get('/added-scripts', { preHandler: [handleAuthorization([56])] }, this.getAddedScripts.bind(this));
    app.post('/add-script', { preHandler: [handleAuthorization([56])] }, this.addScript.bind(this));
    app.delete('/remove-all', { preHandler: [handleAuthorization([56])] }, this.removeAllScripts.bind(this));
    app.post('/add-expiry', { preHandler: [handleAuthorization([])] }, this.addExpiry.bind(this));
    // app.get('/scripts/:exchangeType', { preHandler: [handleAuthorization()] }, this.getScriptsByExchangeType.bind(this));
    // app.post('/', { preHandler: [isAdmin, dtoValidationMiddleware(updateMarketStatus)] }, this.updateMarketWatchlistStatus.bind(this));
    // app.get('/', { preHandler: [isAdmin] }, this.getAllMarket.bind(this));
  }
}

export default new WatchListRouterClass().router.bind(new WatchListRouterClass());
