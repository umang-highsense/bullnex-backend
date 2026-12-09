import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { AppGuide } from "../../../models/app_guide";
import { Op } from 'sequelize';

class AppGuideService {

  async getAllAppGuidesService(req: any) {
    try {
      const { page_no = 1, limit = 10, search = '' } = req.query;

      const whereClause: any = {};
      if (search) {
        whereClause.title = { [Op.like]: `%${search}%` };
      }

      const guides = await AppGuide.findAndCountAll({
        attributes: ['id', 'title', 'slug', 'url', await Handler.concateFilePath('file')],
        where: whereClause,
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "App guides retrieved successfully!", guides);

    } catch (error: any) {
      console.error("Get all app guides error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAppGuideByIdService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Required!')
      }

      const guide = await AppGuide.findByPk(id, { attributes: ['id', 'title', 'slug', 'url', await Handler.concateFilePath('file')] });

      if (!guide) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "App guide not found!");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "App guide retrieved successfully!", guide);

    } catch (error: any) {
      console.error("Get app guide by ID error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new AppGuideService();