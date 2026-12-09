import { FastifyInstance } from 'fastify';
import { db } from '../../config/db';

class HealthRouterClass {

    public router(app: FastifyInstance) {
        this.initializeRoutes(app);
    }

    private async health(req: any, res: any): Promise<void> {
        let database = 'up';
        try {
            await db.authenticate();
        } catch {
            database = 'down';
        }

        const ok = database === 'up';
        res.status(ok ? 200 : 503).send({
            status: ok ? 'UP' : 'DOWN',
            database,
            uptime_seconds: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
        });
    }

    private initializeRoutes = (app: FastifyInstance) => {
        app.get('/health', this.health.bind(this));
        app.get('/helth', this.health.bind(this)); // alias for the misspelled URL
    }

}

export default new HealthRouterClass().router.bind(new HealthRouterClass());
