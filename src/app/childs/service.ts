import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { Op } from "sequelize";
import db_config from "../../config";
import { UserWallet } from "../../models/user_wallet";
import { ClientBrokerDetails } from "../../models/client_broker_details";
import { ProUsers } from "../../models/pro_users";
import { BrokerDetails } from "../../models/brokerdetails";
import { ProBrokerDetails } from "../../models/pro_broker_details";

class ChildService {

  async getAllUsersService(req: any) {
    try {

      let id: number = req.user.id
      const { parent_id } = req.query

      if (parent_id) {
        id = parseInt(parent_id)
      }

      const downline_ids = await Handler.getAllDownlineUsersIds(id)

      const users = await Users.findAll({
        attributes: ['id', 'username', 'accountcode'],
        where: { id: { [Op.in]: downline_ids } }
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Users List Fetch Successfully!', users)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getUsersWithoutClientAndBrokersService(req: any) {
    try {

      let id: number = req.user.id
      const { parent_id } = req.query

      if (parent_id) {
        id = parseInt(parent_id)
      }

      const downline_ids = await Handler.getAllDownlineUsersIds(id)

      const users = await Users.findAll({
        attributes: ['id', 'username', 'accountcode'],
        where: { id: { [Op.in]: downline_ids }, account_type_id: { [Op.notIn]: [db_config.ROLE.CLIENT, db_config.ROLE.BROKER, db_config.ROLE.ADMIN] } }
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Users List Fetch Successfully!', users)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllClientsService(req: any) {
    try {

      const { mode } = req.body
      let clients = null;

      if (mode == 'PRO') {

        clients = await ProUsers.findAll({
          attributes: ['id', 'username', 'accountcode'],
          where: { account_type_id: db_config.ROLE.CLIENT }
        })

      } else {

        clients = await Users.findAll({
          attributes: ['id', 'username', 'accountcode'],
          where: { account_type_id: db_config.ROLE.CLIENT }
        })

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Client List Fetch Successfully!', clients)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getClientBrokerService(req: any) {
    try {

      const { mode, client_id } = req.body
      let find_brokers = null;

      if (mode == 'PRO') {

        const find_client = await ProUsers.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

        if (!find_client) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'client not found!')
        }

        const allBrokerDetails = await ProBrokerDetails.findAll({
          where: {
            user_id: find_client.id
          },
          raw: true
        });

        find_brokers = await Users.findAll({ attributes: ['id', 'username', 'accountcode'], where: { id: { [Op.in]: allBrokerDetails?.map((el) => el.broker_id) }, account_type_id: db_config.ROLE.BROKER }, raw: true })

      } else {

        const find_client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

        if (!find_client) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'client not found!')
        }

        const allBrokerDetails = await BrokerDetails.findAll({
          where: {
            user_id: find_client.id
          },
          raw: true
        });

        find_brokers = await Users.findAll({ attributes: ['id', 'username', 'accountcode'], where: { id: { [Op.in]: allBrokerDetails?.map((el) => el.broker_id) }, account_type_id: db_config.ROLE.BROKER }, raw: true })

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Broker List Fetch Successfully!', find_brokers)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllUserClientsService(req: any) {
    try {

      let id: number = req.user.id
      const { parent_id } = req.query

      if (parent_id) {
        id = parseInt(parent_id)
      }

      const downline_ids = await Handler.getAllDownlineUsersIds(id)

      const clients = await Users.findAll({
        attributes: ['id', 'username', 'accountcode'],
        where: { id: { [Op.in]: downline_ids }, account_type_id: db_config.ROLE.CLIENT }
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Client List Fetch Successfully!', clients)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllUserWiseClientsService(req: any) {
    try {

      let id: number = req.user.id
      const { parent_id } = req.query

      if (parent_id) {
        id = parseInt(parent_id)
      }

      const clients = await Users.findAll({
        attributes: ['id', 'username', 'accountcode'],
        where: { account_type_id: db_config.ROLE.CLIENT, created_by: id }
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Client List Fetch Successfully!', clients)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllUserBrokersService(req: any) {
    try {

      let id: number = req.user.id
      const { parent_id } = req.query

      if (parent_id) {
        id = parseInt(parent_id)
      }

      const downline_ids = await Handler.getAllDownlineUsersIds(id)

      const brokers = await Users.findAll({
        attributes: ['id', 'username', 'accountcode'],
        where: { id: { [Op.in]: downline_ids }, account_type_id: db_config.ROLE.BROKER }
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Broker List Fetch Successfully!', brokers)

    } catch (error: any) {
      console.error("Get All Downline Users error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getReplicaBrokersService(req: any) {
    try {

      const find_brokers = await Users.findAll({ attributes: ['id', 'username', 'accountcode'], where: { account_type_id: db_config.ROLE.BROKER, is_replica: true }, raw: true })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Brokers List Fetch Successfully!', find_brokers)

    } catch (error: any) {
      console.error("Get Replica Brokers Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getJvBrokersService(req: any) {
    try {

      const find_brokers = await Users.findAll({ attributes: ['id', 'username', 'accountcode'], where: { account_type_id: db_config.ROLE.BROKER, is_replica: false }, raw: true })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Brokers List Fetch Successfully!', find_brokers)

    } catch (error: any) {
      console.error("Get Replica Brokers Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getJvBrokerClientsService(req: any) {
    try {

      const { broker_id, page_no = 1, limit = 10 } = req.body

      const find_broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER, is_replica: false }, raw: true })

      if (!find_broker) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invallid Broker!')
      }

      const find_clients_ids = await ClientBrokerDetails.findAll({ attributes: ['client_id'], where: { broker_id }, raw: true })

      const clients = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode'],
        include: [
          {
            model: UserWallet,
            as: 'user_wallet',
            attributes: ['id', 'balance']
          }
        ],
        where: { id: { [Op.in]: find_clients_ids.map((el) => el.client_id) }, account_type_id: db_config.ROLE.CLIENT },
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Client List Fetch Successfully!', clients)

    } catch (error: any) {
      console.error("Get Jv Client Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new ChildService();