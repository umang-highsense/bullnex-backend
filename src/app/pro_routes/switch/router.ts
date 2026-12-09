import { FastifyInstance } from 'fastify';
import SwitchService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../../middleware/validation';
import { switchMode } from '../../../dto/pro/switch';

class SwitchRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async switchMode(req: any, res: any): Promise<void> {
    try {
      const result = await SwitchService.switchModeService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(switchMode)] }, this.switchMode.bind(this));
  }

}

export default new SwitchRouterClass().router.bind(new SwitchRouterClass());