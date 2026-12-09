import { FastifyInstance } from 'fastify';
import AuthService from './service'
import dtoValidationMiddleware from '../../middleware/validation';
import { changePassword, login, logout } from '../../dto/auth';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';

class AuthRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async login(req: any, res: any): Promise<void> {
    try {
      const result = await AuthService.loginService(req);
      if (result.data && result.data.data) {
        result.data = result.data.data;
      }
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async logout(req: any, res: any): Promise<void> {
    try {
      const result = await AuthService.logoutService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in login:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async changePassword(req: any, res: any): Promise<void> {
    try {
      const result = await AuthService.changePasswordService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in login:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/login', { preHandler: dtoValidationMiddleware(login) }, this.login.bind(this));
    app.post('/logout', { preHandler: [handleAuthorization(), dtoValidationMiddleware(logout)], handler: this.logout.bind(this) });

    app.post('/change-password', { preHandler: [handleAuthorization(), dtoValidationMiddleware(changePassword)], handler: this.changePassword.bind(this) });
  }
}

export default new AuthRouterClass().router.bind(new AuthRouterClass());
