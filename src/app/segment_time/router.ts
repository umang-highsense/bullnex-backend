import { FastifyInstance } from 'fastify';
import SegmentTimeService from './service'
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import dtoValidationMiddleware from '../../middleware/validation';
import { createSegmentTime, updateSegmentTime } from '../../dto/segment_time';

class SegmentTimeRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private async createSegmentTime(req: any, res: any): Promise<void> {
    try {
      const result = await SegmentTimeService.createSegmentTimeService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSegmentTime(req: any, res: any): Promise<void> {
    try {
      const result = await SegmentTimeService.getSegmentTimeService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async getSegmentTimeById(req: any, res: any): Promise<void> {
    try {
      const result = await SegmentTimeService.getSegmentTimeByIdService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async updateSegmentTime(req: any, res: any): Promise<void> {
    try {
      const result = await SegmentTimeService.updateSegmentTimeService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private async deleteSegmentTime(req: any, res: any): Promise<void> {
    try {
      const result = await SegmentTimeService.deleteSegmentTimeService(req);
      res.status(result?.success?.statusCode || result?.error?.statusCode || 200).send(result);
    } catch (error) {
      console.error("Error :", error);
      res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
    }
  }

  private initializeRoutes = (app: FastifyInstance) => {
    app.post('/', { preHandler: [handleAuthorization([36]), dtoValidationMiddleware(createSegmentTime)] }, this.createSegmentTime.bind(this));
    app.get('/', { preHandler: [handleAuthorization([36])] }, this.getSegmentTime.bind(this));
    app.get('/:id', { preHandler: [handleAuthorization([36])] }, this.getSegmentTimeById.bind(this));
    app.put('/', { preHandler: [handleAuthorization([36]), dtoValidationMiddleware(updateSegmentTime)] }, this.updateSegmentTime.bind(this));
    app.delete('/:id', { preHandler: [handleAuthorization([36])] }, this.deleteSegmentTime.bind(this));
  }

}

export default new SegmentTimeRouterClass().router.bind(new SegmentTimeRouterClass());