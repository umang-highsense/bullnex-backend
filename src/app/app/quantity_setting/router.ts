import { FastifyInstance } from 'fastify';
import QuantitySettingService from './service';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';


class QuantitySettingRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getAllQuantitySettings(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.getAllQuantitySettingsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getQuantitySettingById(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.getQuantitySettingByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    app.get('/', { preHandler: handleAuthorization() }, this.getAllQuantitySettings.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getQuantitySettingById.bind(this));

  };
}

export default new QuantitySettingRouterClass().router.bind(new QuantitySettingRouterClass());