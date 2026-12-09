import { FastifyInstance } from 'fastify';
import ChildService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../middleware/validation';
import { getAllClients, getClientBroker, getJvBrokerClient } from '../../dto/childs';

class ChildRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getAllUsers(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getAllUsersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUsersWithoutClientAndBrokers(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getUsersWithoutClientAndBrokersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllClients(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getAllClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getClientBroker(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getClientBrokerService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllUserClients(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getAllUserClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllUserWiseClients(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getAllUserWiseClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllUserBrokers(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getAllUserBrokersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getReplicaBrokers(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getReplicaBrokersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getJvBrokers(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getJvBrokersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getJvBrokerClients(req: any, res: any): Promise<void> {
    try {
      const result = await ChildService.getJvBrokerClientsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :- ', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.get('/get-all-downline-users', { preHandler: handleAuthorization() }, this.getAllUsers.bind(this));
    app.get('/get-users', { preHandler: handleAuthorization() }, this.getUsersWithoutClientAndBrokers.bind(this));
    app.post('/get-all-clients', { preHandler: [handleAuthorization(), dtoValidationMiddleware(getAllClients)] }, this.getAllClients.bind(this));
    app.post('/get-client-brokers', { preHandler: [handleAuthorization(), dtoValidationMiddleware(getClientBroker)] }, this.getClientBroker.bind(this));
    app.get('/get-all-downline-clients', { preHandler: handleAuthorization() }, this.getAllUserClients.bind(this));
    app.get('/get-user-wise-clients', { preHandler: handleAuthorization() }, this.getAllUserWiseClients.bind(this));
    app.get('/get-all-downline-brokers', { preHandler: handleAuthorization() }, this.getAllUserBrokers.bind(this));

    app.get('/get-replica-broker', { preHandler: handleAuthorization() }, this.getReplicaBrokers.bind(this));
    app.get('/get-jv-broker', { preHandler: handleAuthorization() }, this.getJvBrokers.bind(this));
    app.post('/get-jv-broker-clients', { preHandler: [handleAuthorization(), dtoValidationMiddleware(getJvBrokerClient)] }, this.getJvBrokerClients.bind(this));

  }

}

export default new ChildRouterClass().router.bind(new ChildRouterClass());