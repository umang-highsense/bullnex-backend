import dotenv from "dotenv"
import { col, fn, literal, Op, where as sequelizeWhere, Transaction, where } from 'sequelize';
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import bcrypt from 'bcrypt'
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { Roles } from "../../models/role";
import { RolePermissions } from "../../models/role_permissions";
import { Permissions } from "../../models/permissions";
import { UserActivityLog } from "../../models/UserActivityLog";
import { UserLedger } from "../../models/user_ledger";
import { UserWallet } from "../../models/user_wallet";
import { UserSetting } from "../../models/usersetting";
import { db } from "../../config/db";
import { BrokerDetails } from "../../models/brokerdetails";
import { MarketAccess } from "../../models/marketaccess";
import { BrokerageDetails, ScriptType } from "../../models/brokeragedetails";
import { LQVType, MarginDetails } from "../../models/margindetails";
import { OtherDetails } from "../../models/otherdetails";
import { UserBrokerDetails } from "../../models/UserBrokerDetails";
import { GlobalScript } from "../../models/global_script";
import { BrokerScriptDetails } from "../../models/BrokerScriptDetails";
import { MarginLimits } from "../../models/margin_limits";
import { AddedScript } from "../../models/AddedScript";
import { NotificationMarquee } from "../../models/NotificationMarquee";
import db_config from "../../config";
import { removeAllListeners } from "process";
import { Sequelize } from "sequelize-typescript";
import { UserMarketAccess } from "../../models/usermarketaccess";
import { UserSquareOffMarketAccess } from "../../models/user_square_off_market_access";
import { UserWalletHistory } from "../../models/user_wallet_history";
import { UserLedgerHistory } from "../../models/user_ledger_history";
import { Order } from "../../models/order";
import moment from 'moment'
import { OtherDetailsScripts } from "../../models/other_details_scripts";
import { UserEditLog } from "../../models/user_edit_log";
import { ClientBrokerDetails } from "../../models/client_broker_details";
let soultRoute: number = 10
const rolePermissions: Record<number, number[]> = {
  1: [2],              // admin → subadmin
  2: [3, 4, 5, 6, 7],  // subadmin → super-master, master broker, delor, client
  3: [4, 5, 6, 7],     // super-master → master broker, delor, client
  4: [5, 6, 7],        // master broker → delor, broker, client
  5: [6, 7],           // delor → broker, client
  6: [],               // broker → none
  7: []                // client → none
}

class UsersService {

  async arraysHaveSameValues(arr1: string[], arr2: string[]) {
    if (!arr1 || !arr2) return false;
    if (arr1.length !== arr2.length) return false;
    const sorted1 = [...arr1].sort();
    const sorted2 = [...arr2].sort();
    return sorted1.every((val, idx) => val === sorted2[idx]);
  }

  async brokerageCalculation(req: any, new_user_id: number, data: any, transaction: any, updateFunction: boolean = false) {
    try {

      const { exchange, brokerage_type, delivery_comm, min_brokrage_type_percentage_wise, min_mcx_lot_wise_brokerage, intraday_comm, allow_mcx_scripts, global_script = [], brokers = [], min_percentage_wise_brokerage, min_lot_wise_brokerage, min_fix_wise_brokerage } = data;
      const { accountType, accountname } = req.body.account_setting
      const parent_role_id = req.user.role_id
      const parent_id = req.user.id

      if (accountType != db_config.ROLE.CLIENT && updateFunction) {

        const find_child_users_id = await Users.findAll({ attributes: ['id', 'account_type_id'], where: { created_by: new_user_id }, raw: true })
        let find_update_user_brokerage_details: any = await BrokerageDetails.findOne({ where: { user_id: new_user_id, exchange }, raw: true })
        console.log(find_update_user_brokerage_details, 'find_current_user_brokerage_detailsfind_current_user_brokerage_details')


        //increate_comission        
        for (let index = 0; index < find_child_users_id.length; index++) {
          const element = find_child_users_id[index];

          let find_child_brokerage_details: any = await BrokerageDetails.findOne({ where: { user_id: element.id, exchange }, raw: true })


          if (find_child_brokerage_details) {

            if (element.account_type_id == db_config.ROLE.CLIENT) {

              if (find_child_brokerage_details.brokerage_type == "PERCENT") {

                if (find_update_user_brokerage_details.min_percentage_wise_brokerage < min_percentage_wise_brokerage) {

                  let child_delivery_comission = find_child_brokerage_details.delivery_comm
                  let child_intraday_comission = find_child_brokerage_details.intraday_comm

                  let remain_delivery_comission = child_delivery_comission - find_update_user_brokerage_details.min_percentage_wise_brokerage
                  let remain_intraday_comission = child_intraday_comission - find_update_user_brokerage_details.min_percentage_wise_brokerage

                  const sum_of_all_broker_delivery_comission = await UserBrokerDetails.sum('delivery_comm', { where: { user_id: element.id, brokerage_detail_id: find_child_brokerage_details.id } });
                  const sum_of_all_broker_intraday_comission = await UserBrokerDetails.sum('intraday_comm', { where: { user_id: element.id, brokerage_detail_id: find_child_brokerage_details.id } });

                  let total_remain_delivery_comission_for_child = remain_delivery_comission - sum_of_all_broker_delivery_comission
                  let total_remain_intraday_comission_for_child = remain_intraday_comission - sum_of_all_broker_intraday_comission


                  let differance = min_percentage_wise_brokerage - find_update_user_brokerage_details.min_percentage_wise_brokerage

                  if (differance > total_remain_delivery_comission_for_child) {
                    return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their client downline delivery comission!` }
                  }

                  if (differance > total_remain_intraday_comission_for_child) {
                    return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their client downline intraday comission!` }
                  }

                }

              }

              if (find_child_brokerage_details.brokerage_type == "FIX") {

                if (find_update_user_brokerage_details.min_fix_wise_brokerage < min_fix_wise_brokerage) {

                  let child_delivery_comission = find_child_brokerage_details.delivery_comm
                  let child_intraday_comission = find_child_brokerage_details.intraday_comm

                  let remain_delivery_comission = child_delivery_comission - find_update_user_brokerage_details.min_fix_wise_brokerage
                  let remain_intraday_comission = child_intraday_comission - find_update_user_brokerage_details.min_fix_wise_brokerage

                  const sum_of_all_broker_delivery_comission = await UserBrokerDetails.sum('delivery_comm', { where: { user_id: element.id, brokerage_detail_id: find_child_brokerage_details.id } });
                  const sum_of_all_broker_intraday_comission = await UserBrokerDetails.sum('intraday_comm', { where: { user_id: element.id, brokerage_detail_id: find_child_brokerage_details.id } });

                  let total_remain_delivery_comission_for_child = remain_delivery_comission - sum_of_all_broker_delivery_comission
                  let total_remain_intraday_comission_for_child = remain_intraday_comission - sum_of_all_broker_intraday_comission


                  let differance = min_fix_wise_brokerage - find_update_user_brokerage_details.min_fix_wise_brokerage

                  if (differance > total_remain_delivery_comission_for_child) {
                    return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their client downline delivery comission!` }
                  }

                  if (differance > total_remain_intraday_comission_for_child) {
                    return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their client downline intraday comission!` }
                  }

                }

              }

              if (find_child_brokerage_details.brokerage_type == "LOT") {

                if (find_update_user_brokerage_details.min_lot_wise_brokerage < min_lot_wise_brokerage) {

                  let child_delivery_comission = find_child_brokerage_details.delivery_comm
                  let child_intraday_comission = find_child_brokerage_details.intraday_comm

                  let remain_delivery_comission = child_delivery_comission - find_update_user_brokerage_details.min_lot_wise_brokerage
                  let remain_intraday_comission = child_intraday_comission - find_update_user_brokerage_details.min_lot_wise_brokerage

                  const sum_of_all_broker_delivery_comission = await UserBrokerDetails.sum('delivery_comm', { where: { user_id: element.id, brokerage_detail_id: find_child_brokerage_details.id } });
                  const sum_of_all_broker_intraday_comission = await UserBrokerDetails.sum('intraday_comm', { where: { user_id: element.id, brokerage_detail_id: find_child_brokerage_details.id } });

                  let total_remain_delivery_comission_for_child = remain_delivery_comission - sum_of_all_broker_delivery_comission
                  let total_remain_intraday_comission_for_child = remain_intraday_comission - sum_of_all_broker_intraday_comission

                  let differance = min_lot_wise_brokerage - find_update_user_brokerage_details.min_lot_wise_brokerage

                  if (differance > total_remain_delivery_comission_for_child) {
                    return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their client downline delivery comission!` }
                  }

                  if (differance > total_remain_intraday_comission_for_child) {
                    return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their client downline intraday comission!` }
                  }

                }

              }

            } else {

              if (find_update_user_brokerage_details.min_percentage_wise_brokerage < min_percentage_wise_brokerage) {
                //increate_comission        

                if (find_child_brokerage_details.min_percentage_wise_brokerage <= min_percentage_wise_brokerage) {
                  return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their downline percentage brokerage!` }
                }

              }

              if (find_update_user_brokerage_details.min_fix_wise_brokerage < min_fix_wise_brokerage) {
                //increate_comission        

                if (find_child_brokerage_details.min_fix_wise_brokerage <= min_fix_wise_brokerage) {
                  return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their downline percentage brokerage!` }
                }

              }

              if (find_update_user_brokerage_details.min_lot_wise_brokerage < min_lot_wise_brokerage) {
                //increate_comission        

                if (find_child_brokerage_details.min_lot_wise_brokerage <= min_lot_wise_brokerage) {
                  return { status: false, message: `For ${exchange}, please ask ${accountname} to increase their downline percentage brokerage!` }
                }

              }

            }
          }

        }

      }



      if (accountType == db_config.ROLE.SUB_ADMIN || accountType == db_config.ROLE.BROKER) {
        return { status: true }
      }

      if (parent_role_id == db_config.ROLE.CLIENT) {
        return { status: false, message: "Client Not Create Any Users!" }
      }

      let find_parent_brokerage_details = await BrokerageDetails.findOne({ where: { user_id: parent_id, exchange }, raw: true })

      if (!find_parent_brokerage_details) {
        return { status: false, message: `You Dont Have A Access Permission To ${exchange}!` }
      }

      let parent_brokerage = 0

      if (accountType == db_config.ROLE.CLIENT) {
        if (brokerage_type?.toUpperCase() === "PERCENT") {
          parent_brokerage = find_parent_brokerage_details.min_percentage_wise_brokerage
        } else if (brokerage_type?.toUpperCase() === "FIX") {
          parent_brokerage = find_parent_brokerage_details.min_fix_wise_brokerage
        } else {
          //LOT count
          parent_brokerage = find_parent_brokerage_details.min_lot_wise_brokerage
        }
      }
      //pending else

      if (accountType == db_config.ROLE.CLIENT) {

        if (parent_brokerage > delivery_comm) {
          return { status: false, message: `For ${exchange} Delivery Commission Minimum Value ${parent_brokerage}!` }
        }

        if (parent_brokerage > intraday_comm) {
          return { status: false, message: `For ${exchange} Intraday Commission Minimum Value ${parent_brokerage}!` }
        }

        let remain_delivery_comission = delivery_comm - parent_brokerage
        let remain_intraday_comission = intraday_comm - parent_brokerage

        let total_broker_delivery_comission = 0
        let total_broker_intraday_comission = 0

        for (let index = 0; index < brokers.length; index++) {

          const element = brokers[index];
          const { broker_id, delivery_comm, intraday_comm } = element

          if (broker_id != 0) {
            total_broker_delivery_comission += delivery_comm
            total_broker_intraday_comission += intraday_comm
          }

        }

        if (remain_delivery_comission < total_broker_delivery_comission) {
          return { status: false, message: `For ${exchange} You have only ${remain_delivery_comission} remaining delivery commission, so the sum of all broker delivery commissions should be Less Than ${remain_delivery_comission}!` }
        }

        if (remain_intraday_comission < total_broker_intraday_comission) {
          return { status: false, message: `For ${exchange} You have only ${remain_intraday_comission} remaining intraday commission, so the sum of all broker intraday commissions should be Less Than ${remain_intraday_comission}!` }
        }

      } else {

        if (find_parent_brokerage_details.min_percentage_wise_brokerage > min_percentage_wise_brokerage) {
          return { status: false, message: `For ${exchange} Min Persantage Wise Brokerage Minimum Value ${find_parent_brokerage_details.min_percentage_wise_brokerage}!` }
        }

        if (find_parent_brokerage_details.min_lot_wise_brokerage > min_lot_wise_brokerage) {
          return { status: false, message: `For ${exchange} Min Lot Wise Brokerage Minimum Value ${find_parent_brokerage_details.min_lot_wise_brokerage}!` }
        }

        if (find_parent_brokerage_details.min_fix_wise_brokerage > min_fix_wise_brokerage) {
          return { status: false, message: `For ${exchange} Min Fix Wise Brokerage Minimum Value ${find_parent_brokerage_details.min_fix_wise_brokerage}!` }
        }

      }

      return { status: true }

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Save Brokerage Details :- ', error)
      return { status: false, message: RES_MESSAGE.EM500 }
    }
  }

  async destroyBrokerageMarketAccess(req: any, new_user_id: number, transaction: any) {
    try {

      const { brokerageDetails = [] } = req.body

      const all_market_access = await MarketAccess.findAll({ attributes: ['id', 'name'], raw: true })
      const all_access_user = await BrokerageDetails.findAll({ attributes: ['exchange'], where: { user_id: new_user_id }, raw: true })
      const request_access = brokerageDetails.map((el: any) => el.exchange)
      const removed_access = all_access_user.map(el => el.exchange).filter(exchange => !request_access.includes(exchange));
      let final_ids: any = [];
      let user_market_access_id: any = [];
      let user_margin_details_id: any = [];
      let user_other_details_id: any = [];

      async function getAllChildUserIds(userId: any, exchange: string, allChildIds: any = []) {
        const children: any = await Users.findAll({
          where: { parent_id: userId },
          attributes: ['id']
        });

        for (const child of children) {

          const brokerage_id: any = await BrokerageDetails.findOne({ attributes: ['id'], where: { user_id: child.id, exchange }, raw: true });
          const margin_details_id: any = await MarginDetails.findOne({ attributes: ['id'], where: { user_id: child.id, exchange }, raw: true });
          const other_details_id: any = await OtherDetails.findOne({ attributes: ['id'], where: { user_id: child.id, exchange }, raw: true });

          if (brokerage_id) {
            allChildIds.push(brokerage_id?.id);
          }

          if (margin_details_id) {
            user_margin_details_id.push(margin_details_id?.id);
          }

          if (other_details_id) {
            user_other_details_id.push(margin_details_id?.id);
          }

          let market_access_id = await all_market_access.find((el: any) => el.name == exchange)

          if (market_access_id) {
            let user_market_access = await UserMarketAccess.findOne({ attributes: ['id'], where: { user_id: child?.id, market_access_id: market_access_id.id } })
            console.log(market_access_id, 'market_access_id.id.function')
            user_market_access_id.push(user_market_access?.id)
          }

          await getAllChildUserIds(child.id, exchange, allChildIds);
        }

        let ids = allChildIds
        const find_update_user_brokerage_details = await BrokerageDetails.findOne({ attributes: ['id'], where: { user_id: userId, exchange }, raw: true });

        if (find_update_user_brokerage_details) {
          ids.push(find_update_user_brokerage_details?.id)
        }

        return ids;
      }

      for (let index = 0; index < removed_access.length; index++) {
        const exchange = removed_access[index];

        let market_access_id = await all_market_access.find((el: any) => el.name == exchange)

        if (market_access_id) {
          let user_market_access = await UserMarketAccess.findOne({ attributes: ['id'], where: { user_id: new_user_id, market_access_id: market_access_id.id } })
          let margin_details_id: any = await MarginDetails.findOne({ attributes: ['id'], where: { user_id: new_user_id, exchange }, raw: true });
          let other_details_id: any = await OtherDetails.findOne({ attributes: ['id'], where: { user_id: new_user_id, exchange }, raw: true });

          user_margin_details_id.push(margin_details_id?.id);
          user_market_access_id.push(user_market_access?.id);
          user_other_details_id.push(other_details_id?.id);
        }

        let ids = await getAllChildUserIds(new_user_id, exchange)
        final_ids.push(...ids)
      }


      console.log('final_ids', final_ids)
      console.log('user_market_access_id', user_market_access_id)
      console.log('user_margin_details_id', user_margin_details_id)
      console.log('user_other_details_id', user_other_details_id)

      if (final_ids.length != 0) {
        await BrokerageDetails.destroy({ where: { id: { [Op.in]: final_ids } } })
      }

      if (user_market_access_id.length != 0) {
        await UserMarketAccess.destroy({ where: { id: { [Op.in]: user_market_access_id } } })
      }

      if (user_margin_details_id.length != 0) {
        await MarginDetails.destroy({ where: { id: { [Op.in]: user_margin_details_id } } })
        await MarginLimits.destroy({ where: { margin_details_id: { [Op.in]: user_margin_details_id } } })
      }

      if (user_other_details_id.length != 0) {
        await OtherDetails.destroy({ where: { id: { [Op.in]: user_other_details_id } } })
      }

      return { status: true }

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Save Brokerage Destroy Market Access :- ', error)
      return { status: false, message: RES_MESSAGE.EM500 }
    }
  }

  async createUserAccountSettingService(req: any, transaction: any) {
    try {
      const { account_setting, user_setting } = req.body;
      const { accountname, accountcode, is_replica = false, userNotes = null, password, accountType, account_limit = 0, transaction_type, openingBalance = 0, show_weekly_bill = null, my_partnership = null, downline_partnership = null, market_access = [] } = account_setting;

      console.log(userNotes, 'userNotes----userNotesuserNotes------------>')
      // const isSame = await this.arraysHaveSameValues(account_setting?.market_access, user_setting?.market_access);

      // if (!isSame && accountType != db_config.ROLE.BROKER) {
      //   await transaction.rollback();
      //   return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Market Access Value!");
      // }

      const targetRole = await Roles.findByPk(accountType, { transaction });

      if (!targetRole) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Invalid target role.");
      }

      const created_by = req.user.id;
      const created_role_id = req.user.role_id;

      if (created_role_id == db_config.ROLE.BROKER || created_role_id == db_config.ROLE.CLIENT) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can't Create Any User!");
      }

      const creator: any = await Users.findByPk(created_by, { transaction });

      if (!creator) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Invalid creator.");
      }

      const creatorRole = await Roles.findByPk(creator.role_id, { raw: true, transaction });

      if (!creatorRole) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Creator role not found.");
      }

      if (my_partnership <= 0 || my_partnership > 100 || downline_partnership <= 0 || downline_partnership > 100) {

        if (creatorRole?.id != db_config.ROLE.ADMIN && accountType != db_config.ROLE.CLIENT && accountType != db_config.ROLE.BROKER) {

          await transaction.rollback();
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Partnership values must be between 0 and 100!");

        } else {

          if (accountType != db_config.ROLE.CLIENT && accountType != db_config.ROLE.BROKER) {

            if (downline_partnership <= 0 || downline_partnership > 100) {
              await transaction.rollback();
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Downline Partnership values must be between 0 and 100!");
            }

          }

        }
      }

      const upperAccountCode = accountcode?.toUpperCase();
      const lowerUsername = accountname?.toLowerCase();

      const existingCode = await Users.findOne({
        where: { accountcode: upperAccountCode }
      });

      if (existingCode) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "Account code already exists!");
      }

      let remain_partnership = 0

      console.log(creatorRole?.id, 'creatorRole?.idcreatorRole?.id')

      // if (creatorRole?.id != db_config.ROLE.ADMIN) {

      //   if (!(creator.remain_partnership >= downline_partnership)) {
      //     await transaction.rollback()
      //     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Insufficient partnership: your remaining partnership is ${creator.remain_partnership}, but you are trying to assign ${downline_partnership}.`);
      //   }

      //   remain_partnership = creator.remain_partnership - downline_partnership;
      // }

      if (creatorRole?.id != db_config.ROLE.ADMIN) {

        if (!(creator.my_partnership > downline_partnership)) {
          await transaction.rollback()
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Insufficient partnership: your partnership is ${creator.my_partnership}, but you are trying to assign ${downline_partnership}.`);
        }

      }

      if (creatorRole?.id != db_config.ROLE.ADMIN) {
        const parent_account_limit = parseInt(creator?.account_limit)
        let total_parent_accounts = await Users.count({ where: { created_by: req?.user?.id } })
        total_parent_accounts += await Users.sum('account_limit', { where: { created_by: req?.user?.id } })

        let remail_parent_account_limit = parent_account_limit - total_parent_accounts

        if (remail_parent_account_limit <= account_limit) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You don't have enough limit to assign the requested account limit. You have only ${remail_parent_account_limit} account(s) remaining.`);
        }
      }

      let obj: any = {
        username: lowerUsername,
        accountcode: upperAccountCode,
        password: await bcrypt.hash(password, soultRoute),
        created_by,
        parent_id: created_by,
        role_id: accountType,
        account_type_id: accountType,
        default_account_limit: targetRole.default_account_limit ?? 0,
        account_limit,
        show_weekly_bill: show_weekly_bill || 0,
        my_partnership: downline_partnership || 0,
        // remain_partnership: downline_partnership,
        downline_partnership: 0,
        removeAllListeners: my_partnership,
        user_note: userNotes,
        is_replica: accountType == db_config.ROLE.BROKER ? is_replica : false
      }

      const newUser = await Users.create(obj, { transaction });
      console.log('newUsernewUser---------------->', newUser.id)
      // const update_creator_partnership = await Users.update({ remain_partnership }, { where: { id: creator.id }, transaction }) //need for remain_partnership

      // Market Access For Add SCript To Show Dashboard
      if (Array.isArray(market_access) && market_access.length > 0) {
        const accessRecords = await MarketAccess.findAll({ where: { name: market_access } });
        const accessIds = accessRecords.map(r => r.id);
        await newUser.$set('marketAccesses', accessIds);
        const find_market_user = await UserMarketAccess.findAll({ where: { user_id: newUser.id } })
        const find_added = await AddedScript.findAll({ where: { user_id: newUser.id }, raw: true });

        for (const element of market_access) {

          const find_market_id: any = accessRecords.find((el: any) => el.name == element)

          if (find_market_id) {

            const find_market = await find_market_user.find((el: any) => el.market_access_id == find_market_id.id)

            if (!find_market) {
              let obj: any = { user_id: newUser.id, market_access_id: element }
              await UserMarketAccess.create(obj)
            }

            const find = find_added.find((el: any) => el?.market_access?.toUpperCase() === element?.toUpperCase());
            const find_market_access_id = accessRecords.find((el: any) => el?.name?.toUpperCase() === element?.toUpperCase());

            if (!find && find_market_access_id) {
              let obj: any = { user_id: newUser.id, market_access: element, market_access_id: find_market_access_id?.id };
              await AddedScript.create(obj, { transaction });
            }

          }
        }
      }

      // Create Wallet And Ledger
      let wallet_history_obj: any = { user_id: newUser.id, amount: Number(openingBalance ?? 0), transaction_type: 'CREDIT', description: `Credit opening balance.` }
      const wallet_history = await UserWalletHistory.create(wallet_history_obj, { transaction })
      const wallet = await UserWallet.create({ user_id: newUser.id, balance: Number(openingBalance ?? 0) }, { transaction });

      let ledger_history: any = { user_id: newUser.id, amount: parseFloat(openingBalance ?? 0), transaction_type: 'CREDIT', description: `Credit opening balance.` }
      const ledegr_history = await UserLedgerHistory.create(ledger_history, { transaction })
      await UserLedger.create({ user_id: newUser.id, balance: parseFloat(openingBalance ?? 0) }, { transaction });

      await Users.update({ opening_balance_wallet_history_id: wallet_history.id, opening_balance_ledger_history_id: ledegr_history.id }, { where: { id: newUser.id }, transaction })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Created!", newUser)

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Create User Account Setting :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateChildUserSettings(req: any, new_user_id: number, transaction: any, changed_fields: string[]) {
    try {

      const all_childs = await Handler.getAllDownlineUsersIds(new_user_id)
      const result: any = changed_fields.reduce((acc, key) => { acc[key] = false; return acc; }, {} as Record<string, boolean>);

      await UserSetting.update(result, { where: { user_id: { [Op.in]: all_childs } }, transaction })
      return { status: true }

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Update Child User Setting :- ', error)
      return { status: false, message: RES_MESSAGE.EM500 }
    }
  }

  async checkUserSettings(req: any, new_user_id: number, transaction: any, update: boolean = false) {
    try {

      if (req.body.account_setting.accountType == db_config.ROLE.SUB_ADMIN && req.user.role_id == db_config.ROLE.ADMIN) {
        return { status: true }
      }

      const fileds = Object.keys(req.body.user_setting).filter(key => typeof req.body.user_setting[key] === 'boolean');
      let changed_fields: string[] = []
      const parent_id = req.user.id

      console.log(fileds, 'fileds------------->')
      const parent_user_setting: any = await UserSetting.findOne({ where: { user_id: parent_id }, raw: true })
      let current_user_setting: any = null

      if (update) {
        current_user_setting = await UserSetting.findOne({ where: { user_id: new_user_id }, raw: true })
      }

      if (!parent_user_setting) {
        await transaction.rollback(0)
        return { status: false, message: "Parent Setting Not Found!" }
      }

      for (const key of fileds) {
        if (parent_user_setting[key] === false && req.body.user_setting[key] === true) {
          await transaction.rollback()
          return {
            status: false,
            message: `Field "${key}" cannot be true because parent setting is false!`
          };
        }

        if (update && current_user_setting[key] === true && req.body.user_setting[key] === false) {
          changed_fields.push(key);
        }
      }

      if (update) {
        const update_child_user_setting: any = await this.updateChildUserSettings(req, new_user_id, transaction, changed_fields)

        if (!update_child_user_setting.status) {
          await transaction.rollback()
          return { status: false, message: update_child_user_setting.message }
        }
        console.log('changed fields', changed_fields)
      }

      return { status: true }

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Validate User Setting :- ', error)
      return { status: false, message: error }
    }
  }

  async createUserSettingService(req: any, new_user_id: number, transaction: any) {
    try {
      const { user_setting } = req.body;

      if (!user_setting) return null

      const check_settings: any = await this.checkUserSettings(req, new_user_id, transaction)

      if (!check_settings.status) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_settings.message)
      }

      const create_user_setting = await UserSetting.create({ ...user_setting, user_id: new_user_id }, { transaction })

      const find_markets = await MarketAccess.findAll({ attributes: ['id', 'name'], where: { name: { [Op.in]: user_setting.market_access } }, raw: true })
      let request_market_access = await Array.from(new Set(user_setting.market_access));

      console.log('request_market_access', request_market_access)

      for (let index = 0; index < request_market_access.length; index++) {
        const element = request_market_access[index];
        const market = await find_markets.find((el) => el.name == element)

        if (market) {
          let obj: any = { user_id: new_user_id, market_access_id: market.id, user_setting_id: create_user_setting.id }
          const create = await UserSquareOffMarketAccess.create(obj, { transaction })
          console.log(create, 'create', 21212)
        }
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Setting Created!", create_user_setting)

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Create User Setting :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async createBrokerDetailsService(req: any, new_user_id: number, transaction: any) {
    try {
      const { broker_details } = req.body;
      if (!broker_details) return null

      const userId = req?.user?.id

      if (!(Array.isArray(broker_details) && broker_details.length > 0)) {
        await transaction.rollback()
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "broker_details must be in array format!")
      }

      const find_creator_brokers = await Users.findAll({ where: { account_type_id: db_config.ROLE.BROKER, created_by: userId }, attributes: ['id'], raw: true });
      const creators_brokers_ids = await find_creator_brokers.map((el: any) => parseInt(el.id))
      const brokers_ids = await broker_details.map((el: any) => parseInt(el.broker_id))

      const invalidBroker = brokers_ids.find((id: any) => !creators_brokers_ids.includes(id));

      if (invalidBroker) {
        await transaction.rollback()
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Brokers!")
      }

      for (const broker of broker_details) {

        const { broker_id, broker_partnership, is_active } = broker;

        if (broker_id != 0) {
          const percent = parseFloat(String(broker_partnership).replace('%', '').trim());

          if (isNaN(percent) || percent < 0 || percent > 100) {
            await transaction.rollback()
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Invalid broker_partnership '${broker_partnership}'. Must be between 0 and 100.`);
          }

          const normalized = Math.min(Math.max(Number(percent.toFixed(2)), 0), 70);
          const find_exists = await BrokerDetails.findOne({ where: { user_id: new_user_id, broker_id } });

          if (find_exists) {
            await BrokerDetails.update({ broker_partnership: normalized, is_active: is_active ?? true }, { where: { user_id: new_user_id, broker_id }, transaction });
          } else {
            await BrokerDetails.create({ user_id: new_user_id, broker_id, broker_partnership: normalized, is_active: is_active ?? true }, { transaction });
          }
        }

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Broker Details Created!", null)

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Create Broker Details :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async saveBrokerageDetailsService(req: any, new_user_id: number, transaction: any, updateFunction: boolean = false) {
    try {

      const { brokerageDetails = [] } = req.body;
      let userId = req?.user?.id

      if (updateFunction) {
        const destroy_unselected_market_access_with_downline = await this.destroyBrokerageMarketAccess(req, new_user_id, transaction)

        if (!destroy_unselected_market_access_with_downline.status) {
          await transaction.rollback()
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, destroy_unselected_market_access_with_downline.message)
        }
      }


      for (const details of brokerageDetails) {

        const { exchange, brokerage_type, delivery_comm, min_brokrage_type_percentage_wise, min_mcx_lot_wise_brokerage, intraday_comm, allow_mcx_scripts, global_script = [], brokers = [], min_percentage_wise_brokerage, min_lot_wise_brokerage, min_fix_wise_brokerage } = details;
        const { accountType } = req.body.account_setting

        if (accountType == db_config.ROLE.CLIENT) {
          if (!brokerage_type) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "brokerage_type require!")
          }

          if (!['LOT', 'FIX', 'PERCENT'].includes(brokerage_type)) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "invalid brokerage_type!")
          }

        }

        const brokerage_calculation = await this.brokerageCalculation(req, new_user_id, details, transaction, updateFunction)

        if (!brokerage_calculation.status) {
          await transaction.rollback()
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, brokerage_calculation.message)
        }

        let brokerageDetail = await BrokerageDetails.findOne({ where: { user_id: new_user_id, exchange } });
        let obj: any = { brokerage_type, min_percentage_wise_brokerage, min_lot_wise_brokerage, min_fix_wise_brokerage, min_brokrage_type_percentage_wise, min_mcx_lot_wise_brokerage, delivery_comm, intraday_comm, allow_mcx_scripts, specific_script_name: null }

        if (brokerageDetail) {
          await brokerageDetail.update({ ...obj }, { transaction });
        } else {
          brokerageDetail = await BrokerageDetails.create({ user_id: new_user_id, exchange, ...obj }, { transaction });
        }

        // ---------- Handle Global Scripts ----------
        const incomingScriptIds = await global_script.map((s: any) => s.id).filter((id: number | null) => id != null);
        const existingScripts = await GlobalScript.findAll({ where: { brokerage_detail_id: brokerageDetail.id }, attributes: ['id'], transaction });
        const idsToDelete = await existingScripts.map(s => s.id).filter(id => !incomingScriptIds.includes(id));

        if (idsToDelete.length) await GlobalScript.destroy({ where: { id: { [Op.in]: idsToDelete } }, transaction });

        for (const script of global_script) {

          const { selected_script, specific_script_name = null, delivery_comm, intraday_comm, id = null } = script;

          if (id) {

            const findScript = await GlobalScript.findOne({ where: { id } });

            if (findScript) {
              await findScript.update({ brokerage_detail_id: brokerageDetail.id, selected_script, specific_script_name: selected_script?.toLowerCase() === 'all' ? null : specific_script_name, delivery_comm, intraday_comm }, { transaction });
            }

          } else {
            await GlobalScript.create({ brokerage_detail_id: brokerageDetail.id, selected_script, specific_script_name: selected_script?.toLowerCase() === 'all' ? null : specific_script_name, delivery_comm, intraday_comm }, { transaction });
          }
        }

        // ---------- Handle UserBrokerDetails & BrokerScriptDetails ----------

        if (brokers && brokers.length != 0) {
          const find_creator_brokers = await Users.findAll({ where: { account_type_id: db_config.ROLE.BROKER, created_by: userId }, attributes: ['id'], raw: true });
          const creators_brokers_ids = await find_creator_brokers.map((el: any) => parseInt(el.id))
          const brokers_ids = await brokers.map((el: any) => parseInt(el.broker_id))

          const invalidBroker = brokers_ids.find((id: any) => !creators_brokers_ids.includes(id));

          if (invalidBroker) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Brokers!")
          }
        }


        for (const broker of brokers) {

          const { broker_id, delivery_comm: bDelivery, intraday_comm: bIntraday, script: brokerScripts = [] } = broker;

          if (!broker_id) continue; // Skip if broker_id missing

          const brokerExists = await Users.findByPk(broker_id);
          if (!brokerExists) continue; // Skip if broker user not found

          // Find or create user broker
          let userBroker = await UserBrokerDetails.findOne({ where: { user_id: new_user_id, brokerage_detail_id: brokerageDetail.id, broker_id } });

          if (userBroker) {
            await userBroker.update({ delivery_comm: bDelivery, intraday_comm: bIntraday }, { transaction });
          } else {
            userBroker = await UserBrokerDetails.create({ user_id: new_user_id, brokerage_detail_id: brokerageDetail.id, broker_id, delivery_comm: bDelivery, intraday_comm: bIntraday }, { transaction });
          }

          // Handle broker scripts
          const existingScripts = await BrokerScriptDetails.findAll({ where: { user_broker_details_id: userBroker.id, broker_id } });
          const existingMap = new Map(existingScripts.map(s => [s.id, s]));
          const incomingMap = new Map(brokerScripts.map((s: any) => [s.id, s]));

          // Delete scripts not in incoming
          const idsToDeleteScripts = existingScripts.filter(s => !incomingMap.has(s.id)).map(s => s.id);
          if (idsToDeleteScripts.length) await BrokerScriptDetails.destroy({ where: { id: { [Op.in]: idsToDeleteScripts } }, transaction });

          for (const bs of brokerScripts) {

            const { selected_script, specific_script_name = null, delivery_comm, intraday_comm, id = null } = bs;

            if (id && existingMap.has(id)) {
              await BrokerScriptDetails.update({ user_broker_details_id: userBroker.id, broker_id, selected_script, specific_script_name: selected_script?.toLowerCase() === 'all' ? null : specific_script_name, delivery_comm, intraday_comm }, { where: { id }, transaction });
            } else {
              let obj: any = { user_broker_details_id: userBroker.id, broker_id, selected_script, specific_script_name: selected_script?.toLowerCase() === 'all' ? null : specific_script_name, delivery_comm, intraday_comm };
              await BrokerScriptDetails.create(obj, { transaction });
            }
          }
        }
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Brokerage Details Created!", null)

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Save Brokerage Details :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // async checkMarginValidation(req: any, new_user_id: number, block: any, parent_margin_details: any, transaction: any, updateFunction: boolean = false) {
  //   try {

  //     const { margin_value, margin_type = 'lot' } = block;

  //     const parent_margin_type = parent_margin_details.margin_type?.toUpperCase()
  //     const parent_margin_value = parent_margin_details.margin_value

  //     if (parent_margin_type !== margin_type?.toUpperCase()) {
  //       await transaction.rollback()
  //       return { status: false, message: `Please select margin type ${parent_margin_type}!` }
  //     }

  //     if (parseFloat(parent_margin_value) > parseFloat(margin_value)) {
  //       await transaction.rollback()
  //       return { status: false, message: `Margin value should be at least ${parent_margin_value}!` }
  //     }

  //     return { status: true }

  //   } catch (error: any) {
  //     if (transaction && !transaction.finished) {
  //       try { await transaction.rollback(); } catch { }
  //     }
  //     console.log('Error - Check Margin Validation :- ', error)
  //     return { status: false, message: error }
  //   }
  // }

  async checkMarginValidation(req: any, new_user_id: number, block: any, parent_margin_details: any, market: any, transaction: any, updateFunction: boolean = false) {
    try {

      const { margin_value, margin_type = null, margin_lot_value = null, margin_amount_value = null } = block;
      const { accountType, accountname } = req.body.account_setting
      const parent_role_id = req.user.role_id
      const parent_id = req.user.id

      if (req.user.role_id == db_config.ROLE.ADMIN) {

        if (!updateFunction) {
          return { status: true }
        } else {
          if (!parent_margin_details) {
            return { status: true }
          }
        }

      }

      if (accountType != db_config.ROLE.CLIENT && updateFunction) {

        const find_child_users_id = await Users.findAll({ attributes: ['id', 'account_type_id'], where: { created_by: new_user_id }, raw: true })
        let find_update_user_margin_details: any = await MarginDetails.findOne({ where: { user_id: new_user_id, market_access_id: market?.id }, raw: true })
        console.log(find_update_user_margin_details, 'find_update_user_margin_detailsfind_update_user_margin_detailsfind_update_user_margin_details')


        //increate_comission        
        for (let index = 0; index < find_child_users_id.length; index++) {
          const element = find_child_users_id[index];

          let find_child_margin_details: any = await MarginDetails.findOne({ where: { user_id: element.id, market_access_id: market?.id }, raw: true })


          if (find_child_margin_details) {

            if (element.account_type_id == db_config.ROLE.CLIENT) {

              if (find_child_margin_details.margin_type?.toUpperCase() == "LOT") {

                if (find_update_user_margin_details.margin_lot_value < margin_lot_value) {
                  return { status: false, message: `For ${market.name}, please ask ${accountname} to increase their client downline margin_lot_value!` }
                }

              }

              if (find_child_margin_details.margin_type?.toUpperCase() == "AMOUNT") {

                if (find_update_user_margin_details.margin_amount_value < margin_amount_value) {
                  return { status: false, message: `For ${market.name}, please ask ${accountname} to increase their client downline margin_amount_value!` }
                }

              }

            } else {

              if (find_update_user_margin_details.margin_lot_value < margin_lot_value) {

                if (find_child_margin_details.margin_lot_value <= margin_lot_value) {
                  return { status: false, message: `For ${market.name}, please ask ${accountname} to increase their client downline margin_lot_value!` }
                }

              }

              if (find_update_user_margin_details.margin_amount_value < margin_amount_value) {

                if (find_child_margin_details.margin_amount_value <= margin_amount_value) {
                  return { status: false, message: `For ${market.name}, please ask ${accountname} to increase their client downline margin_amount_value!` }
                }

              }

            }
          }

        }

      }

      if (accountType == db_config.ROLE.SUB_ADMIN || accountType == db_config.ROLE.BROKER) {
        return { status: true }
      }

      if (parent_role_id == db_config.ROLE.CLIENT) {
        return { status: false, message: "Client Not Create Any Users!" }
      }


      let parent_value = 0

      if (accountType == db_config.ROLE.CLIENT) {
        if (margin_type?.toUpperCase() === "LOT") {
          parent_value = parent_margin_details?.margin_lot_value
        } else {
          parent_value = parent_margin_details?.margin_amount_value
        }
      }

      if (accountType == db_config.ROLE.CLIENT) {

        if (parent_value > margin_value) {
          return { status: false, message: `For ${market.name}, the minimum margin value for '${margin_type}' is ${parent_value}!` }
        }

      } else {

        if (parent_margin_details.margin_lot_value > margin_lot_value) {
          return { status: false, message: `For ${market.name}, the minimum margin value for 'Lot' is ${parent_value}!` }
        }

        if (parent_margin_details.margin_amount_value > margin_amount_value) {
          return { status: false, message: `For ${market.name}, the minimum margin value for 'Amount' is ${parent_value}!` }
        }

      }

      return { status: true }

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Check Margin Validation :- ', error)
      return { status: false, message: RES_MESSAGE.EM500 }
    }
  }

  async saveMarginDetailsService(req: any, new_user_id: number, transaction: any, update: boolean = false) {
    try {

      const { margin_limits_details = [] } = req.body
      let all_market = await MarketAccess.findAll({ attributes: ['id', 'name'], raw: true })
      let all_margins = await MarginDetails.findAll({ where: { user_id: new_user_id }, raw: true });
      let all_parent_margins = await MarginDetails.findAll({ where: { user_id: req?.user?.id }, raw: true });

      console.log(all_parent_margins, 'all_parent_margins--------------------------->')

      for (const block of margin_limits_details) {

        let { exchange, margin_value, margin_lot_value = 0, margin_amount_value = 0, free_space, margin_limits = [], lqv_type = null, margin_type = 'lot', down_line_client_limit = 0 } = block;

        if (lqv_type?.trim() == '') {
          lqv_type = null
        }

        if (lqv_type?.trim() != '' && lqv_type) {
          if (!['LOT', 'QUANTITY', 'VALUE'].includes(lqv_type)) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `invalid lqv_type for ${exchange}!`)
          }
        }

        let obj: any = { down_line_client_limit, margin_lot_value, margin_amount_value, margin_value, free_space, lqv_type, margin_type: margin_type?.toUpperCase() }
        let market_name = await all_market.find((el: any) => el.name == exchange)
        let marginDetails = all_margins.find((el: any) => el.market_access_id == market_name?.id)
        let parentMarginDetails = all_parent_margins.find((el: any) => el.market_access_id == market_name?.id)

        const check_margin_validation: any = await this.checkMarginValidation(req, new_user_id, block, parentMarginDetails, market_name, transaction)

        if (!check_margin_validation.status) {
          await transaction.rollback()
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_margin_validation.message)
        }

        console.log('create---------->', { user_id: new_user_id, exchange, ...obj, market_access_id: market_name?.id })

        if (marginDetails) {
          await MarginDetails.update({ ...obj, market_access_id: market_name?.id }, { where: { id: marginDetails.id }, transaction });
        } else {
          marginDetails = await MarginDetails.create({ user_id: new_user_id, exchange, ...obj, market_access_id: market_name?.id }, { transaction });
        }

        const incomingScriptIds = margin_limits.map((s: any) => s.id).filter((id: number | null) => id != null);
        const existingScripts = await MarginLimits.findAll({ where: { margin_details_id: marginDetails.id }, attributes: ['id'], transaction });
        const idsToDelete = existingScripts.map(s => s.id).filter(id => !incomingScriptIds.includes(id));

        if (idsToDelete.length) await MarginLimits.destroy({ where: { id: { [Op.in]: idsToDelete } }, transaction });

        for (const limit of margin_limits) {

          const { id = null } = limit;
          let obj: any = { margin_details_id: marginDetails.id, lqv_type: limit.lqv_type ?? null, strike: limit.strike ?? null, select_script: limit.select_script, specific_script_name: limit.select_script?.toLowerCase() === 'all' ? null : limit.specific_script_name, min_order: limit.min_order, max_order: limit.max_order, position_limit: limit.position_limit }

          if (id) {
            await MarginLimits.update({ ...obj }, { where: { id }, transaction });
          } else {
            const createdMargin = await MarginLimits.create({ ...obj }, { transaction });
          }
        }
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Margin Details Created!", null)

    } catch (error) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.error("Error - Save Margin Details :- ", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error");
    }
  }

  async saveOtherDetailsService(req: any, new_user_id: number, transaction: any) {
    try {

      const { other_details = [] } = req.body
      let all_market = await MarketAccess.findAll({ attributes: ['id', 'name'], raw: true })

      if (!Array.isArray(other_details)) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "other details must be in array!");
      }

      let parent_other_details: any = null

      if (req?.user.account_type_id != db_config.ROLE.ADMIN) {
        parent_other_details = await OtherDetails.findAll({ where: { user_id: req.user.id }, raw: true });
      }

      const find_other_details = await OtherDetails.findAll({ where: { user_id: new_user_id }, raw: true });

      for (const detail of other_details) {

        let market_name = await all_market.find((el: any) => el.name == detail?.exchange)
        await OtherDetailsScripts.destroy({ where: { user_id: new_user_id, market_access_id: market_name?.id }, transaction })
        let find_other = await find_other_details.find((el) => el.market_access_id == market_name?.id);
        let find_parent_other = null;

        if (req?.user.account_type_id != db_config.ROLE.ADMIN) {
          find_parent_other = await parent_other_details.find((el: any) => el.market_access_id == market_name?.id);
        }

        let obj: any = {
          min_rate_script_block: detail.min_rate_script_block != null ? Number(detail.min_rate_script_block) : null,
          type: detail.type ?? null,
          fresh_limit_allowed: detail.fresh_limit_allowed,
          short_sell_allowed: detail?.short_sell_allowed,
          limit_order_allowed: detail?.limit_order_allowed,
          allowed_quantity_trading: detail?.allowed_quantity_trading,
          no_of_script: detail.no_of_script != null ? Number(detail.no_of_script) : null,
          market_access_id: market_name?.id
        }

        if (req?.user.account_type_id != db_config.ROLE.ADMIN) {
          obj = {
            min_rate_script_block: detail.min_rate_script_block != null ? Number(detail.min_rate_script_block) : null,
            type: detail.type ?? null,
            fresh_limit_allowed: find_parent_other?.fresh_limit_allowed ? Boolean(detail.fresh_limit_allowed) : false,
            short_sell_allowed: find_parent_other?.short_sell_allowed ? Boolean(detail.short_sell_allowed) : false,
            limit_order_allowed: find_parent_other?.limit_order_allowed ? Boolean(detail.limit_order_allowed) : false,
            allowed_quantity_trading: find_parent_other?.allowed_quantity_trading ? Boolean(detail.allowed_quantity_trading) : false,
            no_of_script: detail.no_of_script != null ? Number(detail.no_of_script) : null,
            market_access_id: market_name?.id
          }
        }


        if (find_other) {
          await OtherDetails.update({ ...obj } as any, { where: { user_id: Number(new_user_id), market_access_id: market_name?.id }, transaction, });
        } else {
          await OtherDetails.create({ user_id: Number(new_user_id), exchange: detail.exchange ?? null, ...obj } as any, { transaction, });
        }

        console.log(detail.scripts, 'detail.scripts?--------->')

        const scripts = detail.scripts?.map((el: string) => {
          return { user_id: new_user_id, market_access_id: market_name?.id, type: detail.type?.toUpperCase(), script_name: el }
        }) || []


        console.log(scripts, 'detail.scripts?--------->')


        if (scripts?.length != 0) {
          await OtherDetailsScripts.bulkCreate(scripts, { transaction })
        }

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Other Details Created!", null)

    } catch (error) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.error("Error - Save Other Details :- ", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error");
    }
  }

  async updateUserAccountSettingService(req: any, transaction: any, userId: number) {
    try {
      const { account_setting, user_setting } = req.body;
      let { accountcode, accountType, update_role_id = null, accountname, account_limit = 0, transaction_type, openingBalance = 0, userNotes=null, show_weekly_bill, my_partnership = 0, downline_partnership = 0, market_access = [] } = account_setting;

      const find_user: any = await Users.findOne({ where: { id: req?.user?.id }, raw: true })

      if (!find_user) {
        await transaction.rollback()
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Parent User Not Fount!")
      }

      const find_exists: any = await Users.findOne({ where: { accountcode: accountcode?.toUpperCase() }, raw: true })

      if (find_exists.id != userId) {
        await transaction.rollback()
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "User Alerady Exists!")
      }

      const created_role_id = req.user.role_id;

      if (!update_role_id) {
        update_role_id = find_exists?.role_id
      } else {

        const roles = await Roles.findOne({ where: { id: update_role_id }, raw: true })

        if (!roles) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "invalid update_role_id!")
        }

      }

      if (created_role_id == db_config.ROLE.BROKER || created_role_id == db_config.ROLE.CLIENT) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can't Update Any User!");
      }

      // const isSame = await this.arraysHaveSameValues(account_setting?.market_access, user_setting?.market_access);

      // if (!isSame && find_user?.account_type_id != db_config.ROLE.BROKER) {
      //   await transaction.rollback();
      //   return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Market Access Value!");
      // }

      const find_update_user: any = await Users.findOne({ where: { id: userId }, raw: true })

      if (!find_update_user) {
        await transaction.rollback()
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "User Not Fount!")
      }

      console.log(my_partnership, downline_partnership, '-accountType---')

      if ((my_partnership < 1 || my_partnership > 100 || downline_partnership < 1 || downline_partnership > 100) && accountType != db_config.ROLE.CLIENT && accountType != db_config.ROLE.BROKER) {
        await transaction.rollback();
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Partnership values must be between 1 and 100!");
      }

      //for remain_partnership
      // if (find_user.account_type_id != db_config.ROLE.ADMIN) { // exclude
      // if (find_update_user?.my_partnership >= downline_partnership) {
      //   //decrement
      //   let differance = find_update_user?.my_partnership - downline_partnership
      //   let parent_remain = find_user.remain_partnership + differance

      //   if (parent_remain < 1 || parent_remain > 100) {
      //     await transaction.rollback()
      //     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You don't have enough partnership to assign!")
      //   }

      //   let update_user_remail = find_update_user?.remain_partnership - differance

      //   if (update_user_remail < 0) {
      //     await transaction.rollback()
      //     return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Ask ${find_update_user.username} to reduce the partnership assigned to their downline users before decreasing their own partnership!`)
      //   }

      //   if (find_user.account_type_id != db_config.ROLE.ADMIN) {
      //     await Users.update({ my_partnership: downline_partnership, remain_partnership: update_user_remail }, { where: { id: userId }, transaction })
      //     await Users.update({ remain_partnership: parent_remain }, { where: { id: req?.user?.id }, transaction })
      //   } else {
      //     await Users.update({ my_partnership: downline_partnership, remain_partnership: update_user_remail }, { where: { id: userId }, transaction })
      //   }

      // } else {
      //   //increment
      //   let differance = downline_partnership - find_update_user?.my_partnership
      //   let parent_remain = find_user.remain_partnership - differance

      //   if (find_user.account_type_id != db_config.ROLE.ADMIN) {

      //     if (parent_remain < 0) {
      //       await transaction.rollback()
      //       return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You don't have enough partnership to assign!")
      //     }

      //     await Users.update({ remain_partnership: parent_remain }, { where: { id: req?.user?.id }, transaction })
      //     await Users.update({ my_partnership: downline_partnership, remain_partnership: (find_update_user?.remain_partnership + differance) }, { where: { id: userId }, transaction })
      //   } else {
      //     await Users.update({ my_partnership: downline_partnership, remain_partnership: (find_update_user?.remain_partnership + differance) }, { where: { id: userId }, transaction })
      //   }

      // }
      // } // exclude

      if (find_user.account_type_id != db_config.ROLE.ADMIN && find_user.account_type_id != db_config.ROLE.CLIENT) {

        if (!(find_user.my_partnership > downline_partnership)) {
          await transaction.rollback()
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Insufficient partnership: your partnership is ${find_user.my_partnership}, but you are trying to assign ${downline_partnership}.`);
        }

      }

      // const wallet: any = await UserWallet.findOne({ where: { user_id: userId }, raw: true })

      // if (wallet) {

      //   const wallet_history: any = await UserWalletHistory.findOne({ where: { id: find_update_user.opening_balance_wallet_history_id }, raw: true })

      //   if (wallet_history.amount > parseFloat(openingBalance ?? 0)) {

      //     let differance: any = parseFloat(wallet_history.amount) - parseFloat(openingBalance ?? 0)
      //     let wait_differance = Math.abs(differance)
      //     const remain_balance: any = parseFloat(wallet.balance) - wait_differance

      //     await UserWallet.update({ balance: remain_balance?.toFixed(2) }, { where: { user_id: userId }, transaction })
      //     await UserWalletHistory.update({ amount: differance?.toFixed(2) }, { where: { id: find_update_user.opening_balance_wallet_history_id }, transaction })

      //     let history = { user_id: userId, amount: differance, transaction_type: 'DEBIT', description: 'Debit opening balance.' }
      //     await UserWalletHistory.create(history, { transaction })


      //   } else {


      //     let differance: any = parseFloat(openingBalance ?? 0) - parseFloat(wallet_history.amount)
      //     const remain_balance: any = parseFloat(wallet.balance) + Math.abs(differance)

      //     await UserWallet.update({ balance: remain_balance?.toFixed(2) }, { where: { user_id: userId }, transaction })
      //     await UserWalletHistory.update({ amount: differance?.toFixed(2) }, { where: { id: find_update_user.opening_balance_wallet_history_id }, transaction })

      //     let history = { user_id: userId, amount: differance, transaction_type: 'CREDIT', description: 'Credit opening balance.' }
      //     await UserWalletHistory.create(history, { transaction })
      //   }

      // }

      // const ledger: any = await UserLedger.findOne({ where: { user_id: userId }, raw: true })

      // if (ledger) {

      //   const ledger_history: any = await UserLedgerHistory.findOne({ where: { id: find_update_user.opening_balance_ledger_history_id }, raw: true })

      //   if (ledger_history.amount > parseFloat(openingBalance ?? 0)) {

      //     let differance = parseFloat(ledger_history.amount) - parseFloat(openingBalance ?? 0)
      //     const remain_balance: any = parseFloat(ledger.balance) - Math.abs(differance)

      //     await UserLedger.update({ balance: remain_balance?.toFixed(2) }, { where: { user_id: userId }, transaction })
      //     await UserLedgerHistory.update({ amount: differance?.toFixed(2) }, { where: { id: find_update_user.opening_balance_ledger_history_id }, transaction })

      //     let history = { user_id: userId, amount: differance, transaction_type: 'DEBIT', description: 'Debit opening balance.' }
      //     await UserLedgerHistory.create(history, { transaction })


      //   } else {
      //     let differance = parseFloat(openingBalance ?? 0) - parseFloat(ledger_history.amount)
      //     const remain_balance: any = parseFloat(ledger.balance) + Math.abs(differance)

      //     await UserLedger.update({ balance: remain_balance?.toFixed(2) }, { where: { user_id: userId }, transaction })
      //     await UserLedgerHistory.update({ amount: differance?.toFixed(2) }, { where: { id: find_update_user.opening_balance_ledger_history_id }, transaction })

      //     let history = { user_id: userId, amount: differance, transaction_type: 'CREDIT', description: 'Credit opening balance.' }
      //     await UserLedgerHistory.create(history, { transaction })
      //   }

      // }

      // Market Access For Add SCript To Show Dashboard
      if (Array.isArray(market_access) && market_access.length > 0) {
        const accessRecords = await MarketAccess.findAll({ where: { name: market_access }, attributes: ['id', 'name'], raw: true });
        const accessIds = accessRecords.map(r => r.id);
        const find_added = await AddedScript.findAll({ where: { user_id: userId }, raw: true });
        const find_market_user = await UserMarketAccess.findAll({ where: { user_id: userId } })

        for (const element of accessIds) {

          const find_market = await find_market_user.find((el: any) => el.market_access_id == element)

          if (!find_market) {
            let obj: any = { user_id: userId, market_access_id: element }
            await UserMarketAccess.create(obj)
          }

          const find = find_added.find((el: any) => el?.market_access_id == element);
          const find_market_access_name = accessRecords.find((el: any) => el?.id === element);

          if (!find && find_market_access_name) {
            let obj: any = { user_id: userId, market_access: find_market_access_name?.name, market_access_id: element };
            await AddedScript.create(obj, { transaction });
          }
        }
      }

      //account limits 

      const parent_account_limit = parseInt(find_user?.account_limit)
      let total_child_account_limit = await Users.sum("account_limit", {
        where: { created_by: req?.user?.id }
      });
      total_child_account_limit += await Users.count({
        where: { created_by: req?.user?.id }
      });

      const finds = await Users.findAll({ where: { created_by: req?.user?.id }, attributes: ['id'], raw: true })
      let remail_parent_account_limit = parent_account_limit - total_child_account_limit

      if (account_limit >= find_update_user?.account_limit) {
        //increment

        let diff = account_limit - find_update_user?.account_limit

        if (find_user.account_type_id != db_config.ROLE.ADMIN) {
          if (remail_parent_account_limit >= diff) {
            await Users.update({ account_limit }, { where: { id: userId }, transaction })
          } else {
            await transaction.rollback()
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `You don't have enough account limit to assign to ${find_update_user?.username}`)
          }
        } else {
          await Users.update({ account_limit }, { where: { id: userId }, transaction })
        }

      } else {
        //decrement
        let diff = find_update_user?.account_limit - account_limit
        let total_children_account_limit = await Users.sum("account_limit", {
          where: { created_by: userId }
        });
        total_children_account_limit = await Users.count({
          where: { created_by: userId }
        });

        if (diff >= total_children_account_limit) {
          await Users.update({ account_limit }, { where: { id: userId }, transaction })
        } else {
          await transaction.rollback()
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Cannot assign the specified account limit to ${find_update_user?.username} because the assigned limit is already allocated to existing child accounts.`)
        }

      }

      let obj: any = {
        username: accountname?.toLowerCase(),
        user_note: userNotes,
        show_weekly_bill,
        role_id: update_role_id,
        my_partnership: downline_partnership || 0 //exclude for remain_partnership
      }

      await Users.update({ ...obj }, { where: { id: userId }, transaction })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Update Successfully!", null)

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Update User Account Setting :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateUserSettingService(req: any, transaction: any, userId: number) {
    try {

      const { user_setting } = req.body
      const find_user_setting = await UserSetting.findOne({ where: { user_id: userId } })

      if (!find_user_setting) {
        return null
      }

      const check_settings: any = await this.checkUserSettings(req, userId, transaction, true)

      if (!check_settings.status) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, check_settings.message)
      }

      if (user_setting.hasOwnProperty("only_position_squareoff") && user_setting.only_position_squareoff === true) {
        if (!find_user_setting.only_position_squareoff) {
          await Users.update(
            { user_end_date: new Date() },
            { where: { id: userId }, transaction }
          );
        }
      }


      await UserSetting.update({ ...user_setting }, { where: { user_id: userId }, transaction })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Setting Update Successfully!", null)

    } catch (error: any) {
      if (transaction && !transaction.finished) {
        try { await transaction.rollback(); } catch { }
      }
      console.log('Error - Update User Setting :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async createUserService(req: any, reply: any) {
    let transaction = await db.transaction();

    try {
      const { account_setting } = req.body;
      const { accountType } = account_setting;

      //1
      const userAccountSetting = await this.createUserAccountSettingService(req, transaction);

      if (userAccountSetting.error) {
        console.log('userAccountSetting', userAccountSetting)
        return userAccountSetting
      }

      if (parseInt(accountType) == db_config.ROLE.BROKER) {
        await transaction.commit()
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Created Successfully!", null)
      }

      //2
      let new_user_id = parseInt(userAccountSetting?.data?.data?.id)
      const userSetting = await this.createUserSettingService(req, new_user_id, transaction);

      if (userSetting.error) {
        console.log('userSetting', userSetting)
        return userSetting
      }

      //3
      const userBrokerDetails = await this.createBrokerDetailsService(req, new_user_id, transaction);

      if (userBrokerDetails?.error) {
        console.log('userBrokerDetails', userBrokerDetails)
        return userBrokerDetails
      }

      //4
      const saveBrokerageDetails = await this.saveBrokerageDetailsService(req, new_user_id, transaction);

      if (saveBrokerageDetails.error) {
        console.log('saveBrokerageDetails', saveBrokerageDetails)
        return saveBrokerageDetails
      }

      //5
      const saveMarginDetails = await this.saveMarginDetailsService(req, new_user_id, transaction);

      if (saveMarginDetails.error) {
        console.log('saveMarginDetails', saveMarginDetails)
        return saveMarginDetails
      }

      //6
      const saveOtherDetails = await this.saveOtherDetailsService(req, new_user_id, transaction);

      if (saveOtherDetails.error) {
        console.log('saveOtherDetails', saveOtherDetails)
        return saveOtherDetails
      }

      await transaction.commit()
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Created Successfully!", null)

    } catch (error: any) {
      console.log('Error - Create User :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
    }
  }

  async updateUserService(req: any, reply: any) {
    let transaction = await db.transaction();

    try {
      const { account_setting } = req.body;
      const { accountType } = account_setting
      const { userId } = req.params;

      const find_user = await Users.findOne({ where: { id: parseInt(userId), created_by: req?.user?.id }, raw: true })

      if (!find_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "User Not Fount!")
      }

      const getBeforeUpdateData = await this.getUserByIdService({ ...req, user: { id: find_user?.created_by } })
      let save_log = null;

      if (getBeforeUpdateData?.success?.status) {

        const plainData = {
          account_setting: getBeforeUpdateData?.data?.data.account_setting,
          role: getBeforeUpdateData?.data?.data.role?.get({ plain: true }),
          user_wallet: getBeforeUpdateData?.data?.data.user_wallet,
          user_setting: getBeforeUpdateData?.data?.data.user_setting?.get({ plain: true }),
          margin_limits_details: getBeforeUpdateData?.data?.data.margin_limits_details?.map((m: any) => m.get({ plain: true })),
          brokerageDetails: getBeforeUpdateData?.data?.data.brokerageDetails?.map((b: any) => b.get({ plain: true })),
          other_details: getBeforeUpdateData?.data?.data.other_details?.map((o: any) => o.get({ plain: true }))
        };

        let old_value = JSON.stringify(plainData, null, 2)

        let obj: any = { user_id: find_user?.id, old_value, updated_by: req?.user?.id, ip_address: req?.ip_address, mode: find_user?.mode }
        save_log = await UserEditLog.create(obj, {transaction})

      }

      //1
      const userAccountSetting = await this.updateUserAccountSettingService(req, transaction, parseInt(userId));

      if (userAccountSetting?.error) {
        console.log('userAccountSetting', userAccountSetting)
        return userAccountSetting
      }

      if (parseInt(accountType) == db_config.ROLE.BROKER) {
        await transaction.commit()
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Update Successfully!", null)
      }

      //2
      const userSetting = await this.updateUserSettingService(req, transaction, userId);

      if (userSetting?.error) {
        console.log('userSetting', userSetting)
        return userSetting
      }

      //3
      const userBrokerDetails = await this.createBrokerDetailsService(req, userId, transaction);

      if (userBrokerDetails?.error) {
        console.log('userBrokerDetails', userBrokerDetails)
        return userBrokerDetails
      }

      //4
      const saveBrokerageDetails = await this.saveBrokerageDetailsService(req, userId, transaction, true);

      if (saveBrokerageDetails?.error) {
        console.log('saveBrokerageDetails', saveBrokerageDetails)
        return saveBrokerageDetails
      }

      //5
      const saveMarginDetails = await this.saveMarginDetailsService(req, userId, transaction, true);

      if (saveMarginDetails?.error) {
        console.log('saveMarginDetails', saveMarginDetails)
        return saveMarginDetails
      }

      //6
      const saveOtherDetails = await this.saveOtherDetailsService(req, userId, transaction);

      if (saveOtherDetails?.error) {
        console.log('saveOtherDetails', saveOtherDetails)
        return saveOtherDetails
      }

      if (save_log) {
        const getBeforeUpdateData = await this.getUserByIdService({ ...req, user: { id: find_user?.created_by } })

        if (getBeforeUpdateData?.success?.status) {

          const plainData = {
            account_setting: getBeforeUpdateData?.data?.data.account_setting,
            role: getBeforeUpdateData?.data?.data.role?.get({ plain: true }),
            user_wallet: getBeforeUpdateData?.data?.data.user_wallet,
            user_setting: getBeforeUpdateData?.data?.data.user_setting?.get({ plain: true }),
            margin_limits_details: getBeforeUpdateData?.data?.data.margin_limits_details?.map((m: any) => m.get({ plain: true })),
            brokerageDetails: getBeforeUpdateData?.data?.data.brokerageDetails?.map((b: any) => b.get({ plain: true })),
            other_details: getBeforeUpdateData?.data?.data.other_details?.map((o: any) => o.get({ plain: true }))
          };

          let new_value = JSON.stringify(plainData, null, 2)
          await UserEditLog.update({ new_value }, { where: { id: save_log?.id }, transaction })

        }
      }

      await transaction.commit()
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User Update Successfully!", null)

    } catch (error: any) {
      console.log('Error - Create User :- ', error)
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
    }
  }

  async getUserCountService(req: any) {
    try {
      const userId = req?.user?.id
      const { role_id } = req?.user
      const user_role_name = req.body.role
      const { page_no = 1, limit = 10, start_date = null, end_date = null, broker_id = null, master_id = null } = req?.body
      let where: any = {};

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (master_id && req?.user?.account_type_id != db_config.ROLE.BROKER && req?.user?.account_type_id != db_config.ROLE.DEALER && req?.user?.account_type_id != db_config.ROLE.CLIENT) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: userId, account_type_id: { [Op.notIn]: [db_config.ROLE.CLIENT, db_config.ROLE.BROKER, db_config.ROLE.ADMIN] } }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        const ids = await Handler.getAllDownlineUsersIds(master_id)

        where.id = { [Op.in]: ids }
        delete where.created_by
      }

      if (broker_id) {

        let find_user = null

        if (master_id && req?.user?.account_type_id == db_config.ROLE.ADMIN) {
          find_user = await Users.findOne({ where: { id: broker_id, created_by: master_id, account_type_id: db_config.ROLE.BROKER }, raw: true })
        } else {
          find_user = await Users.findOne({ where: { id: broker_id, created_by: req?.user?.id, account_type_id: db_config.ROLE.BROKER }, raw: true })
        }

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid broker!')
        }

        const clients = await ClientBrokerDetails.findAll({ attributes: ['client_id'], where: { broker_id }, raw: true });
        let client_ids = [...new Set(clients.map((el) => el.client_id))];
        where.id = { [Op.in]: client_ids }

      }

      const find_role = await Roles.findOne({ where: { role_name: user_role_name }, raw: true })

      if (!find_role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Role Not Found!")
      }

      const roleId = find_role.id
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const rolePermissions: Record<number, number[]> = {
        1: [2],              // admin → subadmin
        2: [3, 4, 5, 6, 7],  // subadmin → super-master, master broker, delor, client
        3: [4, 5, 6, 7],     // super-master → master broker, delor, client
        4: [5, 6, 7],        // master broker → delor, broker, client
        5: [6, 7],           // delor → broker, client
        6: [],               // broker → none
        7: []                // client → none
      }

      const role = await Roles.findAll({ raw: true })
      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = null

      if (db_config.ROLE.CLIENT == find_role?.id) {

        users = await Users.findAndCountAll({
          attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
          where: { created_by: userId, role_id: roleId },
          include: [
            {
              model: Roles,
              as: "role",
              attributes: ["id", "role_name"]
            },
            {
              model: BrokerDetails,
              attributes: ['id'],
              include: [
                {
                  model: Users,
                  as: 'user',
                  attributes: ['username', 'accountcode']
                }
              ]
            },
            {
              model: Users,
              as: 'creator',
              attributes: ['id', 'username', 'accountcode', 'createdAt', 'updatedAt']
            }
          ],
          distinct: true,
          col: 'id',
          offset: (parseInt(page_no) - 1) * parseInt(limit),
          limit: parseInt(limit)
        });

      } else {

        users = await Users.findAndCountAll({
          attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
          where: { created_by: userId, role_id: roleId },
          include: [
            { model: Roles, as: "role", attributes: ["id", "role_name"] }
          ],
          offset: (parseInt(page_no) - 1) * parseInt(limit),
          limit: parseInt(limit)
        });

      }

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: db_config.ROLE.CLIENT == find_role?.id ? { client: u?.dataValues.brokerDetails.length } : counts };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Get Successfully!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error From Delete User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getUserByIdService(req: any) {
    try {
      const { userId } = req.params;
      const { id } = req?.user

      const find_parent = await Users.findOne({ where: { id }, attributes: ['my_partnership'], raw: true })
      const find_get_user_role = await await Users.findOne({ where: { id: userId }, attributes: ['account_type_id'], raw: true })

      if (!find_get_user_role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User Not Found!')
      }

      const find_account_setting = await Users.findOne({
        attributes: [
          [
            Sequelize.literal(`
              json_build_object(
                'accountname', "Users"."username",
                'accountcode', "Users"."accountcode",
                'accountType', "Users"."account_type_id",
                'update_role_id', "Users"."role_id",
                'openingBalance', COALESCE("user_wallet"."balance", 0),
                'my_partnership', (${find_parent?.my_partnership ?? 0} - COALESCE("Users"."downline_partnership", 0)),
                'marketAccess', COALESCE((SELECT json_agg(ma.name) FROM user_market_access uma JOIN market_access ma ON ma.id = uma.market_access_id WHERE uma.user_id = "Users".id), '[]'),
                'account_limit', "Users"."account_limit",
                'show_weekly_bill', "Users"."show_weekly_bill",
                'downline_partnership', "Users"."my_partnership",
                'userNote', "Users"."user_note"
              )
            `),
            'account_setting',
          ],
        ],
        where: { id: userId },
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: ['id', 'role_name']
          },
          {
            model: UserWallet,
            attributes: ['id', 'balance'],
            order: [['createdAt', 'ASC']]
          },
          {
            model: UserSetting,
            as: 'user_setting',
          },
          ...(
            find_get_user_role.account_type_id == db_config.ROLE.CLIENT
              ? [{
                model: BrokerDetails,
                as: 'brokerDetails',
                attributes: ['broker_id', 'broker_partnership', 'is_active']
              }]
              : []
          ),
          {
            model: MarginDetails,
            include: [
              {
                model: MarginLimits,
                as: 'margin_limits'
              }
            ]
          },
          {
            model: BrokerageDetails,
            as: 'brokerageDetails',
            include: [
              {
                model: GlobalScript,
                as: 'global_script',
              },
              {
                model: UserBrokerDetails,
                as: 'brokers',
                include: [
                  {
                    model: BrokerScriptDetails,
                    as: 'script',
                  },
                ],
              }
            ],
          },
          {
            model: OtherDetails,
            attributes: {
              include: [
                [
                  Sequelize.literal(`(
                    SELECT COALESCE(json_agg(ods.script_name), '[]'::json)
                    FROM other_details_script ods
                    WHERE ods.user_id = "other_details".user_id AND ods.market_access_id = "other_details".market_access_id
                  )`),
                  'scripts'
                ]
              ]
            }
          }
        ]
      })

      const find_market_access_id = await UserSquareOffMarketAccess.findAll({
        where: { user_id: userId },
        attributes: ['market_access_id'],
        raw: true
      })

      const market = await MarketAccess.findAll({ attributes: ['name'], where: { id: find_market_access_id?.map((el) => el.market_access_id) }, raw: true })

      //@ts-ignore
      find_account_setting?.dataValues?.user_setting?.market_access = market.map((el) => el.name) || []
      //@ts-ignore
      find_account_setting?.dataValues?.account_setting?.account_type_name = find_account_setting?.dataValues?.role?.role_name
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Get Successfully!", { ...find_account_setting?.dataValues });

    } catch (error: any) {
      console.log('Error From Delete User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async createAdminService(req: any) {
    try {
      const { email, username, password } = req.body;

      const AdminRole = await Roles.findOne({ where: { role_name: 'Admin' } });
      if (!AdminRole) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "admin role not found.");
      }

      const existingAdmin = await Users.findOne({ where: { account_type_id: AdminRole.id } });
      if (existingAdmin) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "A admin already exists.");
      }

      const existingUser = await Users.findOne({ where: { email } });
      if (existingUser) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "An account with this email already exists.");
      }

      const existingUsername = await Users.findOne({ where: { username } });
      if (existingUsername) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "An account with this username already exists.");
      }

      const hashedPassword = await bcrypt.hash(password, soultRoute);
      const newUser = await Users.create({ email, accountcode: 'ADMIN', username, password: hashedPassword, role_id: AdminRole.id, created_by: null } as any);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "admin created successfully!", newUser);

    } catch (error: any) {
      console.error("Error From Create Admin:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getUsersByRoleService(req: any) {
    try {
      const loggedInUserId = Number(req.user.id);

      if (!req?.query?.creatorId) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "creatorId is required in query parameters");
      }

      const creatorId = Number(req.query.creatorId);

      if (isNaN(creatorId) || creatorId <= 0) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid creatorId");
      }

      const creatorUser: any = await Users.findByPk(creatorId, { raw: true });

      if (!creatorUser) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, `User with id ${creatorId} not found`);
      }

      const find_created_users = await Users.findByPk(creatorUser?.created_by, { raw: true });

      if (!find_created_users) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, `Creator with id ${creatorUser?.created_by} not found`);
      }

      const role = await Roles.findByPk(creatorUser.account_type_id);
      if (!role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, `Role for user not found`);
      }

      const users = await Users.findAll({
        attributes: [['username', 'accountName'], ['accountcode', 'value']],
        where: {
          created_by: creatorUser?.created_by,
          account_type_id: creatorUser.account_type_id
        },
        order: [['createdAt', 'DESC']],
        raw: true
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `Users with role '${role.role_name}' created by you`, users);
    } catch (error) {
      console.error(error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, 'Internal server error');
    }
  }

  async updateSingleUser(req: any) {
    try {
      const { id } = req.params;
      const { password, accountcode } = req.body;
      const upperAccountCode = accountcode?.toUpperCase();
      const updaterId = req.user.id;

      const userToUpdate: any = await Users.findByPk(id, {
        include: [{ model: Roles, attributes: ['role_name'] }]
      });

      // Check for duplicate accountcode (case-insensitive match)
      const existingCode = await Users.findOne({ where: { accountcode: upperAccountCode, id: { [Op.not]: id } } });
      if (existingCode) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "Account code already exists.");
      }

      if (!userToUpdate) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found.");
      }

      if (userToUpdate.created_by !== updaterId) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "You are not authorized to update this user.");
      }

      // Get current updater
      const updater = await Users.findByPk(updaterId, {
        include: [{ model: Roles }]
      });

      const permissionName = `edit_${userToUpdate.role.role_name.toLowerCase()}`;

      //@ts-ignore
      const permission = await Permissions.findOne({ where: { name: permissionName } });
      if (!permission) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Permission not found.");
      }

      const hasPermission = await RolePermissions.findOne({
        where: {
          role_id: updater?.role_id,
          permission_id: permission?.id
        }
      });

      if (!hasPermission) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, `You do not have permission to update this ${userToUpdate.role.role_name}.`);
      }

      if (password) {
        req.body.password = await bcrypt.hash(password, soultRoute);
      }

      await userToUpdate.update({ ...req.body, role: userToUpdate.role.role_name, accountcode: upperAccountCode });
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User updated successfully!", userToUpdate);

    } catch (error: any) {
      console.log('Error From Update User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteUser(req: any) {
    try {
      const { id } = req.params;
      const deleterId = req.user.id;

      const userToDelete: any = await Users.findByPk(id, {
        include: [{ model: Roles, attributes: ['role_name'] }]
      });

      if (!userToDelete) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found.");
      }

      if (userToDelete.created_by !== deleterId) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "You are not authorized to delete this user.");
      }

      // Check permission
      const deleter = await Users.findByPk(deleterId, {
        include: [{ model: Roles }]
      });

      const permissionName = `delete_${userToDelete.Role.role_name.toLowerCase()}`;

      //@ts-ignore
      const permission = await Permissions.findOne({ where: { name: permissionName } });
      if (!permission) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Permission not found.");
      }

      const hasPermission = await RolePermissions.findOne({
        where: {
          role_id: deleter?.role_id,
          permission_id: permission?.id
        }
      });

      if (!hasPermission) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, `You do not have permission to delete this ${userToDelete.Role.role_name}.`);
      }

      await userToDelete.destroy();
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User deleted successfully!", null);

    } catch (error: any) {
      console.log('Error From Delete User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getSameIpUsersCountService(req: any) {
    try {

      const { market_id = null, master_id = null, start_date = null, end_date = null, page_no = 1, limit = 10 } = req.query
      const whereCondition: any = { createdAt: { [Op.gte]: `${moment().format('YYYY-MM-DD')}T00:00:00.000Z` } };
      const userWhereCondition: any = {};

      if (start_date && end_date && start_date !== end_date) {
        if (!moment(start_date).isBefore(moment(end_date))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
        }
      }

      if (start_date) {
        whereCondition.createdAt = { [Op.gte]: `${start_date}T00:00:00.000Z` };
      }

      if (end_date) {
        whereCondition.createdAt = { [Op.lte]: `${end_date}T23:59:59.000Z` };
      }

      if (start_date && end_date) {
        whereCondition.createdAt = {
          [Op.between]: [`${start_date}T00:00:00.000Z`, `${end_date}T23:59:59.000Z`]
        };
      }

      if (market_id) {
        const market = await MarketAccess.findOne({ where: { id: market_id } })

        if (!market) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Market Id!')
        }

        whereCondition.market_id = market_id
      }

      if (master_id) {
        const master = await Users.findOne({ where: { id: master_id } })

        if (!master) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Master!')
        }

        let ids = await Handler.getAllDownlineUsersIds(master_id)
        userWhereCondition.id = { [Op.in]: ids }
      }

      const userStats = await Users.findAndCountAll({
        where: { account_type_id: db_config.ROLE.CLIENT, ...userWhereCondition },
        attributes: [
          'ip_address',
          [Sequelize.fn('MAX', Sequelize.col('username')), 'username'],
          [Sequelize.fn('MAX', Sequelize.col('accountcode')), 'accountcode'],
          [Sequelize.fn('MAX', Sequelize.col('user_agent')), 'user_agent'],
          [Sequelize.fn('MAX', Sequelize.col('createdAt')), 'latest_createdAt'],
          [Sequelize.fn('COUNT', Sequelize.fn('DISTINCT', Sequelize.col('id'))), 'num_of_user']
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit),
        group: ['ip_address'],
        raw: true
      });

      const tradeStats = await Order.findAll({
        attributes: [
          'ip_address',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'num_of_trade']
        ],
        where: { ...whereCondition },
        group: ['ip_address'],
        raw: true
      });

      console.log(tradeStats, 'tradeStats----------------->')
      const tradeMap: Record<string, number> = {};
      tradeStats.forEach((trade: any) => {
        tradeMap[trade.ip_address] = parseInt(trade.num_of_trade, 10);
      });

      const finalData = userStats?.rows?.map((user: any) => ({
        username: user.username,
        accountcode: user.accountcode,
        ip_address: user.ip_address,
        user_agent: user.user_agent,
        latest_createdAt: user.latest_createdAt,
        num_of_user: parseInt(user.num_of_user, 10),
        num_of_trade: tradeMap[user.ip_address] || 0
      }));


      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User deleted successfully!", { count: userStats.count.length, rows: finalData });

    } catch (error: any) {
      console.log('Error From Same Ip Users:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getSameIpUsersService(req: any) {
    try {

      const { ip_address, page_no = 1, limit = 10 } = req.body

      const users = await Users.findAndCountAll({
        where: { account_type_id: db_config.ROLE.CLIENT, ip_address },
        attributes: ['id', 'accountcode', 'username'],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit),
        raw: true
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "users data fetch successfully!", users);

    } catch (error: any) {
      console.log('Error From Get Same Ip Users:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getSameIpOrdersService(req: any) {
    try {

      const { ip_address, page_no = 1, limit = 10 } = req.body

      const orders = await Order.findAndCountAll({
        where: { ip_address, createdAt: { [Op.gte]: `${moment().format('YYYY-MM-DD')}T00:00:00.000Z` } },
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit),
        raw: true
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "orders data fetch successfully!", orders);

    } catch (error: any) {
      console.log('Error From Get Same Ip Orders:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getUsers(req: any) {
    try {

      const { page_no = 1, limit = 10, master_id = null, broker_id = null, account_type_id = null, status = null, start_date = null, end_date = null } = req?.query

      const userId = req.user.id;
      const { role_id } = req.query
      let where: any = { created_by: userId }
      //client

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (status) {
        if (!['active', 'inactive'].includes(status?.toLowerCase())) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid status!')
        }

        where.is_active = status?.toLowerCase() == 'active' ? true : false
      }

      if (master_id && req?.user?.account_type_id == db_config.ROLE.ADMIN) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: userId, account_type_id: { [Op.notIn]: [db_config.ROLE.CLIENT, db_config.ROLE.BROKER, db_config.ROLE.ADMIN] } }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        const ids = await Handler.getAllDownlineUsersIds(master_id)

        where.id = { [Op.in]: ids }
        delete where.created_by
      }

      if (broker_id) {

        let find_user = null

        if (master_id && req?.user?.account_type_id == db_config.ROLE.ADMIN) {
          find_user = await Users.findOne({ where: { id: broker_id, created_by: master_id, account_type_id: db_config.ROLE.BROKER }, raw: true })
        } else {
          find_user = await Users.findOne({ where: { id: broker_id, created_by: userId, account_type_id: db_config.ROLE.BROKER }, raw: true })
        }

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid broker!')
        }

        const clients = await ClientBrokerDetails.findAll({ attributes: ['client_id'], where: { broker_id }, raw: true });
        let client_ids = [...new Set(clients.map((el) => el.client_id))];
        where.id = { [Op.in]: client_ids }

        if (req?.user?.account_type_id == db_config.ROLE.ADMIN) {
          delete where.created_by
        }

      }


      if (account_type_id) {

        const find_account = await Roles.findOne({ where: { id: account_type_id }, raw: true })

        if (!find_account) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid account type!')
        }

        where.account_type_id = find_account.id
      }

      if (role_id) {
        where.account_type_id = role_id
      }

      const { count, rows } = await Users.findAndCountAll({
        where: {
          ...where
        },
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: []
          },
          {
            model: BrokerDetails,
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['username'],
              }
            ],
            where: { '$role.id$': db_config.ROLE.CLIENT },
            required: false
          },
          {
            model: Users,
            as: 'creator',
            include: [
              {
                model: Roles,
                as: 'role',
                attributes: []
              }
            ],
            attributes: [
              'id',
              ['username', 'name'],
              [literal('"creator->role"."role_name"'), 'account_type']
            ]
          }
        ],
        attributes: [
          'id',
          ['username', 'name'],
          [col('role.role_name'), 'account_type'],
          'account_type_id',
          'is_active',
          'createdAt'
        ],
        distinct: true,
        col: 'accountcode',
        // order: [[{ model: Roles, as: 'role' }, 'createdAt', 'DESC']],
        order: [['createdAt', 'DESC']],
        subQuery: false,
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Get Successfully!", { count, rows });

    } catch (error: any) {
      console.log('Error From Delete User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getUserLogsService(req: any) {
    try {
      const userId = req?.user?.id;

      if (!userId) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, "Unauthorized: User ID not found.")
      }

      // const logs = await UserActivityLog.findAll({
      //   where: { user_id: userId },
      //   order: [['createdAt', 'DESC']],
      // });

      const logs = await UserActivityLog.findAll({
        where: { user_id: userId },
        order: [["createdAt", "DESC"]],
        include: [
          {
            model: Users,
            attributes: ["id", "username"],
            include: [
              {
                model: Roles,
                as: "role",
                attributes: ["id", "role_name"],
              }
            ],
          },
        ],
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User activity logs fetched successfully!", logs)

    } catch (err: any) {
      console.error("Error fetching user activity logs:", err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
    }
  }

  async getAllChildUsersService(req: any) {
    try {
      const userId = req.user.id;

      const childs = await Users.findAll({ attributes: ['id', 'username', 'accountcode'], where: { created_by: userId }, order: [['account_type_id', 'ASC']], raw: true })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Get Successfully!", childs);

    } catch (error: any) {
      console.log('Error From Child User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getChildUsersService(req: any) {
    try {
      const userId = req.user.id;
      const { account_type_id = null } = req.query

      if (!account_type_id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "account_type_id is require!")
      }

      const childs = await Users.findAll({ attributes: ['id', 'username', 'accountcode'], where: { created_by: userId, account_type_id }, raw: true })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Get Successfully!", childs);

    } catch (error: any) {
      console.log('Error From Child User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getChildUserSettingService(req: any) {
    try {
      const userId = req.user.id;
      const { user_id, market_name, section } = req.body

      const child_user = await Users.findOne({ where: { id: user_id }, raw: true })

      if (!child_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "User Not Exists!")
      }

      if (child_user.created_by != userId) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You Can't Access Other Users Information!!")
      }

      const market = await MarketAccess.findOne({ where: { name: market_name }, raw: true })

      if (!market) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Exists!")
      }

      const find_user_setting: any = await Users.findOne({
        attributes: [],
        where: { id: user_id },
        include: [
          {
            model: MarginDetails,
            where: { exchange: market.name },
            include: [
              {
                model: MarginLimits,
                as: 'margin_limits'
              }
            ],
            required: false
          },
          {
            model: BrokerageDetails,
            as: 'brokerageDetails',
            where: { exchange: market.name },
            include: [
              {
                model: GlobalScript,
                as: 'global_script',
              },
              {
                model: UserBrokerDetails,
                as: 'brokers',
                include: [
                  {
                    model: BrokerScriptDetails,
                    as: 'script',
                  },
                ],
              }
            ],
            required: false
          },
          {
            model: OtherDetails,
            where: { exchange: market.name },
            attributes: {
              include: [
                [
                  Sequelize.literal(`(
                    SELECT COALESCE(json_agg(ods.script_name), '[]'::json)
                    FROM other_details_script ods
                    WHERE ods.user_id = "other_details".user_id
                  )`),
                  'scripts'
                ]
              ]
            },
            required: false
          }
        ]
      })

      let obj: any = {}

      if (section == 'brokerage') {
        obj = {
          brokerageDetails: find_user_setting.brokerageDetails[0] || {},
        }
      }

      if (section == 'margin') {
        obj = {
          margin_limits_details: find_user_setting.margin_limits_details[0] || {},
        }
      }

      if (section == 'other') {
        obj = {
          other_details: find_user_setting.other_details[0] || {}
        }
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Get Successfully!", obj);

    } catch (error: any) {
      console.log('Error From Delete User:- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getCustomerService(req: any) {

    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, broker_id = null, master_id = null } = req?.body
      const { role_id } = req?.user
      let where: any = {};

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (master_id) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: req?.user?.id, account_type_id: { [Op.notIn]: [db_config.ROLE.CLIENT, db_config.ROLE.BROKER, db_config.ROLE.ADMIN] } }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        const ids = await Handler.getAllDownlineUsersIds(master_id)

        where.id = { [Op.in]: ids }
        delete where.created_by
      }

      if (broker_id) {

        let find_user = null

        if (master_id && req?.user?.account_type_id == db_config.ROLE.ADMIN) {
          find_user = await Users.findOne({ where: { id: broker_id, created_by: master_id, account_type_id: db_config.ROLE.BROKER }, raw: true })
        } else {
          find_user = await Users.findOne({ where: { id: broker_id, created_by: req?.user?.id, account_type_id: db_config.ROLE.BROKER }, raw: true })
        }

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid broker!')
        }

        const clients = await ClientBrokerDetails.findAll({ attributes: ['client_id'], where: { broker_id }, raw: true });
        let client_ids = [...new Set(clients.map((el) => el.client_id))];
        where.id = { [Op.in]: client_ids }

      }

      const roleId = db_config.ROLE.CLIENT
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
        where: { created_by: req?.user?.id, account_type_id: roleId, ...where },
        include: [
          {
            model: Roles,
            as: "role",
            attributes: ["id", "role_name"]
          },
          {
            model: BrokerDetails,
            attributes: ['id'],
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['username', 'accountcode']
              }
            ]
          },
          {
            model: Users,
            as: 'creator',
            attributes: ['id', 'username', 'accountcode', 'createdAt', 'updatedAt']
          }
        ],
        distinct: true,
        col: 'id',
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: { client: u?.dataValues.brokerDetails.length } };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "customer data get successfuly!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getSubAdminService(req: any) {

    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, broker_id = null, master_id = null } = req?.body
      const { role_id } = req?.user
      let where: any = {};

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      const roleId = db_config.ROLE.SUB_ADMIN
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
        where: { created_by: req?.user?.id, account_type_id: roleId, ...where },
        include: [
          { model: Roles, as: "role", attributes: ["id", "role_name"] }
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: counts };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "sub-admin data get successfuly!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getSuperMasterService(req: any) {

    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, master_id = null } = req?.body
      const { role_id } = req?.user
      let where: any = { created_by: req?.user?.id };

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (master_id) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: req?.user?.id }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        where.created_by = find_user?.id
      }

      const roleId = db_config.ROLE.SUPER_MASTER
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
        where: { account_type_id: roleId, ...where },
        include: [
          { model: Roles, as: "role", attributes: ["id", "role_name"] }
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: counts };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "super-master data get successfuly!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getMasterService(req: any) {

    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, master_id = null } = req?.body
      const { role_id } = req?.user
      let where: any = { created_by: req?.user?.id };

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (master_id) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: req?.user?.id }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        where.created_by = find_user?.id
      }

      const roleId = db_config.ROLE.MASTER
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
        where: { account_type_id: roleId, ...where },
        include: [
          { model: Roles, as: "role", attributes: ["id", "role_name"] }
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: counts };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "master data get successfuly!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getDealerService(req: any) {

    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, master_id = null } = req?.body
      const { role_id } = req?.user
      let where: any = { created_by: req?.user?.id };

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (master_id) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: req?.user?.id }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        where.created_by = find_user?.id
      }

      const roleId = db_config.ROLE.DEALER
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
        where: { account_type_id: roleId, ...where },
        include: [
          { model: Roles, as: "role", attributes: ["id", "role_name"] }
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: counts };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "dealer data get successfuly!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getBrokerService(req: any) {

    try {

      const { page_no = 1, limit = 10, start_date = null, end_date = null, master_id = null } = req?.body
      const { role_id } = req?.user
      let where: any = { created_by: req?.user?.id };

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        if (!(moment(endOfDay).isSameOrAfter(startOfDay))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_date must not be earlier than start_date!");
        }

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      if (master_id) {

        const find_user = await Users.findOne({ where: { id: master_id, created_by: req?.user?.id }, raw: true })

        if (!find_user) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid master!')
        }

        where.created_by = find_user?.id
      }

      const roleId = db_config.ROLE.BROKER
      const roles = await Roles.findAll({ attributes: ['id', 'role_name'], raw: true, order: [['id', 'ASC']], limit: 7 })
      const role_name = roles.map((el: any) => Handler.toSnakeCase(el.role_name));

      const allowedRoles = rolePermissions[role_id] || [];

      if (!allowedRoles.includes(roleId) && req.user.role_id != db_config.ROLE.ADMIN) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Not allowed to view this role");
      }

      let users = await Users.findAndCountAll({
        attributes: ['id', 'username', 'accountcode', 'user_note', 'account_type_id', 'role_id', 'is_active', 'createdAt', 'updatedAt'],
        where: { account_type_id: roleId, ...where },
        include: [
          { model: Roles, as: "role", attributes: ["id", "role_name"] }
        ],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      const subRoles = rolePermissions[roleId] || [];

      const usersWithCounts = await Promise.all(users?.rows?.map(async (u: any) => {
        const counts: Record<string, number> = {};

        for (const subRoleId of subRoles) {
          const count = await Users.count({
            where: { created_by: u?.dataValues?.id, role_id: subRoleId }
          });

          const roleName = role_name[subRoleId - 1];
          counts[roleName] = count;
        }

        return { ...u?.dataValues, sub_role_counts: counts };
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "broker data get successfuly!", { count: users.count, rows: usersWithCounts });

    } catch (error: any) {
      console.log('Error :- ', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new UsersService();