import { FastifyInstance } from 'fastify';
import ActivityService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';

class ActivityRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getLoginHistory(req: any, res: any): Promise<void> {
    try {
      const result = await ActivityService.getLoginHistoryService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async insertCommonData(req: any, res: any): Promise<void> {
    try {
      const result = await ActivityService.insertCommonDataService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.get('/login-history', { preHandler: handleAuthorization([37]) }, this.getLoginHistory.bind(this));
    app.get('/insert-common-data', this.insertCommonData.bind(this));
  }

}

export default new ActivityRouterClass().router.bind(new ActivityRouterClass());