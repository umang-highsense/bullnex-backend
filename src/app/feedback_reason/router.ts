import { FastifyInstance } from 'fastify';
import FeedbackReasonService from './service';
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { CreateFeedbackReasonDto, GetFeedbackReasonByIdDto, UpdateFeedbackReasonDto } from '../../dto/feedback_reason';

class FeedbackReasonRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createReason(req: any, res: any): Promise<void> {
    try {
      const result = await FeedbackReasonService.createReasonService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in createReason:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllReasons(req: any, res: any): Promise<void> {
    try {
      const result = await FeedbackReasonService.getAllReasonsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAllReasons:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getReasonById(req: any, res: any): Promise<void> {
    try {
      const result = await FeedbackReasonService.getReasonByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getReasonById:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateReason(req: any, res: any): Promise<void> {
    try {
      const result = await FeedbackReasonService.updateReasonService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in updateReason:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteReason(req: any, res: any): Promise<void> {
    try {
      const result = await FeedbackReasonService.deleteReasonService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in deleteReason:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getDropdownReasons(req: any, res: any): Promise<void> {
    try {
      const result = await FeedbackReasonService.getDropdownReasonsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getDropdownReasons:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    app.post('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(CreateFeedbackReasonDto)] }, this.createReason.bind(this));
    app.get('/', { preHandler: handleAuthorization() }, this.getAllReasons.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getReasonById.bind(this));
    app.put('/:id', { preHandler: [handleAuthorization(), dtoValidationMiddleware(UpdateFeedbackReasonDto)] }, this.updateReason.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization()] }, this.deleteReason.bind(this));
    app.get('/dropdown/list', { preHandler: handleAuthorization() }, this.getDropdownReasons.bind(this));

  };

}

export default new FeedbackReasonRouterClass().router.bind(new FeedbackReasonRouterClass());