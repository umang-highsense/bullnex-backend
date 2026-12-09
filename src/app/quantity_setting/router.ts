import { FastifyInstance } from 'fastify';
import QuantitySettingService from './service';
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { CreateQuantityDto, UpdateQuantityDto } from '../../dto/quantity_setting';


class QuantitySettingRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createQuantitySetting(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.createQuantitySettingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllQuantitySettings(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.getAllQuantitySettingsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getQuantitySettingById(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.getQuantitySettingByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateQuantitySetting(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.updateQuantitySettingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteQuantitySetting(req: any, res: any): Promise<void> {
    try {
      const result = await QuantitySettingService.deleteQuantitySettingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {

    app.post('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(CreateQuantityDto)] }, this.createQuantitySetting.bind(this));
    app.get('/', { preHandler: handleAuthorization() }, this.getAllQuantitySettings.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization()] }, this.getQuantitySettingById.bind(this));
    app.put('/', { preHandler: [handleAuthorization(), dtoValidationMiddleware(UpdateQuantityDto)] }, this.updateQuantitySetting.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization()] }, this.deleteQuantitySetting.bind(this));

  };
}

export default new QuantitySettingRouterClass().router.bind(new QuantitySettingRouterClass());