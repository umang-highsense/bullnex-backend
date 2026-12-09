import OrderService from './service'
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../../common/satusMessageCode';
import Handler from '../../../common/handler';
import { FastifyInstance } from 'fastify';
import handleAuthorization from '../../../middleware/handleAuthorization';
import dtoValidationMiddleware from '../../../middleware/validation';
import { cancelOrder, createOrder, updateOrder } from '../../../dto/order';

class orderRouteClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async AddOrders(req: any, res: any): Promise<void> {
    try {
      const result = await OrderService.addOrder(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error in Add Orders:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getTodayExecutedOrders(req: any, reply: any): Promise<void> {
    try {
      await OrderService.getTodayExecutedOrder(req, reply);
    } catch (error: any) {
      console.error('Controller error:', error);
      reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async cancelPendingOrder(req: any, res: any): Promise<void> {
    try {
      const result = await OrderService.cancelPendingOrderService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in cancel pending order:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateOrder(req: any, res: any): Promise<void> {
    try {
      const result = await OrderService.updateOrderService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in cancel pending order:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async clearLimitOrder(req: any, res: any): Promise<void> {
    try {
      const result = await OrderService.clearLimitOrderService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
    } catch (error: any) {
      console.error("Error in cancel pending order:", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes(app: FastifyInstance): void {
    app.get('/history/today', { preHandler: [handleAuthorization()] }, this.getTodayExecutedOrders);
    app.post('/add', { preHandler: [handleAuthorization(), dtoValidationMiddleware(createOrder)] }, this.AddOrders.bind(this))
    app.post('/cancel-pending-order', { preHandler: [handleAuthorization(), dtoValidationMiddleware(cancelOrder)] }, this.cancelPendingOrder.bind(this))
    app.put('/update-order', { preHandler: [handleAuthorization(), dtoValidationMiddleware(updateOrder)] }, this.updateOrder.bind(this))
    app.get('/clear-limit-order/:id', { preHandler: [handleAuthorization()] }, this.clearLimitOrder.bind(this))
  }
}

export default new orderRouteClass().router.bind(new orderRouteClass());
