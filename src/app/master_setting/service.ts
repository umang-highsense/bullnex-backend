import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { MarketAccess } from "../../models/marketaccess";
import { TokenToUse } from "../../models/TokenToUse";
import { Users } from "../../models/users";
import { MasterWiseLot } from "../../models/master_wise_lot";

class MasterSettingService {

  async setMasterWiseQtyService(req: any) {
    try {

      const { market_id, script_name, master_id, client_id, max_order, position_limit } = req.body
      const selected_type = req.body.selected_type?.toUpperCase()

      const find_exists_record = await MasterWiseLot.findOne({ where: { master_id, client_id, market_id, script_name, selected_type }, raw: true })

      if (find_exists_record) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record Aleready Exists!")
      }

      const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

      if (!find_market) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Market Id!')
      }

      const find_script = await TokenToUse.findOne({ where: { name: script_name, market_access_id: market_id }, raw: true })

      if (!find_script) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Script Name!')
      }

      const find_master = await Users.findOne({ where: { id: master_id }, raw: true })

      if (!find_master) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Master id!')
      }

      let all_masters_clients = await Handler.getAllDownlineUsersIds(master_id)

      if (!all_masters_clients.includes(client_id)) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can't Add Another Master's Client!")
      }

      const find_client = await Users.findOne({ where: { id: client_id }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Client id!')
      }

      let obj: any = { market_id, script_name, master_id, client_id, max_order, position_limit, selected_type }
      const save = await MasterWiseLot.create(obj)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Data Added Successfully!", null)

    } catch (error: any) {
      console.error("Set Market Wise Lot error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllMasterWiseQtyService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req.query

      const data = await MasterWiseLot.findAndCountAll({
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'master',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: Users,
            as: 'client',
            attributes: ['id', 'username', 'accountcode']
          }
        ],
        offset: (parseInt(page_no) - 1) * limit,
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Data Fetch Successfully!", data)

    } catch (error: any) {
      console.error("Get All Market Wise Lot error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getMasterWiseQtyByIdService(req: any) {
    try {

      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const data = await MasterWiseLot.findOne({
        where: { id: parseInt(id) },
        include: [
          {
            model: MarketAccess,
            as: 'market',
            attributes: ['id', 'name']
          },
          {
            model: Users,
            as: 'master',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: Users,
            as: 'client',
            attributes: ['id', 'username', 'accountcode']
          }
        ]
      })

      if (!data) {
        return Handler.Error(RES_STATUS.E1, STATUS_CODE.EC200, "Record Not Found!")
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Data Fetch Successfully!", data)

    } catch (error: any) {
      console.error("Get Market Wise Lot By Id error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateMasterWiseQtyService(req: any) {
    try {

      const { id, market_id, script_name, master_id, client_id, max_order, position_limit } = req.body
      const selected_type = req.body.selected_type?.toUpperCase()

      const find_record = await MasterWiseLot.findOne({ where: { id: parseInt(id) }, raw: true })

      if (!find_record) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record Not Found!")
      }

      const find_exists_record = await MasterWiseLot.findOne({ where: { master_id, client_id, market_id, script_name, selected_type }, raw: true })

      if (find_exists_record && find_exists_record.id != find_record.id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record Aleready Exists!")
      }

      const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

      if (!find_market) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Market Id!')
      }

      const find_script = await TokenToUse.findOne({ where: { name: script_name, market_access_id: market_id }, raw: true })

      if (!find_script) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Script Name!')
      }

      const find_master = await Users.findOne({ where: { id: master_id }, raw: true })

      if (!find_master) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Master id!')
      }

      let all_masters_clients = await Handler.getAllDownlineUsersIds(master_id)

      if (!all_masters_clients.includes(client_id)) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can't Add Another Master's Client!")
      }

      const find_client = await Users.findOne({ where: { id: client_id }, raw: true })

      if (!find_client) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Client id!')
      }

      let obj: any = { market_id, script_name, master_id, client_id, max_order, position_limit, selected_type }
      const save = await MasterWiseLot.update(obj, { where: { id: parseInt(id) } })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Data Update Successfully!", null)

    } catch (error: any) {
      console.error("Update Set Market Wise Lot error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteMasterWiseQtyService(req: any) {
    try {

      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
      }

      const find_record = await MasterWiseLot.findOne({ where: { id: parseInt(id) } })

      if (!find_record) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record Not Exists!")
      }

      await MasterWiseLot.destroy({ where: { id: parseInt(id) } })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Record Delete Successfully!", null)

    } catch (error: any) {
      console.error("Delete Market Wise Lot error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new MasterSettingService();
