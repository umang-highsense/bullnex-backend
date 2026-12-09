import RoleService from './service';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import isAdmin from '../../middleware/isAdmin';
import { FastifyInstance } from 'fastify';

class RoleRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createOrUpdateRole(req: any, res: any) {
    try {
      console.log('triggered :-')
      const result = await RoleService.createOrUpdateRole(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.log('Error :-', error)
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllRoles(req: any, res: any) {
    try {
      const result = await RoleService.getAllRoles(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllRole(req: any, res: any) {
    try {
      const result = await RoleService.getAllRoleNames();
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getCoreRoles(req: any, res: any) {
    try {
      const result = await RoleService.getCoreRoles();
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateRole(req: any, res: any) {
    try {
      const result = await RoleService.updateRole(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteRole(req: any, res: any) {
    try {
      const result = await RoleService.deleteRole(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async assignPermissionsToRole(req: any, res: any) {
    try {
      const result = await RoleService.assignPermissionsToRole(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getRolePermissions(req: any, res: any) {
    try {
      const result = await RoleService.getRolePermissions(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async addPermissions(req: any, res: any) {
    try {
      const result = await RoleService.addPermissions(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async assignPermissions(req: any, res: any) {
    try {
      const result = await RoleService.addPermissions(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getPermissions(req: any, res: any) {
    try {
      const result = await RoleService.getPermissionsModuleWise(req);
      if (!result) {
        return res.status(400).send({ status: "E2", statusCode: 400, message: "Query parameter 'module_name' is required." });
      }
      res.status(result.success?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  private async getCreatableModules(req: any, res: any) {
    try {
      const result = await RoleService.getCreatableModules(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes(app: FastifyInstance): void {
    app.get("/", { preHandler: [handleAuthorization()] }, this.getAllRoles.bind(this));
    app.get("/get-account-types/all", { preHandler: [handleAuthorization()] }, this.getAllRole.bind(this));
    app.get("/get-core-roles", { preHandler: [handleAuthorization()] }, this.getCoreRoles.bind(this));
    app.put("/:id", { preHandler: [handleAuthorization(), isAdmin] }, this.updateRole.bind(this));
    app.delete("/:id", { preHandler: [handleAuthorization(), isAdmin] }, this.deleteRole.bind(this));
    app.post("/add-permissions", { preHandler: [handleAuthorization()] }, this.addPermissions.bind(this));
    // app.get("/permissions/module-wise/:role_id", { preHandler: [handleAuthorization()] }, this.getPermissionsModuleWise.bind(this));
    app.post("/:id/assign-permissions", { preHandler: [handleAuthorization(), isAdmin] }, this.assignPermissionsToRole.bind(this));
    app.get("/:id/permissions", { preHandler: [handleAuthorization(), isAdmin] }, this.getRolePermissions.bind(this));
    app.get("/permissions/creatable-modules", { preHandler: [handleAuthorization(), isAdmin] }, this.getCreatableModules.bind(this));
    app.post("/create", { preHandler: [handleAuthorization(), isAdmin] }, this.createOrUpdateRole.bind(this));
    app.post("/role/assign/permissions", { preHandler: [handleAuthorization()] }, this.assignPermissions.bind(this));
    app.get("/permissions", { preHandler: [handleAuthorization()] }, this.getPermissions.bind(this));
  }
}

export default new RoleRouterClass().router.bind(new RoleRouterClass());