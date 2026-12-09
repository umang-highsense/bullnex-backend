import PositionService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import { FastifyInstance } from 'fastify';
import handleAuthorization from '../../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../../middleware/validation';
import { cancelPosition, rollOverPosition } from '../../../dto/position_report';

class positionRouteClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getPosition(req: any, res: any): Promise<void> {
    try {
      const result = await PositionService.getPositionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Add Orders:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async positionRollOver(req: any, res: any): Promise<void> {
    try {
      const result = await PositionService.positionRollOverService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Add Orders:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async closePosition(req: any, res: any): Promise<void> {
    try {
      const result = await PositionService.closePositionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Add Orders:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes(app: FastifyInstance): void {
    app.get('/report', { preHandler: [handleAuthorization([57])] }, this.getPosition);
    app.post('/position-rollover', { preHandler: [handleAuthorization([57]), dtoValidationMiddleware(rollOverPosition)] }, this.positionRollOver);
    app.post('/close-position', { preHandler: [handleAuthorization([57]), dtoValidationMiddleware(cancelPosition)] }, this.closePosition);
  }
}

export default new positionRouteClass().router.bind(new positionRouteClass());
