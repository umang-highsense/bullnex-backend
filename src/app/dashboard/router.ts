import { FastifyInstance } from 'fastify';
import DashboardService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../middleware/validation';
import { createStockWatchListDto, createWatchListDto } from '../../dto/dashboard';

class DashboardRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createWatchlist(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.createWatchlistService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getWatchlist(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.getWatchlistService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in getWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async createStock(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.createStockService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in create Watchlist Stock:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getStockWatchlist(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.getStockWatchlistService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getLatestTrades(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.getLatestTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getPendingTrades(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.getPendingTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getCloseTrades(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.getCloseTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getRejectionLog(req: any, res: any): Promise<void> {
    try {
      const result = await DashboardService.getRejectionLogService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/watchlist', { preHandler: [handleAuthorization([55]), dtoValidationMiddleware(createWatchListDto)] }, this.createWatchlist.bind(this));
    app.get('/watchlist', { preHandler: handleAuthorization([55]) }, this.getWatchlist.bind(this));
    app.post('/stock-watchlist', { preHandler: [handleAuthorization([55]), dtoValidationMiddleware(createStockWatchListDto)] }, this.createStock.bind(this));
    app.get('/stock-watchlist', { preHandler: handleAuthorization([55]) }, this.getStockWatchlist.bind(this));
    app.get('/latest-trades', { preHandler: handleAuthorization([55]) }, this.getLatestTrades.bind(this));
    app.get('/pending-trades', { preHandler: handleAuthorization([55]) }, this.getPendingTrades.bind(this));
    app.get('/close-trades', { preHandler: handleAuthorization([55]) }, this.getCloseTrades.bind(this));
    app.get('/order-rejection-log', { preHandler: [handleAuthorization()] }, this.getRejectionLog.bind(this));
  }

}

export default new DashboardRouterClass().router.bind(new DashboardRouterClass());