import { FastifyInstance } from 'fastify';
import HolidayService from './service'
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import isAdmin from '../../middleware/isAdmin';
import { createHoliday } from '../../dto/holiday';
import handleAuthorization from '../../middleware/handleAuthorization';

class HolidayRouterClass {

    public router(app: FastifyInstance) {
        this.initializeRoutes(app);
    }

    private async createHoliday(req: any, res: any): Promise<void> {
        try {
            const result = await HolidayService.createHolidayService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async getAllHoliday(req: any, res: any): Promise<void> {
        try {
            const result = await HolidayService.getAllHolidayService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async deleteHoliday(req: any, res: any): Promise<void> {
        try {
            const result = await HolidayService.deleteHolidayService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private initializeRoutes = (app: FastifyInstance) => {
        app.post('/', { preHandler: [handleAuthorization([34]), dtoValidationMiddleware(createHoliday)], handler: this.createHoliday.bind(this) });
        app.get('/', { preHandler: handleAuthorization([34]), handler: this.getAllHoliday.bind(this) });
        app.delete('/:id', { preHandler: handleAuthorization([34]), handler: this.deleteHoliday.bind(this) });
    }

}

export default new HolidayRouterClass().router.bind(new HolidayRouterClass());