import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Op } from 'sequelize';
import { QuantitySetting } from "../../models/quantity_setting";
import { MarketAccess } from "../../models/marketaccess";
import { TokenToUse } from "../../models/TokenToUse";

class QuantitySettingService {

  async createQuantitySettingService(req: any) {
    try {
      const { market_id, script_name, min_quantity, max_quantity, limit } = req.body;

      const market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

      if (!market) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Market not found!')
      }

      const find_script = await TokenToUse.findOne({ where: { market_access_id: market_id, name: script_name }, raw: true })

      if (!find_script) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Script not found!')
      }

      const exists = await QuantitySetting.findOne({ where: { market_id, script_name }, raw: true });

      if (exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Script quantity setting aleready exists!");
      }

      let obj: any = { market_id, script_name, min_quantity, max_quantity, limit }
      const quantity_setting = await QuantitySetting.create(obj);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "Script quantity setting created successfully!", quantity_setting);

    } catch (error: any) {
      console.error("Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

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

  async updateQuantitySettingService(req: any) {
    try {
      let { id, market_id = null, script_name = null, min_quantity = null, max_quantity = null, limit = null } = req.body;

      const find_quantity = await QuantitySetting.findOne({ where: { id }, raw: true })

      if (!find_quantity) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Qantity setting not found!')
      }

      if (!market_id) {
        market_id = find_quantity?.market_id
      }

      if (!script_name) {
        script_name = find_quantity?.script_name
      }

      if (!min_quantity) {
        min_quantity = find_quantity?.min_quantity
      }

      if (!max_quantity) {
        max_quantity = find_quantity?.max_quantity
      }

      if (!limit) {
        limit = find_quantity?.limit
      }

      const market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

      if (!market) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Market not found!')
      }

      const find_script = await TokenToUse.findOne({ where: { market_access_id: market_id, name: script_name }, raw: true })

      if (!find_script) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Script not found!')
      }

      const exists = await QuantitySetting.findOne({ where: { market_id, script_name }, raw: true });

      if (exists && exists.id != id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Script quantity setting aleready exists!");
      }

      let obj: any = { market_id, script_name, min_quantity, max_quantity, limit }
      const quantity_setting = await QuantitySetting.update(obj, { where: { id } });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "Script quantity setting update successfully!", null);

    } catch (error: any) {
      console.error("Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteQuantitySettingService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      const quantity_setting = await QuantitySetting.findByPk(id);

      if (!quantity_setting) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Quantity setting not found!");
      }

      await quantity_setting.destroy();
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Quantity setting deleted successfully!", null);

    } catch (error: any) {
      console.error("Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new QuantitySettingService();