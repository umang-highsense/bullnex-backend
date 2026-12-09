import { FastifyInstance } from 'fastify';
import HelpSupportFeedbackService from './service';
import dtoValidationMiddleware from '../../middleware/validation';
import { SubmitFeedbackDto, GetFeedbackByIdDto, UpdateFeedbackStatusDto } from '../../dto/help_support';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';

class HelpSupportFeedbackRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  // Get all feedbacks (Admin)
  private async getAllFeedbacks(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.getAllFeedbacksService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAllFeedbacks:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // Get feedback by ID
  private async getFeedbackById(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.getFeedbackByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getFeedbackById:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // Update feedback status (Admin)
  private async updateFeedbackStatus(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.updateFeedbackStatusService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in updateFeedbackStatus:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // Delete feedback (Admin)
  private async deleteFeedback(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.deleteFeedbackService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in deleteFeedback:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    app.get('/feedback/:id', { preHandler: [handleAuthorization()] }, this.getFeedbackById.bind(this));
    app.get('/feedback/all', { preHandler: handleAuthorization() }, this.getAllFeedbacks.bind(this)); // Add role check here
    app.put('/feedback/status', { preHandler: [handleAuthorization(), dtoValidationMiddleware(UpdateFeedbackStatusDto)] }, this.updateFeedbackStatus.bind(this)); // Add admin role check here
    app.delete('/feedback/:id', { preHandler: [handleAuthorization()] }, this.deleteFeedback.bind(this)); // Add admin role check here
  
  };
  
}

export default new HelpSupportFeedbackRouterClass().router.bind(new HelpSupportFeedbackRouterClass());