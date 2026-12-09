import { FastifyInstance } from 'fastify';
import JvService from './service'
import dtoValidationMiddleware from '../../middleware/validation';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import handleAuthorization from '../../middleware/handleAuthorization';
import { cashAndDeposite, cashAndDepositeReplica, createJv, createJvBroker, getJvBrokerHistoryClients } from '../../dto/jv_history';

class JvRouterClass {

    public router(app: FastifyInstance) {
        this.initializeRoutes(app);
    }

    private async transferAmount(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.transferAmountService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async getTransferAmountHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.getTransferAmountHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async getHistoryById(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.getHistoryByIdService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async deleteHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.deleteHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cashAndDeposite(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.cashAndDepositeService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cashAndDepositeHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.cashAndDepositeHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cashAndDepositeHistoryById(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.cashAndDepositeHistoryByIdService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async deleteCashAndDepositeHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.deleteCashAndDepositeHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cashAndDepositeReplica(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.cashAndDepositeReplicaService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cashAndDepositeReplicaHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.cashAndDepositeReplicaHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async cashAndDepositeReplicaHistoryById(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.cashAndDepositeReplicaHistoryByIdService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async deleteCashAndDepositeReplicaHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.deleteCashAndDepositeReplicaHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async debitAndCreditBalance(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.debitAndCreditBalanceService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async getJvBrokerHistory(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.getJvBrokerHistoryService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private async getJvBrokerHistoryClients(req: any, res: any): Promise<void> {
        try {
            const result = await JvService.getJvBrokerHistoryClientsService(req);
            res.status(result?.success?.statusCode || result?.error?.statusCode).send(result);
        } catch (error: any) {
            console.log('Error :- ', error)
            res.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    }

    private initializeRoutes = (app: FastifyInstance) => {
        app.post('/jv/amount-transfer', { preHandler: [handleAuthorization([22]), dtoValidationMiddleware(createJv)] }, this.transferAmount.bind(this));
        app.get('/jv/history', { preHandler: [handleAuthorization([22])] }, this.getTransferAmountHistory.bind(this));
        app.get('/jv/history/:id', { preHandler: [handleAuthorization([22])] }, this.getHistoryById.bind(this));
        app.delete('/jv/history/:id', { preHandler: [handleAuthorization([22])] }, this.deleteHistory.bind(this));

        app.post('/cash-and-deposite', { preHandler: [handleAuthorization([20]), dtoValidationMiddleware(cashAndDeposite)] }, this.cashAndDeposite.bind(this));
        app.get('/cash-and-deposite/history', { preHandler: [handleAuthorization([20])] }, this.cashAndDepositeHistory.bind(this));
        app.get('/cash-and-deposite/history/:id', { preHandler: [handleAuthorization([20])] }, this.cashAndDepositeHistoryById.bind(this));
        // app.delete('/cash-and-deposite/history/:id', { preHandler: [handleAuthorization([20])] }, this.deleteCashAndDepositeHistory.bind(this));

        app.post('/cash-and-deposite-replica', { preHandler: [handleAuthorization([21]), dtoValidationMiddleware(cashAndDepositeReplica)] }, this.cashAndDepositeReplica.bind(this));
        app.get('/cash-and-deposite-replica/history', { preHandler: [handleAuthorization([21])] }, this.cashAndDepositeReplicaHistory.bind(this));
        app.get('/cash-and-deposite-replica/history/:id', { preHandler: [handleAuthorization([21])] }, this.cashAndDepositeReplicaHistoryById.bind(this));
        // app.delete('/cash-and-deposite-replica/history/:id', { preHandler: [handleAuthorization([21])] }, this.deleteCashAndDepositeReplicaHistory.bind(this));

        app.post('/jv-broker', { preHandler: [handleAuthorization([23]), dtoValidationMiddleware(createJvBroker)] }, this.debitAndCreditBalance.bind(this));
        app.get('/jv-broker/history', { preHandler: [handleAuthorization([23])] }, this.getJvBrokerHistory.bind(this));
        app.post('/jv-broker/history/clients', { preHandler: [handleAuthorization([23]), dtoValidationMiddleware(getJvBrokerHistoryClients)] }, this.getJvBrokerHistoryClients.bind(this));

    }

}

export default new JvRouterClass().router.bind(new JvRouterClass());