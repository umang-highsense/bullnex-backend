import { FastifyInstance } from 'fastify';
import TradesService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../middleware/validation';
import isAdmin from '../../middleware/isAdmin';
import { createManualTradesDto } from '../../dto/trades';

class TradesRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getExecuteTrades(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getExecuteTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getPendingTrades(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getPendingTradesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getMarginManagment(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getMarginManagmentService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getMarginManagmentById(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getMarginManagmentByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getLimitTradesByClients(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getLimitTradesByClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getExecutedTradesByClients(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getExecutedTradesByClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getCloseTradesByClients(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getCloseTradesByClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getExecutePositionByClient(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getExecutePositionByClientService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getBulkTrading(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getBulkTradingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async manualTrading(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.manualTradingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getManualTrading(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.getManualTradingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async cancelManualTrading(req: any, res: any): Promise<void> {
    try {
      const result = await TradesService.cancelManualTradingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createWatchList:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    //trades
    app.get('/execute-trades', { preHandler: handleAuthorization([1]) }, this.getExecuteTrades.bind(this));
    app.get('/pending-trades', { preHandler: handleAuthorization([1]) }, this.getPendingTrades.bind(this));

    //margin management
    app.get('/margin-management', { preHandler: handleAuthorization([2]) }, this.getMarginManagment.bind(this));
    app.get('/margin-management/:id', { preHandler: handleAuthorization([2]) }, this.getMarginManagmentById.bind(this));
    app.get('/limit-trades-by-client/:id', { preHandler: handleAuthorization([2]) }, this.getLimitTradesByClients.bind(this));
    app.get('/executed-trades-by-client/:id', { preHandler: handleAuthorization([2]) }, this.getExecutedTradesByClients.bind(this));
    app.get('/close-trades-by-client/:id', { preHandler: handleAuthorization([2]) }, this.getCloseTradesByClients.bind(this));
    app.get('/executed-position-by-client/:id', { preHandler: handleAuthorization([2]) }, this.getExecutePositionByClient.bind(this));

    //bulk trading
    app.get('/bulk-trading', { preHandler: handleAuthorization([4]) }, this.getBulkTrading.bind(this));

    //manual trade
    app.post('/manual-trading', { preHandler: [handleAuthorization([3]), dtoValidationMiddleware(createManualTradesDto)] }, this.manualTrading.bind(this));
    app.get('/manual-trading', { preHandler: [handleAuthorization([3])] }, this.getManualTrading.bind(this));
    app.post('/cancel-manual-trading/:id', { preHandler: [handleAuthorization([3])] }, this.cancelManualTrading.bind(this));

  }

}

export default new TradesRouterClass().router.bind(new TradesRouterClass());