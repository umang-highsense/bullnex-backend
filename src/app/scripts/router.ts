import { FastifyInstance } from 'fastify';
import ScriptService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import { checkRoleCreationPermission } from '../../middleware/checkRoleCreationPermission';
import handleAuthorization from '../../middleware/handleAuthorization';
import isAdmin from '../../middleware/isAdmin';
import dtoValidationMiddleware from '../../middleware/validation';
import { updateStatusDto, updateScriptDto, updateScriptNameDto, blockScriptUserWiseDto } from '../../dto/scripts';

class ScriptRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getGlobalScript(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getGlobalScriptService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Get Global Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }
  private async getApprovedRemovedScripts(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getApprovedRemovedScriptsService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Get Global Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }
  private async getRemovedScripts(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getRemovedScriptsService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Get Global Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateStatus(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.updateStatusService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Upcomming script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateScriptName(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.updateScriptNameService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Upcomming script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateScriptNameHistory(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.updateScriptNameHistoryService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Upcomming script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getScriptTradingSymbolByMarket(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getScriptTradingSymbolByMarketService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Upcomming script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getScripts(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getScriptService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }
  private async getExpiryScripts(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getExpiryScriptsService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getScriptsByMarket(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getScriptsByMarketService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateScript(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.updateScripts(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async blockScriptUserWise(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.blockScriptUserWise(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getBlockScriptUserWise(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getBlockScriptUserWise(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteBlockScriptUserWise(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.deleteBlockScriptUserWise(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async addExpiryScripts(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.addExpiryScriptsScripts(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSelectScript(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getSelectScriptService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteScript(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.deleteScripts(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteExpiryScript(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.deleteExpiryScriptService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Master Script:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getStrikeList(req: any, res: any): Promise<void> {
    try {
      const result = await ScriptService.getStrikeListService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :- ", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.get('/strike-list', { preHandler: isAdmin }, this.getStrikeList.bind(this));
    app.get('/all', { preHandler: [isAdmin] }, this.getGlobalScript.bind(this));
    app.get('/approved-removed-scripts', { preHandler: [isAdmin] }, this.getApprovedRemovedScripts.bind(this));
    app.get('/all-removed-scripts', { preHandler: [isAdmin] }, this.getRemovedScripts.bind(this));
    app.put('/approved-removed-scripts/:id', { preHandler: [isAdmin, dtoValidationMiddleware(updateStatusDto)] }, this.updateStatus.bind(this));
    app.put('/update-name', { preHandler: [isAdmin, dtoValidationMiddleware(updateScriptNameDto)] }, this.updateScriptName.bind(this));
    app.get('/update-name-history', { preHandler: [isAdmin] }, this.updateScriptNameHistory.bind(this));
    app.get('/trading-symbol/:id', { preHandler: [handleAuthorization()] }, this.getScriptTradingSymbolByMarket.bind(this));
    app.get('/', { preHandler: [isAdmin] }, this.getScripts.bind(this));
    app.get('/get-expiry-scripts', { preHandler: [isAdmin] }, this.getExpiryScripts.bind(this));
    app.post('/add-expiry-scripts', { preHandler: [isAdmin] }, this.addExpiryScripts.bind(this));
    app.get('/select-script/:market_id', { preHandler: [handleAuthorization()] }, this.getSelectScript.bind(this));
    app.get('/:market_access_id', { preHandler: [isAdmin] }, this.getScriptsByMarket.bind(this));
    app.post('/', { preHandler: [isAdmin, dtoValidationMiddleware(updateScriptDto)] }, this.updateScript.bind(this));
    app.post('/block-script-user-wise', { preHandler: [isAdmin, dtoValidationMiddleware(blockScriptUserWiseDto)] }, this.blockScriptUserWise.bind(this));
    app.get('/block-script-user-wise', { preHandler: [isAdmin] }, this.getBlockScriptUserWise.bind(this));
    app.delete('/block-script-user-wise/:id', { preHandler: [isAdmin] }, this.deleteBlockScriptUserWise.bind(this));
    app.delete('/expiry-scripts/:id', { preHandler: [isAdmin] }, this.deleteExpiryScript.bind(this));
    app.delete('/:id', { preHandler: [isAdmin] }, this.deleteScript.bind(this));
  }
}

export default new ScriptRouterClass().router.bind(new ScriptRouterClass());
