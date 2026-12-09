import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { AppGuide } from "../../models/app_guide";
import { Op } from 'sequelize';

class AppGuideService {

  async createAppGuideService(req: any) {
    try {
      const { title, url } = req.body;
      let { key = null } = req?.file || {}
      const slug = await Handler.stringToSlug(title)

      const find_exists = await AppGuide.findOne({ where: { slug } });

      if (find_exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "App guide aleready exists!")
      }

      const appGuide = await AppGuide.create({ title, file: key, slug, url });
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "App guide created successfully!", appGuide);

    } catch (error: any) {
      console.error("Create app guide error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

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

  async updateAppGuideService(req: any) {
    try {

      const { id, title, url } = req.body;
      let { key = null } = req?.file || {}
      const slug = await Handler.stringToSlug(title)

      const guide = await AppGuide.findByPk(id);

      if (!guide) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "App guide not found!");
      }

      const find_exists = await AppGuide.findOne({ where: { slug }, raw: true });

      if (find_exists && id != find_exists?.id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "App guide aleready exists!")
      }

      const updateData: any = {};
      if (title) updateData.title = title;
      if (key) updateData.file = key;
      if (url) updateData.file = url;

      await guide.update(updateData);
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "App guide updated successfully!", guide);

    } catch (error: any) {
      console.error("Update app guide error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteAppGuideService(req: any) {
    try {

      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Required!')
      }

      const guide = await AppGuide.findByPk(id);

      if (!guide) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "App guide not found!");
      }

      await guide.destroy();
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "App guide deleted successfully!", null);

    } catch (error: any) {
      console.error("Delete app guide error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new AppGuideService();