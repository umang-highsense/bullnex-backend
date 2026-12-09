import { FastifyInstance } from 'fastify';
import UsersService from './service'
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import { checkRoleCreationPermission } from '../../middleware/checkRoleCreationPermission';
import { createAdmin, CreateUser, getChildUserSettiing, getsameIpUsersAndOrders, logs, updateSingleUser, UpdateUserDto } from '../../dto/users';
import handleAuthorization from '../../middleware/handleAuthorization';

class UsersRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createUser(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.createUserService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in createUser:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateUser(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.updateUserService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in updateUser:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUserCount(req: any, res: any) {
    try {
      const result: any = await UsersService.getUserCountService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Get-User-By-Id:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUserById(req: any, res: any) {
    try {
      const result: any = await UsersService.getUserByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Get-User-By-Id:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async createAdmin(req: any, res: any) {
    try {
      const result = await UsersService.createAdminService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Get-User-By-Id:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUsersByRole(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getUsersByRoleService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error) {
      console.error("Error in getUsersByRole:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUserLogs(req: any, res: any) {
    try {
      const result: any = await UsersService.getUserLogsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateSingleUser(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.updateSingleUser(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteUser(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.deleteUser(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSameIpUsersCount(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getSameIpUsersCountService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSameIpUsers(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getSameIpUsersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSameIpOrders(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getSameIpOrdersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUsers(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getUsers(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllChildUsers(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getAllChildUsersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getChildUsers(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getChildUsersService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getChildUserSetting(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getChildUserSettingService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getCustomer(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getCustomerService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSubAdmin(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getSubAdminService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSuperMaster(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getSuperMasterService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getMaster(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getMasterService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getDealer(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getDealerService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getBroker(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getBrokerService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/create', { preHandler: [handleAuthorization([12]), dtoValidationMiddleware(CreateUser), checkRoleCreationPermission] }, this.createUser.bind(this));
    app.put('/update/:userId', { preHandler: [handleAuthorization([53]), dtoValidationMiddleware(UpdateUserDto), checkRoleCreationPermission] }, this.updateUser.bind(this));
    app.post('/user-count', { preHandler: [handleAuthorization()] }, this.getUserCount.bind(this));
    app.get('/child-user', { preHandler: [handleAuthorization()] }, this.getChildUsers.bind(this));
    app.get('/all-child-user', { preHandler: [handleAuthorization()] }, this.getAllChildUsers.bind(this));
    app.post('/create-admin', { preHandler: dtoValidationMiddleware(createAdmin) }, this.createAdmin.bind(this));
    app.get('/get-users-by-role', { preHandler: [handleAuthorization()] }, this.getUsersByRole.bind(this));
    app.get('/get-users', { preHandler: handleAuthorization() }, this.getUsers.bind(this));
    app.get('/logs', { preHandler: [handleAuthorization(), dtoValidationMiddleware(logs, true, 'query')], handler: this.getUserLogs.bind(this) });
    app.put('/update-user/:id', { preHandler: [handleAuthorization(), dtoValidationMiddleware(updateSingleUser, true)] }, this.updateSingleUser.bind(this));
    app.delete('/delete/:id', { preHandler: handleAuthorization() }, this.deleteUser.bind(this));
    app.get('/same-ip-user', { preHandler: [handleAuthorization([54])] }, this.getSameIpUsersCount.bind(this));
    app.post('/same-ip-user', { preHandler: [handleAuthorization([54]), dtoValidationMiddleware(getsameIpUsersAndOrders)] }, this.getSameIpUsers.bind(this));
    app.post('/same-ip-orders', { preHandler: [handleAuthorization([54]), dtoValidationMiddleware(getsameIpUsersAndOrders)] }, this.getSameIpOrders.bind(this));
    app.get('/:userId', { preHandler: [handleAuthorization()] }, this.getUserById.bind(this));
    app.post('/child-user-setting', { preHandler: [handleAuthorization(), dtoValidationMiddleware(getChildUserSettiing)] }, this.getChildUserSetting.bind(this));

    app.post('/customer', { preHandler: [handleAuthorization()] }, this.getCustomer.bind(this));
    app.post('/sub-admin', { preHandler: [handleAuthorization()] }, this.getSubAdmin.bind(this));
    app.post('/super-master', { preHandler: [handleAuthorization()] }, this.getSuperMaster.bind(this));
    app.post('/master', { preHandler: [handleAuthorization()] }, this.getMaster.bind(this));
    app.post('/dealer', { preHandler: [handleAuthorization()] }, this.getDealer.bind(this));
    app.post('/broker', { preHandler: [handleAuthorization()] }, this.getBroker.bind(this));

  }
}

export default new UsersRouterClass().router.bind(new UsersRouterClass());
