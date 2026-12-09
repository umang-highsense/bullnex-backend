import { FastifyInstance } from 'fastify';
import UsersService from './service'
import dtoValidationMiddleware from '../../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import { checkRoleCreationPermission } from '../../../middleware/checkRoleCreationPermission';
import handleAuthorization from '../../../middleware/handleAuthorization';
import { ProGetChildUserSettiing, ProUpdateSingleUser, ProUpdateUserDto } from '../../../dto/pro_users';
import handleProAuthorization from '../../../middleware/handleProAuthorization';

class ProUsersRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  // private async createUser(req: any, res: any): Promise<void> {
  //   try {
  //     const result = await UsersService.createUserService(req, res);
  //     res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
  //   } catch (error) {
  //     console.error("Error in createUser:", error);
  //     res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
  //   }
  // }

  private async updateUser(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.updateUserService(req, res);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in updateUser:", error);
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

  private async getUsersByRole(req: any, res: any): Promise<void> {
    try {
      const result = await UsersService.getUsersByRoleService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error) {
      console.error("Error in getUsersByRole:", error);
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

  private initializeRoutes = (app: FastifyInstance) => {
    // app.post('/create', { preHandler: [handleAuthorization(), dtoValidationMiddleware(ProCreateUser), checkRoleCreationPermission] }, this.createUser.bind(this));
    app.put('/update/:userId', { preHandler: [handleAuthorization([53]), dtoValidationMiddleware(ProUpdateUserDto), checkRoleCreationPermission] }, this.updateUser.bind(this));
    app.get('/child-user', { preHandler: [handleProAuthorization] }, this.getChildUsers.bind(this));
    app.get('/all-child-user', { preHandler: [handleProAuthorization] }, this.getAllChildUsers.bind(this));
    // app.get('/get-users-by-role', { preHandler: [handleProAuthorization] }, this.getUsersByRole.bind(this));
    // app.get('/get-users', { preHandler: handleProAuthorization }, this.getUsers.bind(this));
    // app.put('/update-user/:id', { preHandler: [handleProAuthorization, dtoValidationMiddleware(ProUpdateSingleUser, true)] }, this.updateSingleUser.bind(this));
    app.delete('/delete/:id', { preHandler: handleProAuthorization }, this.deleteUser.bind(this));
    app.get('/:userId', { preHandler: [handleProAuthorization] }, this.getUserById.bind(this));
    app.post('/child-user-setting', { preHandler: [handleProAuthorization, dtoValidationMiddleware(ProGetChildUserSettiing)] }, this.getChildUserSetting.bind(this));
  }
}

export default new ProUsersRouterClass().router.bind(new ProUsersRouterClass());
