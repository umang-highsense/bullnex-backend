import { FastifyInstance } from 'fastify';
import ValanService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../middleware/validation';
import { createValanDto, getScriptWiseBill, getUplineBillDto, getUserReportDto, getValanUserListDto } from '../../dto/valan';

class ValanRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createValan(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.createValanService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllValan(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getAllValanService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }
  
  private async getValan(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getValanService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getExicutePositions(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getExicutePositionsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async generateBill(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.generateBillService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getScriptWiseBill(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getScriptWiseBillService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUplineBill(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getUplineBillService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getLedgerReport(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getLedgerReportService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getValanUserList(req: any, res: any): Promise<void> {
    try {
      const result = await ValanService.getValanUserListService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/', { preHandler: [handleAuthorization([25]), dtoValidationMiddleware(createValanDto)] }, this.createValan.bind(this));
    app.get('/all', { preHandler: [handleAuthorization([25])] }, this.getAllValan.bind(this));
    app.get('/', { preHandler: [handleAuthorization([25])] }, this.getValan.bind(this));
    app.get('/exicute-positions', { preHandler: [handleAuthorization([25])] }, this.getExicutePositions.bind(this));
    app.post('/generate-bill', { preHandler: [handleAuthorization([25])] }, this.generateBill.bind(this));
    app.post('/script-wise-bill', { preHandler: [handleAuthorization([25]), dtoValidationMiddleware(getScriptWiseBill)] }, this.getScriptWiseBill.bind(this));
    app.post('/ledger-report', { preHandler: [handleAuthorization([25]), dtoValidationMiddleware(getUserReportDto)] }, this.getLedgerReport.bind(this));
    // app.post('/upline-bill', { preHandler: [handleAuthorization([25]), dtoValidationMiddleware(getUplineBillDto)] }, this.getUplineBill.bind(this));
    app.post('/valan-user-list', { preHandler: [handleAuthorization([25]), dtoValidationMiddleware(getValanUserListDto)] }, this.getValanUserList.bind(this));
  }

}

export default new ValanRouterClass().router.bind(new ValanRouterClass());
