import { FastifyInstance } from 'fastify';
import MarketAccessService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import { checkRoleCreationPermission } from '../../middleware/checkRoleCreationPermission';
import handleAuthorization from '../../middleware/handleAuthorization';
import isAdmin from '../../middleware/isAdmin';

class MarketAccessRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async updateMarketAccessBlock(req: any, res: any): Promise<void> {
    try {
      const result = await MarketAccessService.updateMarketAccessBlock(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in update marker access block:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.put('/block-update/:userId', { preHandler: [isAdmin] }, this.updateMarketAccessBlock.bind(this));
  }

}

export default new MarketAccessRouterClass().router.bind(new MarketAccessRouterClass());