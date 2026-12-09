import { FastifyInstance } from 'fastify';
import PaymentDetailsService from './service';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../middleware/validation';
import { addFundsDto, createGlobalUpiDto, createUserBankDetailsDto, processFundRequestDto, processWithdrawFundRequestDto, updateGlobalUpiDto, updateGlobalUpiStatusDto, updateUserBankDefaultStatusDto, withdrawFundsDto } from '../../dto/payment_details';
import { uploadGlobalUpi, uploadPaymentSs } from '../../middleware/multer';
import isAdmin from '../../middleware/isAdmin';
import handleProAuthorization from '../../middleware/handleProAuthorization';

class PaymentDetailsRouteClass {
  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createGlobalUpi(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.createGlobalUpisService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllGlobalUpi(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getAllGlobalUpiService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getGlobalUpiById(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getGlobalUpiByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateGlobalUpi(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.updateGlobalUpiService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateGlobalUpiStatus(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.updateGlobalUpiStatusService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getGlobalUpiRandom(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getGlobalUpiRandomService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async createUserBankDetails(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.createUserBankDetailsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllUserBankDetails(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getAllUserBankDetailsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateDefaultUserBankDetails(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.updateDefaultUserBankDetailsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteUserBankDetails(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.deleteUserBankDetailsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async addFunds(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.addFundsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUserRequests(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getUserRequestsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getRequests(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getRequestsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async processRequests(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.processRequestsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async withdrawFund(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.withdrawFundService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getWithdrawUserRequests(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getWithdrawUserRequestsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getWithdrawUserRequestsById(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getWithdrawUserRequestsByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getWithdrawRequests(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.getWithdrawRequestsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async processWithdrawRequests(req: any, res: any): Promise<void> {
    try {
      const result = await PaymentDetailsService.processWithdrawRequestsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes(app: FastifyInstance): void {
    app.post('/global-upi/create', { preHandler: [handleAuthorization([58]), uploadGlobalUpi, dtoValidationMiddleware(createGlobalUpiDto)] }, this.createGlobalUpi.bind(this));
    app.get('/global-upi/all', { preHandler: [handleAuthorization([58])] }, this.getAllGlobalUpi.bind(this));
    app.get('/global-upi/single/:id', { preHandler: [handleAuthorization([58])] }, this.getGlobalUpiById.bind(this));
    app.put('/global-upi/update', { preHandler: [handleAuthorization([58]), uploadGlobalUpi, dtoValidationMiddleware(updateGlobalUpiDto)] }, this.updateGlobalUpi.bind(this));
    app.put('/global-upi/status/update', { preHandler: [handleAuthorization([58]), dtoValidationMiddleware(updateGlobalUpiStatusDto)] }, this.updateGlobalUpiStatus.bind(this));
    app.get('/global-upi/random', { preHandler: [handleAuthorization([58])] }, this.getGlobalUpiRandom.bind(this));

    app.post('/user-bank-details/create', { preHandler: [handleAuthorization([59]), dtoValidationMiddleware(createUserBankDetailsDto)] }, this.createUserBankDetails.bind(this));
    app.get('/user-bank-details/all', { preHandler: [handleAuthorization([59])] }, this.getAllUserBankDetails.bind(this));
    app.put('/user-bank-details/update/default', { preHandler: [handleAuthorization([59]), dtoValidationMiddleware(updateUserBankDefaultStatusDto)] }, this.updateDefaultUserBankDetails.bind(this));
    app.delete('/user-bank-details/delete/:id', { preHandler: [handleAuthorization([59])] }, this.deleteUserBankDetails.bind(this));

    app.post('/add-fund', { preHandler: [handleAuthorization([]), uploadPaymentSs, dtoValidationMiddleware(addFundsDto)] }, this.addFunds.bind(this));
    app.get('/get/user-fund-requests', { preHandler: [handleAuthorization()] }, this.getUserRequests.bind(this));
    app.get('/get/all/fund-requests', { preHandler: [handleAuthorization([])] }, this.getRequests.bind(this));
    app.post('/add-fund/process/requests', { preHandler: [handleAuthorization([]), dtoValidationMiddleware(processFundRequestDto)] }, this.processRequests.bind(this));

    app.post('/withdraw-fund', { preHandler: [handleAuthorization(), dtoValidationMiddleware(withdrawFundsDto)] }, this.withdrawFund.bind(this));
    app.get('/get/user-withdraw-requests', { preHandler: [handleAuthorization()] }, this.getWithdrawUserRequests.bind(this));
    app.get('/get/all/withdraw-requests', { preHandler: [handleAuthorization([])] }, this.getWithdrawRequests.bind(this));
    app.get('/get/all/withdraw-requests/:id', { preHandler: [handleAuthorization([])] }, this.getWithdrawUserRequestsById.bind(this));
    app.post('/withdraw-fund/process/requests', { preHandler: [handleAuthorization([]), dtoValidationMiddleware(processWithdrawFundRequestDto)] }, this.processWithdrawRequests.bind(this));
  }
}

export default new PaymentDetailsRouteClass().router.bind(new PaymentDetailsRouteClass());
