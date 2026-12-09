import { FastifyInstance } from 'fastify';
import MeService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import isAdmin from '../../../middleware/isAdmin';
import handleAuthorization from '../../../middleware/handleAuthorization';

class MeRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getMe(req: any, res: any): Promise<void> {
    try {
      const result = await MeService.getMeService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getMarginDetails(req: any, res: any): Promise<void> {
    try {
      const result = await MeService.getMarginDetailsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.get('/', { preHandler: [handleAuthorization()] }, this.getMe.bind(this));
    app.get('/margin-details', { preHandler: [handleAuthorization()] }, this.getMarginDetails.bind(this));
  }

}

export default new MeRouterClass().router.bind(new MeRouterClass());