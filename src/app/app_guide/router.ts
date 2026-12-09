import { FastifyInstance } from 'fastify';
import AppGuideService from './service';
import dtoValidationMiddleware from '../../middleware/validation';
import { CreateAppGuideDto, UpdateAppGuideDto } from '../../dto/app_guide';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { uploadVideoThumbnail } from '../../middleware/multer';

class AppGuideRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createAppGuide(req: any, res: any): Promise<void> {
    try {
      const result = await AppGuideService.createAppGuideService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in createAppGuide:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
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

  private async updateAppGuide(req: any, res: any): Promise<void> {
    try {
      const result = await AppGuideService.updateAppGuideService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in updateAppGuide:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteAppGuide(req: any, res: any): Promise<void> {
    try {
      const result = await AppGuideService.deleteAppGuideService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in deleteAppGuide:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    app.post('/', { preHandler: [handleAuthorization(), uploadVideoThumbnail, dtoValidationMiddleware(CreateAppGuideDto)] }, this.createAppGuide.bind(this));
    app.get('/', { preHandler: handleAuthorization() }, this.getAllAppGuides.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getAppGuideById.bind(this));
    app.put('/', { preHandler: [handleAuthorization(), uploadVideoThumbnail, dtoValidationMiddleware(UpdateAppGuideDto)] }, this.updateAppGuide.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization()] }, this.deleteAppGuide.bind(this));
 
  };

}

export default new AppGuideRouterClass().router.bind(new AppGuideRouterClass());