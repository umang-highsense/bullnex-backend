import { FastifyInstance } from 'fastify';
import RulesService from './service'
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import dtoValidationMiddleware from '../../../middleware/validation';
import { createUpdateRules } from '../../../dto/rules';

class RulesRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createUpdateRules(req: any, res: any): Promise<void> {
    try {
      const result = await RulesService.createUpdateRulesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getRules(req: any, res: any): Promise<void> {
    try {
      const result = await RulesService.getRulesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/', { preHandler: [handleAuthorization([27]), dtoValidationMiddleware(createUpdateRules)] }, this.createUpdateRules.bind(this));
    app.get('/', { preHandler: [handleAuthorization([27])] }, this.getRules.bind(this));
  }

}

export default new RulesRouterClass().router.bind(new RulesRouterClass());