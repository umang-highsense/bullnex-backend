import { FastifyInstance } from 'fastify';
import RolePermissionService from './service'
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import isAdmin from '../../middleware/isAdmin';
import dtoValidationMiddleware from '../../middleware/validation';
import { assignPermissionDto } from '../../dto/role_permission';

class RolePermissionRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getAllPermission(req: any, res: any): Promise<void> {
    try {
      const result = await RolePermissionService.getAllPermissionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getRoleWisePermission(req: any, res: any): Promise<void> {
    try {
      const result = await RolePermissionService.getRoleWisePermissionService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async assignPermission(req: any, res: any): Promise<void> {
    try {
      const result = await RolePermissionService.assignPermissionsService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.get('/get-all-permission', { preHandler: [isAdmin] }, this.getAllPermission.bind(this));
    app.get('/get-permission-by-role/:role_id', { preHandler: [isAdmin] }, this.getRoleWisePermission.bind(this));
    app.post('/assign-permission', { preHandler: [isAdmin, dtoValidationMiddleware(assignPermissionDto)] }, this.assignPermission.bind(this));
  }

}

export default new RolePermissionRouterClass().router.bind(new RolePermissionRouterClass());