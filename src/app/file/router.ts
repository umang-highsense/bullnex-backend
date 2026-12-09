import { FastifyInstance } from 'fastify';
import FileService from './service'

class FileRouterClass {

  public router(app: FastifyInstance) {
    this.initializeRoutes(app);
  }

  private initializeRoutes(app: FastifyInstance): void {
    
    app.get('/:folder/:filename', (req, res) => {
      console.log("vijifiletest: File requested:", req.params);
      FileService.createFileService(req, res);
    });

  }
}

export default new FileRouterClass().router.bind(new FileRouterClass());
