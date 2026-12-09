import { FastifyInstance } from 'fastify';
import MasterSettingService from './service'
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import isAdmin from '../../middleware/isAdmin';
import { setMasterWiseQty, updateMasterWiseQty } from '../../dto/master_setting';
import handleAuthorization from '../../middleware/handleAuthorization';

class MasterSettingRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async setMasterWiseQty(req: any, res: any): Promise<void> {
    try {
      const result = await MasterSettingService.setMasterWiseQtyService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllMasterWiseQty(req: any, res: any): Promise<void> {
    try {
      const result = await MasterSettingService.getAllMasterWiseQtyService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getMasterWiseQtyById(req: any, res: any): Promise<void> {
    try {
      const result = await MasterSettingService.getMasterWiseQtyByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateMasterWiseQty(req: any, res: any): Promise<void> {
    try {
      const result = await MasterSettingService.updateMasterWiseQtyService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteMasterWiseQty(req: any, res: any): Promise<void> {
    try {
      const result = await MasterSettingService.deleteMasterWiseQtyService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/set-master-wise-lot-qty', { preHandler: [handleAuthorization([35]), dtoValidationMiddleware(setMasterWiseQty)], handler: this.setMasterWiseQty.bind(this) });
    app.get('/set-master-wise-lot-qty', { preHandler: [handleAuthorization([35])], handler: this.getAllMasterWiseQty.bind(this) });
    app.get('/set-master-wise-lot-qty/:id', { preHandler: [handleAuthorization([35])], handler: this.getMasterWiseQtyById.bind(this) });
    app.put('/set-master-wise-lot-qty', { preHandler: [handleAuthorization([35]), dtoValidationMiddleware(updateMasterWiseQty)], handler: this.updateMasterWiseQty.bind(this) });
    app.delete('/set-master-wise-lot-qty/:id', { preHandler: [handleAuthorization([35])], handler: this.deleteMasterWiseQty.bind(this) });
  }

}

export default new MasterSettingRouterClass().router.bind(new MasterSettingRouterClass());