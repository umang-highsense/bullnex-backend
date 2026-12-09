import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { Op } from "sequelize";
import moment from "moment";
import { LoginHistory } from "../../models/login_history";
import { Roles } from "../../models/role";
import { Permissions } from "../../models/permissions";
import { SubPermission } from "../../models/sub_permission";
import bcrypt from "bcrypt";
import { permissions_data, sub_permission_data, roles, markets } from "../../common/default_data";
import { MarketAccess } from "../../models/marketaccess";
import { UserMarketAccess } from "../../models/usermarketaccess";
import { ProUsers } from "../../models/pro_users";
import { ProUserMarketAccess } from "../../models/pro_user_market_access";
import { UserWalletHistory } from "../../models/user_wallet_history";
import { UserWallet } from "../../models/user_wallet";
import { UserLedgerHistory } from "../../models/user_ledger_history";
import { UserLedger } from "../../models/user_ledger";

class ActivityService {

  async getLoginHistoryService(req: any) {
    try {

      const { page_no = 1, limit = 10, master_id = null, client_id = null, start_date = null, end_date = null } = req.query
      const where: any = {};

      const ids = await Handler.getAllDownlineUsersIds(req.user.id)
      where.user_id = { [Op.in]: [...ids, req.user.id] }

      if (start_date && end_date && start_date !== end_date) {
        if (!moment(start_date).isBefore(moment(end_date))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
        }
      }

      if (start_date) {
        where.createdAt = { [Op.gte]: `${start_date}T00:00:00.000Z` };
      }

      if (end_date) {
        where.createdAt = { [Op.lte]: `${end_date}T23:59:59.000Z` };
      }

      if (start_date && end_date) {
        where.createdAt = {
          [Op.between]: [`${start_date}T00:00:00.000Z`, `${end_date}T23:59:59.000Z`]
        };
      }

      if (client_id) {

        const client = await Users.findOne({ where: { id: client_id } })

        if (!client) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Client!')
        }

        where.user_id = client_id
      }

      if (master_id) {
        const master = await Users.findOne({ where: { id: master_id } })

        if (!master) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Master!')
        }

        let ids = await Handler.getAllDownlineClientIds(master_id)

        if (client_id) {
          if (ids.includes(parseInt(client_id))) {
            where.user_id = client_id
          } else {
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Users List Fetch Successfully!', { count: 0, rows: [] })
          }
        } else {
          where.user_id = { [Op.in]: [...ids, req.user.id] }
        }

      }

      const history = await LoginHistory.findAndCountAll({
        where,
        include: [
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode'],
            include: [
              {
                model: Roles,
                as: 'role',
                attributes: ['id', 'role_name']
              }
            ]
          }
        ],
        order: [['createdAt', 'ASC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Users List Fetch Successfully!', history)

    } catch (error: any) {
      console.error("Get Login History error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async insertCommonDataService(req: any) {
    try {

      //role creation
      let roles_to_add: any = [];
      let roles_data: any = roles

      const find_roles = await Roles.findAll({ raw: true })

      if (find_roles.length == 0) {
        await Roles.truncate({ cascade: true, restartIdentity: true })
        await Roles.bulkCreate(roles_data)
      } else {

        for (let index = 0; index < roles.length; index++) {
          const element = roles[index];
          const find_role = await find_roles.find((el) => el.id && element.id)

          if (!find_role) {
            roles_to_add.push(element)
          }
        }

        if (roles_to_add?.length != 0) {
          await Roles.bulkCreate(roles_to_add)
        }
      }

      //add markets
      let markets_to_add: any = [];
      let markets_data: any = markets

      const find_markets = await MarketAccess.findAll({ raw: true })

      if (find_markets.length == 0) {
        await MarketAccess.truncate({ cascade: true, restartIdentity: true })
        await MarketAccess.bulkCreate(markets_data)
      } else {

        for (let index = 0; index < markets.length; index++) {
          const element = markets[index];
          const find_market = await find_markets.find((el) => el.id && element.id)

          if (!find_market) {
            markets_to_add.push(element)
          }
        }

        if (markets_to_add?.length != 0) {
          await MarketAccess.bulkCreate(markets_to_add)
        }
      }

      //admin creation

      let admin = await Users.findOne({ where: { username: 'admin', accountcode: 'ADMIN', role_id: 1, account_type_id: 1 }, raw: true })

      if (!admin) {
        let admin_obj: any = { username: 'admin', my_partnership: 100, accountcode: 'ADMIN', email: null, password: await bcrypt.hash('admin@123', 10), role_id: 1, account_type_id: 1, account_limit: 0 }
        admin = await Users.create(admin_obj)
      }


      //asssign markets

      const admin_all_market = await UserMarketAccess.findAll({ where: { user_id: admin?.id }, raw: true })

      for (let index = 0; index < markets.length; index++) {
        const element = markets[index];
        const find_market = await admin_all_market.find((el) => el.market_access_id == element.id)

        if (!find_market) {
          let obj: any = { user_id: admin?.id, market_access_id: element.id }
          await UserMarketAccess.create(obj)
        }
      }

      if (admin) {

        // Check if admin wallet and ledger exist, if not, create and update their histories
        let wallet = await UserWallet.findOne({ where: { user_id: admin?.id } });

        if (!wallet) {

          let wallet_history_obj: any = { user_id: admin?.id, amount: 0, transaction_type: 'CREDIT', description: `Credit opening balance.` }
          let wallet_history = await UserWalletHistory.create(wallet_history_obj)

          await UserWallet.create({ user_id: admin?.id, balance: 0 });
          await Users.update({ opening_balance_wallet_history_id: wallet_history.id }, { where: { id: admin?.id } })

        }

        let ledger = await UserLedger.findOne({ where: { user_id: admin?.id } });

        if (!ledger) {

          let ledger_history: any = { user_id: admin?.id, amount: 0, transaction_type: 'CREDIT', description: `Credit opening balance.` }
          let ledegr_history = await UserLedgerHistory.create(ledger_history)

          await UserLedger.create({ user_id: admin?.id, balance: 0 });
          await Users.update({ opening_balance_ledger_history_id: ledegr_history.id }, { where: { id: admin?.id } })

        }


        //pro creation
        let pro_admin = await ProUsers.findOne({ where: { user_id: admin?.id, username: 'admin', accountcode: 'ADMIN', role_id: 1, account_type_id: 1 }, raw: true })

        if (!pro_admin) {
          let admin_obj: any = { user_id: admin?.id, my_partnership: 100, username: 'admin', accountcode: 'ADMIN', email: null, password: admin?.password, role_id: 1, account_type_id: 1, account_limit: 0 }
          pro_admin = await ProUsers.create(admin_obj)
        }

        //asign pro markets
        const admin_all_market = await ProUserMarketAccess.findAll({ where: { user_id: admin?.id }, raw: true })

        for (let index = 0; index < markets.length; index++) {
          const element = markets[index];
          const find_market = await admin_all_market.find((el) => el.market_access_id == element.id)

          if (!find_market) {
            let obj: any = { user_id: admin?.id, market_access_id: element.id }
            await ProUserMarketAccess.create(obj)
          }
        }

      }

      let data: any = permissions_data
      let sub_data: any = sub_permission_data

      let permission_data_for_add: any = []
      let sub_permission_data_for_add: any = []

      const find_all_permission = await Permissions.findAll({ raw: true })
      const find_all_sub_permission = await SubPermission.findAll({ raw: true })

      if (find_all_permission.length == 0) {
        await Permissions.truncate({ cascade: true, restartIdentity: true })
        await Permissions.bulkCreate(data)
      } else {

        for (let index = 0; index < permissions_data.length; index++) {
          const element = permissions_data[index];
          const find_permission = await find_all_permission.find((el) => el.id == element.id && el.name == element.name && el.slug == element.slug)

          if (!find_permission) {
            permission_data_for_add.push(element)
          }
        }

        if (permission_data_for_add?.length != 0) {
          await Permissions.bulkCreate(data)
        }

      }

      if (find_all_sub_permission.length == 0) {
        await SubPermission.truncate({ cascade: true, restartIdentity: true })
        await SubPermission.bulkCreate(sub_data)
      } else {

        for (let index = 0; index < sub_permission_data.length; index++) {
          const element = sub_permission_data[index];
          const find_sub_permission = await find_all_sub_permission.find((el) => el.id == element.id && el.permission_id == element.permission_id && el.name == element.name && el.slug == element.slug)

          if (!find_sub_permission) {
            sub_permission_data_for_add.push(element)
          }
        }

        if (sub_permission_data_for_add?.length != 0) {
          await SubPermission.bulkCreate(data)
        }

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Users List Fetch Successfully!', null)

    } catch (error: any) {
      console.error("Error :- ", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new ActivityService();