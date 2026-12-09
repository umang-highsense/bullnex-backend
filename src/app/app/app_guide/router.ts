import { FastifyInstance } from 'fastify';
import AppGuideService from './service';
import dtoValidationMiddleware from '../../../middleware/validation';
import { CreateAppGuideDto, UpdateAppGuideDto } from '../../../dto/app_guide';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';
import { uploadVideoThumbnail } from '../../../middleware/multer';

class AppGuideRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getAllAppGuides(req: any, res: any): Promise<void> {
    try {
      const result = await AppGuideService.getAllAppGuidesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAllAppGuides:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAppGuideById(req: any, res: any): Promise<void> {
    try {
      const result = await AppGuideService.getAppGuideByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAppGuideById:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    app.get('/', { preHandler: handleAuthorization() }, this.getAllAppGuides.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getAppGuideById.bind(this));
  };

}

export default new AppGuideRouterClass().router.bind(new AppGuideRouterClass());