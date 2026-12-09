import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Op } from "sequelize";
import { Order } from "../../../models/order";
import { MarketAccess } from "../../../models/marketaccess";
import moment from 'moment'

class TradesService {

  async getExecuteTradesService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const startOfToday = moment().startOf("day").toDate();
      // const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { status: 'EXECUTED', createdAt: { [Op.gte]: startOfToday } },
        attributes: ['id', 'user_id', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          }
        ],
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getPendingTradesService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const startOfToday = moment().startOf("day").toDate();
      // const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { status: 'PENDING', createdAt: { [Op.gte]: startOfToday } },
        attributes: ['id', 'user_id', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          }
        ],
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getCloseTradesService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query
      const startOfToday = moment().startOf("day").toDate();
      // const endOfToday = moment().endOf("day").toDate();

      const orders = await Order.findAndCountAll({
        where: { status: 'CANCEL', createdAt: { [Op.gte]: startOfToday } },
        attributes: ['id', 'user_id', 'script_name', 'symbol', 'order_type', 'quantity', 'base_price', 'price', 'order_mode', 'createdAt', 'execute_time', 'ip_address', 'mode'],
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          }
        ],
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Latest Exicute Data Fetch Successfully!", orders);

    } catch (error) {
      console.error("Error :", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new TradesService();