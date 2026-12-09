import { FastifyInstance } from 'fastify';
import HelpSupportFeedbackService from './service';
import dtoValidationMiddleware from '../../../middleware/validation';
import { SubmitFeedbackDto, GetFeedbackByIdDto, UpdateFeedbackStatusDto } from '../../../dto/help_support';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';

class HelpSupportFeedbackRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  // Get feedback reasons dropdown
  private async getFeedbackReasonsDropdown(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.getFeedbackReasonsDropdownService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getFeedbackReasonsDropdown:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // Submit feedback
  private async submitFeedback(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.submitFeedbackService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in submitFeedback:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // Get user's feedbacks
  private async getUserFeedbacks(req: any, res: any): Promise<void> {
    try {
      const result = await HelpSupportFeedbackService.getUserFeedbacksService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getUserFeedbacks:", error);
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

  private initializeRoutes = (app: FastifyInstance) => {

    app.get('/feedback/reasons', { preHandler: handleAuthorization() }, this.getFeedbackReasonsDropdown.bind(this));
    app.post('/feedback', { preHandler: [handleAuthorization(), dtoValidationMiddleware(SubmitFeedbackDto)] }, this.submitFeedback.bind(this));
    app.get('/feedback/user-feedbacks', { preHandler: handleAuthorization() }, this.getUserFeedbacks.bind(this));
    app.get('/feedback/:id', { preHandler: [handleAuthorization()] }, this.getFeedbackById.bind(this));
  
  };
  
}

export default new HelpSupportFeedbackRouterClass().router.bind(new HelpSupportFeedbackRouterClass());