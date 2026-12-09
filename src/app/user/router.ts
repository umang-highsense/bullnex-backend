import { FastifyInstance } from "fastify";
import handleAuthorization from "../../middleware/handleAuthorization";
import UserService from "./service";
import { checkRoleCreationPermission } from "../../middleware/checkRoleCreationPermission";
import dtoValidationMiddleware from "../../middleware/validation";
import { account_limit_dto, account_types_dto, createNotificationMarquee, market_access_dto, system_settings_dto, user_id_param_dto, users_dto } from "../../dto/user";
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";

class UserRouterClass {
  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async getAllUsers(req: any, res: any) {
    try {
      const result = await UserService.getAllUsers(req);
      res.status(result?.success?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getBrokerList(req: any, res: any) {
    try {
      const result = await UserService.getAllBrokers(req);

      const response = {
        success: {
          status: !result.error,
          statusCode: result?.success?.statusCode || result?.error?.statusCode,
          message: result?.success?.message || result?.error?.message
        },
        data: result.data || null,
        error: result.error || null
      };

      res.status(response.success.statusCode).send(response);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAccountTypes(req: any, res: any) {
    try {
      const result = await UserService.getAccountTypes(req);
      res.status(result?.success?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  private async getAccountSettings(req: any, res: any) {
    try {
      const result = await UserService.getAccountSetting(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllWalletTransactions(req: any, res: any) {
    try {
      const result = await UserService.getAllWalletTransactions(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 500).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  private async getMarketAccessOptions(req: any, res: any) {
    try {
      const result = await UserService.getAllMarketAccessOptions();
      res.status(result?.success?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateUserMarketAccess(req: any, res: any) {
    try {
      const result = await UserService.assignMarketAccessToUser(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllSystemSettings(req: any, res: any) {
    try {
      const result = await UserService.getAllSystemSettings(req);
      res.status(result?.success?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getMyClients(req: any, res: any) {
    try {
      const result = await UserService.getMyClients(req.user.id);
      res.status(result?.success?.statusCode || 200).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateAccountLimit(req: any, res: any) {
    try {
      const result = await UserService.updateAccountLimit(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUsersByRole(req: any, res: any) {
    try {
      const { role_name } = req.params;
      const result = await UserService.getUsersByRole(role_name);
      res.status(result?.success?.statusCode).send(result);
    } catch (error) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUserBalance(req: any, res: any) {
    try {
      const userId = Number(req.params.userId);
      if (isNaN(userId)) {
        return res.status(STATUS_CODE.EC400).send(
          Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid user ID")
        );
      }

      const result = await UserService.getUserBalanceDetails(userId);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async createNotificationMarquee(req: any, res: any) {
    try {
      const result = await UserService.createNotificationMarquee(req);

      res
        .status(result?.success?.statusCode || result?.error?.statusCode || 500)
        .send(result);

    } catch (error) {
      console.error("Create NotificationMarquee Error:", error);
      res.status(STATUS_CODE.EC500)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }


  private async createMasterWiseLotQty(req: any, res: any) {
    try {
      const result = await UserService.createMasterWiseLotQtyService(req);

      res
        .status(result?.success?.statusCode || result?.error?.statusCode || 500)
        .send(result);

    } catch (error) {
      console.error("Create createMasterWiseLotQty Error:", error);
      res.status(STATUS_CODE.EC500)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getAllNotificationMarquee(req: any, res: any) {
    try {
      const result = await UserService.getAllNotificationMarquee(req);

      res
        .status(result?.success?.statusCode || result?.error?.statusCode || 500)
        .send(result);

    } catch (error) {
      console.error("Get All NotificationMarquee Error:", error);
      res.status(STATUS_CODE.EC500)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteMarkettiming(req: any, res: any) {
    try {
      const { id } = req.params;
      const result = await UserService.deleteMarkettiming(Number(id));

      res
        .status(result?.success?.statusCode || result?.error?.statusCode || 500)
        .send(result);

    } catch (error) {
      console.error("Controller Delete MarketTiming Error:", error);
      res
        .status(STATUS_CODE.EC500)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteNotificationMarquee(req: any, res: any) {
    try {
      const result = await UserService.deleteNotificationMarquee(req);

      res
        .status(result?.success?.statusCode || result?.error?.statusCode || 500)
        .send(result);

    } catch (error) {
      console.error("Delete NotificationMarquee Error:", error);
      res.status(STATUS_CODE.EC500)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getUsersType(req: any, res: any): Promise<void> {
    try {
      const { accounttype } = req.query;

      const result = await UserService.getUsersTypeRole(req.user.id, accounttype);

      res.status(result?.success?.statusCode || result?.error?.statusCode)
        .send(result);
    } catch (error) {
      res.status(STATUS_CODE.EC500)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateUserStatus(req: any, res: any): Promise<void> {
    try {
      const { userId } = req.params;
      const { is_active } = req.body;

      const result = await UserService.updateUserStatus(req.user, Number(userId), Boolean(is_active));

      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error) {
      res.status(STATUS_CODE.EC500).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
      );
    }
  }



  private initializeRoutes(app: FastifyInstance): void {
    app.get('/balance/:userId', { preHandler: [handleAuthorization()] }, this.getUserBalance.bind(this));
    app.get('/my-clients', { preHandler: [handleAuthorization()] }, this.getMyClients.bind(this));
    app.get("/users", { preHandler: [handleAuthorization(), checkRoleCreationPermission, dtoValidationMiddleware(users_dto, true, 'query')], }, this.getAllUsers.bind(this));
    app.get("/getaccounttype", { preHandler: [handleAuthorization(), checkRoleCreationPermission, dtoValidationMiddleware(account_types_dto, true, 'query')], }, this.getAccountTypes.bind(this));
    app.get("/account_setting", { preHandler: [handleAuthorization(), checkRoleCreationPermission, dtoValidationMiddleware(account_types_dto, true, 'query')], }, this.getAccountSettings.bind(this));
    app.get("/marketaccess/options", { preHandler: [handleAuthorization()] }, this.getMarketAccessOptions.bind(this));
    app.post("/marketaccess", { preHandler: [handleAuthorization(), dtoValidationMiddleware(market_access_dto, true), checkRoleCreationPermission] }, this.updateUserMarketAccess.bind(this));
    app.get("/create-user-config", { preHandler: [handleAuthorization(), dtoValidationMiddleware(system_settings_dto, true, 'query')] }, this.getAllSystemSettings.bind(this));
    app.put("/account-limit/:userId", { preHandler: [handleAuthorization(), dtoValidationMiddleware(account_limit_dto), dtoValidationMiddleware(user_id_param_dto, false, 'params')] }, this.updateAccountLimit.bind(this));
    app.get("/view/:role_name", { preHandler: [handleAuthorization()] }, this.getUsersByRole.bind(this));
    app.get("/getbrokerlist", { preHandler: [handleAuthorization()] }, this.getBrokerList.bind(this));
    app.delete("/markettiming/:id", { preHandler: [handleAuthorization()] }, this.deleteMarkettiming.bind(this))
    app.get("/wallet-transactions", { preHandler: [handleAuthorization()] }, this.getAllWalletTransactions.bind(this));
    app.post("/create-notification-marquee", { preHandler: [handleAuthorization(), dtoValidationMiddleware(createNotificationMarquee)] }, this.createNotificationMarquee.bind(this));
    app.get("/notification-marquee/list", { preHandler: [handleAuthorization()] }, this.getAllNotificationMarquee.bind(this));
    app.delete("/notification-marquee/:id", { preHandler: [handleAuthorization()] }, this.deleteNotificationMarquee.bind(this));
    app.get('/get-account-type-wise-users', { preHandler: handleAuthorization() }, this.getUsersType.bind(this));
    app.put('/update-user-status/:userId', { preHandler: handleAuthorization() }, this.updateUserStatus.bind(this));
    app.post("/create-master-wise-lot-qty", { preHandler: [handleAuthorization()] }, this.createMasterWiseLotQty.bind(this));


  }
}

export default new UserRouterClass().router.bind(new UserRouterClass());
