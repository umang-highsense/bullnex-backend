import { FastifyInstance } from 'fastify';
import FaqService from './service';
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { CreateFaqDto, CreateFaqOptionDto, UpdateFaqDto, UpdateFaqOptionDto } from '../../dto/faq';

class FaqRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  // ========== FAQ Handlers ==========

  private async createFaq(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.createFaqService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in createFaq:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllFaqs(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.getAllFaqsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAllFaqs:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getFaqById(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.getFaqByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getFaqById:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateFaq(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.updateFaqService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in updateFaq:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteFaq(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.deleteFaqService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in deleteFaq:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  // ========== FAQ Option Handlers ==========

  private async createFaqOption(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.createFaqOptionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in createFaqOption:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllFaqOptions(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.getAllFaqOptionsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getAllFaqOptions:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getFaqOptionById(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.getFaqOptionByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in getFaqOptionById:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateFaqOption(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.updateFaqOptionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in updateFaqOption:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteFaqOption(req: any, res: any): Promise<void> {
    try {
      const result = await FaqService.deleteFaqOptionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in deleteFaqOption:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {


    // ============ FAQ OPTION ROUTES ============
    app.post('/faq-options', { preHandler: [handleAuthorization(), dtoValidationMiddleware(CreateFaqOptionDto)] }, this.createFaqOption.bind(this));
    app.get('/faq-options', { preHandler: handleAuthorization() }, this.getAllFaqOptions.bind(this));
    app.get('/faq-options/:id', { preHandler: [handleAuthorization()] }, this.getFaqOptionById.bind(this));
    app.put('/faq-options', { preHandler: [handleAuthorization(), dtoValidationMiddleware(UpdateFaqOptionDto)] }, this.updateFaqOption.bind(this));
    app.delete('/faq-options/:id', { preHandler: [handleAuthorization()] }, this.deleteFaqOption.bind(this));

    // ============ FAQ ROUTES ============
    app.post('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(CreateFaqDto)] }, this.createFaq.bind(this));
    app.get('/', { preHandler: handleAuthorization() }, this.getAllFaqs.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getFaqById.bind(this));
    app.put('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(UpdateFaqDto)] }, this.updateFaq.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization()] }, this.deleteFaq.bind(this));

  };
}

export default new FaqRouterClass().router.bind(new FaqRouterClass());