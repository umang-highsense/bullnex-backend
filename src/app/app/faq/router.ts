import { FastifyInstance } from 'fastify';
import FaqService from './service';
import dtoValidationMiddleware from '../../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';
import { CreateFaqDto, CreateFaqOptionDto, UpdateFaqDto, UpdateFaqOptionDto } from '../../../dto/faq';

class FaqRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  // ========== Special Handlers ==========

  private async getFaqTitles(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.getFaqTitlesService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getFaqTitles:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getOptionsByFaqId(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.getOptionsByFaqIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getOptionsByFaqId:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    // ============ SPECIAL ROUTES ============
    app.get('/', { preHandler: handleAuthorization() }, this.getFaqTitles.bind(this));
    app.get('/options/:faq_id', { preHandler: [handleAuthorization()] }, this.getOptionsByFaqId.bind(this));

  };
}

export default new FaqRouterClass().router.bind(new FaqRouterClass());