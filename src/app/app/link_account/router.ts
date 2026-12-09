import { FastifyInstance } from 'fastify';
import LinkAccountService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import handleAuthorization from '../../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../../middleware/validation';
import { createLinkAccountDto } from '../../../dto/link_account';

class LinkAccountRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createLinkAccount(req: any, res: any): Promise<void> {
    try {
      const result = await LinkAccountService.createLinkAccountService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getLinkedAccount(req: any, res: any): Promise<void> {
    try {
      const result = await LinkAccountService.getLinkedAccountService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async switchAccount(req: any, res: any): Promise<void> {
    try {
      const result = await LinkAccountService.switchAccountService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteLinkedAccount(req: any, res: any): Promise<void> {
    try {
      const result = await LinkAccountService.deleteLinkedAccountService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(createLinkAccountDto)] }, this.createLinkAccount.bind(this));
    app.get('/', { preHandler: [handleAuthorization()] }, this.getLinkedAccount.bind(this));
    app.post('/switch', { preHandler: [handleAuthorization()] }, this.switchAccount.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization()] }, this.deleteLinkedAccount.bind(this));
  }

}

export default new LinkAccountRouterClass().router.bind(new LinkAccountRouterClass());