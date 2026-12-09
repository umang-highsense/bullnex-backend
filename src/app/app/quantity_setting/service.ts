import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Op } from 'sequelize';
import { QuantitySetting } from "../../../models/quantity_setting";
import { MarketAccess } from "../../../models/marketaccess";

class QuantitySettingService {

  async getAllQuantitySettingsService(req: any) {
    try {
      const { page_no = 1, limit = 10, search = null } = req.query;

      const quantity_settings = await QuantitySetting.findAndCountAll({
        where: { ...(search && { script_name: { [Op.iLike]: `%${search}%` } }) },
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          }
        ],
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Quantity setting retrieved successfully!", quantity_settings);

    } catch (error: any) {
      console.error("Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getQuantitySettingByIdService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      const quantity_setting = await QuantitySetting.findByPk(id, {
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          }
        ],
      });

      if (!quantity_setting) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Quantity setting not found!");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Quantity setting retrieved successfully!", quantity_setting);

    } catch (error: any) {
      console.error("Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new QuantitySettingService();