import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "./satusMessageCode";
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv'
import moment from "moment";
dotenv.config()
//@ts-ignore
const crypto = require('crypto');
let secretKey = process.env.SECRET_KEY || 'secrateKey';
let ecy_algo = process.env.ECY_ALGO
let ecy_key = process.env.ECY_KEY
let ecy_iv = process.env.ECY_IV
//@ts-ignore
import crypto from 'crypto';
import { Holiday } from "../models/holiday";
import { Op, Sequelize } from 'sequelize';
import { MarketAccess } from "../models/marketaccess";
import db_config from "../config";
import { Users } from "../models/users";
import { SegmentTiming } from "../models/segment_timing";
import { RolePermissions } from "../models/role_permissions";
import { RoleSubPermissions } from "../models/role_sub_permissions";
import { SubPermission } from "../models/sub_permission";
import { Permissions } from "../models/permissions";
import { OtherDetails } from "../models/otherdetails";
import { CashDepositeEntry } from "../models/cash_deposite_entry";
import { CashDepositeEntryReplica } from "../models/cash_deposite_entry_replica";
import { JvHistory } from "../models/jv_history";
import { JvBrokerHistory } from "../models/jv_broker_history";
import { JvBrokerClientHistory } from "../models/jv_broker_client_history";
import { BrokerageDetails } from "../models/brokeragedetails";
import { UserWalletHistory } from "../models/user_wallet_history";
import { UserWallet } from "../models/user_wallet";
import { UserBrokerDetails } from "../models/UserBrokerDetails";
import { ProUsers } from "../models/pro_users";
import { ProBrokerageDetails } from "../models/pro_brokerage_details";
import { ProUserBrokerDetails } from "../models/pro_user_broker_details";
import { TokenToUse } from "../models/TokenToUse";
import { OrderRejectionLogs } from "../models/order_rejection_logs";
import redis from "../config/redis";
import { Order } from "../models/order";


export default class Handler {

  static Success(status: boolean, statusCode: number, message: string, data: any): any {

    const res: any = {
      success: {
        status: status,
        statusCode: statusCode,
        message
      },
      data: { data },
      error: null
    };

    return res;

  }

  static Error(status: boolean, statusCode: number, err?: string): any {
    const res: any = {
      success: null,
      data: null,
      error: {
        status,
        statusCode,
        message: err
        // message: err || 'Something Went Wrong!'
      }
    };
    return res;
  }

  static async generateToken(payload: any, expiresIn: any): Promise<string> {
    let token = await expiresIn ? this.encrypt(jwt.sign(payload, secretKey, { expiresIn })) : this.encrypt(jwt.sign(payload, secretKey))
    console.log(token)
    return token;
  };

  static async verifyToken(token: string) {
    try {
      let decryptToken = await this.decrypt(token)
      const decoded: any = jwt.verify(decryptToken, secretKey);
      return decoded;
    } catch (error: any) {
      console.log('Invalid or Expired Token:', error.message);
      return null;
    }
  };

  static encrypt = (input_data: any) => {
    let cipher = crypto.createCipheriv(ecy_algo, ecy_key, ecy_iv);
    let encrypted = cipher.update(input_data, "utf8", "base64");
    encrypted += cipher.final("base64");
    return encrypted;
  };

  static decrypt = (input_data: any) => {
    let decipher = crypto.createDecipheriv(ecy_algo, ecy_key, ecy_iv);
    let decrypted = decipher.update(input_data, "base64", "utf8");
    return decrypted + decipher.final("utf8");
  };

  static async capitalizeFirstLetter(str: string): Promise<string> {
    return str.toLowerCase().split(" ").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  }

  static async dateFormate(date: any) {
    if (!date) return null;

    const inputFormats = ['DD-MM-YYYY', 'YYYY-MM-DD', 'MM-DD-YYYY'];
    return moment(date, inputFormats, true).isValid() ? moment(date, inputFormats, true).format('YYYY-MM-DD') : null;

  }

  static async getFileExtension(filename: any) {

    if (!filename) {
      return null
    }

    const ext = filename.split('.').pop().toLowerCase();
    const videoExtensions = ["mp4", "mkv", "avi", "mov", "wmv", "flv", "webm", "mpeg"];

    return videoExtensions.includes(ext) ? `video/${ext}` : ext;
  }

  static async stringToSlug(str: string) {
    return str.toLowerCase().trim().replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  }

  static toSnakeCase(str: string): string {
    return str.toLowerCase().trim().replace(/\s+/g, '_');
  }

  static async isMarketOpen(market_id: number) {
    const today = moment().format('YYYY-MM-DD');
    const current_time = moment().format('HH:mm');
    const dayOfWeek = moment().day();

    const always_open_markets = ["FOREX", "COMEX", "MCX"]
    const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

    if (!find_market) {
      return { status: false, message: "Invalid Market Id!" }
    }

    const holiday = await Holiday.findAll({ where: { market_id, [Op.or]: [{ start_date: today }, { end_date: today }] }, raw: true });

    // if (!holiday) {
    //   return { status: true }
    // }

    // for (let index = 0; index < holiday.length; index++) {
    //   const element = holiday[index];
    //   const sessions = element.session.split(',').map(Number);

    //   for (let index = 0; index < sessions.length; index++) {
    //     const element = sessions[index];

    //     let session_start_time = element == 1 ? db_config.SESSION.ONE.START_TIME : db_config.SESSION.TWO.START_TIME
    //     let session_end_time = element == 1 ? db_config.SESSION.ONE.END_TIME : db_config.SESSION.TWO.END_TIME

    //     const format = 'HH:mm';
    //     const start = moment(session_start_time, format);
    //     const end = moment(session_end_time, format);
    //     const current = moment(current_time, format);

    //     let isWithinSession = false;

    //     if (end.isBefore(start)) {
    //       isWithinSession = current.isAfter(start) || current.isBefore(end);
    //     } else {
    //       isWithinSession = current.isBetween(start, end, null, '[)');
    //     }

    //     if (isWithinSession) {
    //       return { status: false, message: "Today Is Holiday!" }
    //     }

    //   }

    // }

    if (holiday) {
      for (let index = 0; index < holiday.length; index++) {
        const element = holiday[index];
        const sessions = element.session.split(',').map(Number);

        for (let index = 0; index < sessions.length; index++) {
          const element = sessions[index];

          let session_start_time = element == 1 ? db_config.SESSION.ONE.START_TIME : db_config.SESSION.TWO.START_TIME
          let session_end_time = element == 1 ? db_config.SESSION.ONE.END_TIME : db_config.SESSION.TWO.END_TIME

          const format = 'HH:mm';
          const start = moment(session_start_time, format);
          const end = moment(session_end_time, format);
          const current = moment(current_time, format);

          let isWithinSession = false;

          if (end.isBefore(start)) {
            isWithinSession = current.isAfter(start) || current.isBefore(end);
          } else {
            isWithinSession = current.isBetween(start, end, null, '[)');
          }

          if (isWithinSession) {
            return { status: false, message: "Today Is Holiday!" }
          }

        }

      }
    }

    if (dayOfWeek === 0 || dayOfWeek === 6) {

      if (always_open_markets.includes(find_market.name?.toUpperCase())) {
        return { status: true }
      }

      return { status: true, message: 'Weekend (Saturday/Sunday)' };
      // return { status: false, message: "Weekend (Saturday/Sunday)!" };

    }

    return { status: true }

  }

  static async isMarketOpenForThisSegment(market_id: number) {

    const today = moment().format('YYYY-MM-DD');
    const current_time = moment().format('HH:mm');

    const segment_time = await SegmentTiming.findAll({ where: { market_id }, raw: true });

    if (!segment_time) {
      return { status: true }
    }

    for (let index = 0; index < segment_time.length; index++) {
      const element = segment_time[index];

      let session_start_time = element.start_time
      let session_end_time = element.end_time

      const format = 'HH:mm';
      const start = moment(session_start_time, format);
      const end = moment(session_end_time, format);
      const current = moment(current_time, format);

      let isWithinSession = false;

      if (end.isBefore(start)) {
        isWithinSession = current.isAfter(start) || current.isBefore(end);
      } else {
        isWithinSession = current.isBetween(start, end, null, '[)');
      }

      if (isWithinSession) {
        return { status: false, message: "You can't create an order because the market is not open!" }
      }

    }

    return { status: true }

  }

  static async generateOrderId() {
    const order_id = `ORD-${moment().format('YYYYMMDD-HHmmss-SSS')}`;
    return order_id;
  }

  static async getAllDownlineUsersIds(userId: number) {

    const ids: number[] = [];
    const all_users = await Users.findAll({ attributes: ['id', 'created_by'], raw: true });

    async function findChildren(parentId: number) {
      const children = all_users.filter((el) => el.created_by == parentId);

      for (const child of children) {
        ids.push(child.id);
        await findChildren(child.id);
      }
    }

    await findChildren(userId);
    return ids;
  }

  static async getAllDownlineClientIds(userId: number) {

    const ids: number[] = [];
    const all_users = await Users.findAll({ attributes: ['id', 'created_by', 'account_type_id'], raw: true });

    async function findChildren(parentId: number) {
      const children = all_users.filter((el) => el.created_by == parentId);

      for (const child of children) {
        ids.push(child.id);
        await findChildren(child.id);
      }
    }

    await findChildren(userId);
    return all_users.filter(el => ids.includes(el.id) && el.account_type_id === db_config.ROLE.CLIENT).map(el => el.id);
  }

  static async getAllUplineUsersIds(userId: number) {
    const ids: number[] = [];
    const all_users = await Users.findAll({ attributes: ['id', 'created_by'], raw: true });

    async function findParent(childId: number) {
      const parent = all_users.find((el) => el.id == childId);

      if (parent?.created_by) {
        ids.push(parent.created_by);
        await findParent(parent.created_by); // recursively go up
      }
    }

    await findParent(userId);
    return ids;
  }

  static async getAllProUplineUsersIds(userId: number) {
    const ids: number[] = [];
    const all_users = await ProUsers.findAll({ attributes: ['id', 'created_by'], raw: true });

    async function findParent(childId: number) {
      const parent = all_users.find((el) => el.id == childId);

      if (parent?.created_by) {
        ids.push(parent.created_by);
        await findParent(parent.created_by); // recursively go up
      }
    }

    await findParent(userId);
    return ids;
  }

  static async getAllUplineUsersPartnership(userId: number) {
    const uplineUsers: Array<{ user_id: number; partnership: number; username: string, accountcode: string, mode: string }> = [];
    const all_users = await Users.findAll({
      attributes: ['id', 'created_by', 'my_partnership', 'username', 'accountcode', 'mode'],
      raw: true
    });

    async function findParent(childId: number, childPartnership: number) {
      const parent = all_users.find((el) => el.id == childId);

      if (parent?.created_by) {
        const parentUser = all_users.find((el) => el.id == parent.created_by);

        if (parentUser) {
          const partnershipValue = parentUser.my_partnership - childPartnership;

          uplineUsers.push({
            user_id: parentUser.id,
            partnership: partnershipValue,
            username: parentUser.username || "",
            accountcode: parentUser.accountcode || "",
            mode: parentUser.mode
          });

          await findParent(parent.created_by, parentUser.my_partnership);
        }
      }
    }

    // Get the starting user's partnership value
    const startUser = all_users.find((el) => el.id == userId);
    if (startUser) {
      await findParent(userId, startUser.my_partnership);
    }

    return uplineUsers;
  }

  static async getAllUplineProUsersPartnership(userId: number) {
    const uplineUsers: Array<{ user_id: number; partnership: number; username: string, accountcode: string, mode: string }> = [];
    const all_users = await Users.findAll({
      attributes: ['id', 'created_by', 'my_partnership', 'username', 'accountcode', 'mode'],
      raw: true
    });

    async function findParent(childId: number, childPartnership: number) {
      const parent = all_users.find((el) => el.id == childId);

      if (parent?.created_by) {
        const parentUser = all_users.find((el) => el.id == parent.created_by);

        if (parentUser) {
          const partnershipValue = parentUser.my_partnership - childPartnership;

          uplineUsers.push({
            user_id: parentUser.id,
            partnership: partnershipValue,
            username: parentUser.username || "",
            accountcode: parentUser.accountcode || "",
            mode: parentUser.mode
          });

          await findParent(parent.created_by, parentUser.my_partnership);
        }
      }
    }

    // Get the starting user's partnership value
    const startUser = all_users.find((el) => el.id == userId);
    if (startUser) {
      await findParent(userId, startUser.my_partnership);
    }

    const upline_ids = await uplineUsers?.map((el) => el.user_id)
    const proUsers = await ProUsers.findAll({
      where: {
        user_id: { [Op.in]: upline_ids }
      },
      raw: true
    })

    let array = []

    for (let index = 0; index < uplineUsers.length; index++) {
      const user = uplineUsers[index];

      const find_pro = await proUsers.find((el) => el.user_id == user.user_id)

      if (user) {
        array.push({ id: find_pro?.id, ...user })
      }

    }

    return array;
  }

  static async getUserWiseClients(userId: number) {
    const users = await Users.findAll({ attributes: ['id'], where: { created_by: userId, account_type_id: db_config.ROLE.CLIENT }, raw: true })
    return users.map((el) => el.id);
  }

  static async getAllRolePermission(role_id: number) {
    try {

      const rolePermissions = await RolePermissions.findAll({
        where: { role_id },
        attributes: ['permission_id'],
        raw: true
      });
      const permissionIds = rolePermissions.map(rp => rp.permission_id);

      const roleSubPermissions = await RoleSubPermissions.findAll({
        where: { role_id },
        attributes: ['sub_permission_id'],
        raw: true
      });
      const subPermissionIds = roleSubPermissions.map(rsp => rsp.sub_permission_id);

      let permissions = null

      if (role_id == db_config.ROLE.ADMIN) {

        permissions = await Permissions.findAll({
          attributes: ['id', 'name', 'slug'],
          where: { id: { [Op.ne]: 11 } },
          include: [
            {
              model: SubPermission,
              as: 'sub_permission',
              attributes: ['id', 'name', 'slug']
            }
          ],
          order: [['id', 'ASC']]
        });

      } else {

        permissions = await Permissions.findAll({
          where: { id: { [Op.in]: permissionIds } },
          attributes: ['id', 'name', 'slug'],
          include: [
            {
              model: SubPermission,
              as: 'sub_permission',
              attributes: ['id', 'name', 'slug'],
              where: subPermissionIds.length ? { id: { [Op.in]: subPermissionIds } } : undefined,
              required: false
            }
          ],
          order: [['id', 'ASC']]
        });

      }
      return { status: true, data: permissions }

    } catch (error: any) {
      console.error("Error:", error);
      return { status: false, message: RES_MESSAGE.EM500 };
    }
  }

  static async getOtherDetailsOrderPermissionsPermission(user_id: number) {
    try {

      const find_other_details = await OtherDetails.findAll({ attributes: [['market_access_id', 'market_id'], ['exchange', 'market_name'], 'fresh_limit_allowed', 'short_sell_allowed', 'limit_order_allowed', 'allowed_quantity_trading'], where: { user_id }, raw: true })
      return { status: true, data: find_other_details }

    } catch (error: any) {
      console.error("Error:", error);
      return { status: false, message: RES_MESSAGE.EM500 };
    }
  }

  static concateFilePath(key_name: string): [any, string] {
    return [Sequelize.literal(`CONCAT('${db_config.IMAGE_BASE_URL}', "${key_name}")`), key_name]
  }

  static roundUpValue(number: any, method: 'ceil' | 'floor' | 'round' = 'floor') {

    if (typeof number === 'string') number = Number(number);

    switch (method) {
      case 'ceil':
        return Math.ceil(number * 100) / 100; // round UP to 2 decimals
      case 'round':
        return Math.round(number * 100) / 100; // standard rounding
      default:
        return Math.floor(number * 100) / 100; // truncate
    }

  }

  static getTodayCondition() {
    const startOfDay = moment().startOf('day').toDate();
    const endOfDay = moment().endOf('day').toDate();

    return { [Op.between]: [startOfDay, endOfDay] }
  }

  static calculateNetPrice(type: string, price: number, quantity: number, brokerage_value: number) {

    let total_price = type?.toUpperCase() == 'BUY' ? ((price * quantity) + brokerage_value) : ((price * quantity) - brokerage_value);
    let net_price = this.roundUpValue((total_price / quantity), 'round');

    return net_price

  }

  static calculateNetAmount(type: string, price: number, quantity: number, brokerage_value: number) {

    let total_price = type?.toUpperCase() == 'BUY' ? ((price * quantity) + brokerage_value) : ((price * quantity) - brokerage_value);
    return total_price

  }

  static async getUserOtherWalletHistory(user_id: string, start_date: string, end_date: string) {

    const startOfDay = moment(start_date).startOf('day').toDate();
    const endOfDay = moment(end_date).endOf('day').toDate();

    let cash_deposite_entry: any = await CashDepositeEntry.findAll({ where: { to_account_id: user_id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true })
    let cash_deposite_entry_replica: any = await CashDepositeEntryReplica.findAll({ where: { [Op.or]: [{ client_id: user_id }, { broker_id: user_id }], createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true });
    let jv_from: any = await JvHistory.findAll({ where: { from_account_id: user_id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true })
    let jv_to: any = await JvHistory.findAll({ where: { to_account_id: user_id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true })
    let jv_broker: any = await JvBrokerHistory.findAll({ where: { broker_id: user_id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true })
    let jv_broker_client_history: any = await JvBrokerClientHistory.findAll({ where: { client_id: user_id, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true })
    let wallet_history: any = await UserWalletHistory.findAll({ where: { user_id, is_brokerage: true, createdAt: { [Op.between]: [startOfDay, endOfDay] } }, raw: true })

    let combinedHistory: any[] = [];

    // Process CashDepositeEntry
    for (let entry of cash_deposite_entry) {
      combinedHistory.push({
        date: entry.createdAt,
        bookName: "CASH & DEPOSIT",
        // vNo: entry.id,
        remark: (entry.type === 'receive' ? 'Cash Deposit - Credit' : 'Cash Payment - Debit'),
        debit: entry.type === 'payment' ? parseFloat(entry.amount).toFixed(2) : "0.00",
        credit: entry.type === 'receive' ? parseFloat(entry.amount).toFixed(2) : "0.00",
        createdAt: entry.createdAt // for sorting
      });
    }

    // Process CashDepositeEntryReplica
    for (let entry of cash_deposite_entry_replica) {
      combinedHistory.push({
        date: entry.createdAt,
        bookName: "CASH & DEPOSIT REPLICA",
        // vNo: entry.id,
        remark: (entry.type === 'receive' ? 'Cash Deposit Replica - Credit' : 'Cash Payment Replica - Debit'),
        debit: entry.type === 'payment' ? parseFloat(entry.amount).toFixed(2) : "0.00",
        credit: entry.type === 'receive' ? parseFloat(entry.amount).toFixed(2) : "0.00",
        createdAt: entry.createdAt // for sorting
      });
    }

    // Process JvHistory (from_account - Debit)
    for (let entry of jv_from) {
      combinedHistory.push({
        date: entry.createdAt,
        bookName: "JOURNAL VOUCHER",
        // vNo: entry.id,
        remark: 'JV Transfer - Debit',
        debit: parseFloat(entry.amount).toFixed(2),
        credit: "0.00",
        createdAt: entry.createdAt // for sorting
      });
    }

    // Process JvHistory (to_account - Credit)
    for (let entry of jv_to) {
      combinedHistory.push({
        date: entry.createdAt,
        bookName: "JOURNAL VOUCHER",
        // vNo: entry.id,
        remark: 'JV Transfer - Credit',
        debit: "0.00",
        credit: parseFloat(entry.amount).toFixed(2),
        createdAt: entry.createdAt // for sorting
      });
    }

    // Process JvBrokerHistory (Credit)
    for (let entry of jv_broker) {
      combinedHistory.push({
        date: entry.createdAt,
        bookName: "JV BROKER",
        // vNo: entry.id,
        remark: 'Broker JV - Credit',
        debit: "0.00",
        credit: parseFloat(entry.amount).toFixed(2),
        createdAt: entry.createdAt // for sorting
      });
    }

    // Process JvBrokerClientHistory (Debit)
    for (let entry of jv_broker_client_history) {
      combinedHistory.push({
        date: entry.createdAt,
        // date: moment(entry.createdAt).format('DD/MM/YYYY'),
        // bookName: "JV BROKER CLIENT",
        // vNo: entry.id,
        remark: 'Broker Client JV - Debit',
        debit: parseFloat(entry.amount).toFixed(2),
        credit: "0.00",
        createdAt: entry.createdAt // for sorting
      });
    }

    let credit_brokerage = 0;
    let debit_brokerage = 0;
    let credit_createdAt = wallet_history[wallet_history.length - 1]?.createdAt;
    let debit_createdAt = wallet_history[wallet_history.length - 1]?.createdAt;

    for (let entry of wallet_history) {
      if (entry?.transaction_type == 'CREDIT') {
        credit_brokerage += Number(entry.amount) || 0
        credit_createdAt = entry?.createdAt
      } else {
        debit_brokerage += Number(entry.amount) || 0
        debit_createdAt = entry?.createdAt
      }
    }

    if (credit_brokerage > 0) {
      combinedHistory.push({
        date: credit_createdAt,
        bookName: "Order Brokerage",
        remark: 'Order Brokerage',
        debit: "0.00",
        credit: parseFloat(credit_brokerage?.toString()).toFixed(2),
        createdAt: credit_createdAt
      });
    }

    if (debit_brokerage > 0) {
      combinedHistory.push({
        date: debit_createdAt,
        bookName: "Order Brokerage",
        remark: 'Order Brokerage',
        debit: parseFloat(debit_brokerage?.toString()).toFixed(2),
        credit: "0.00",
        createdAt: debit_createdAt
      });
    }

    // Sort by date (newest first or oldest first based on your requirement)
    combinedHistory.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Remove createdAt field from final response
    combinedHistory = combinedHistory.map(({ createdAt, ...rest }) => rest);

    return combinedHistory;
  }

  static async assignBrokerage(client_id: string, brokerage_value: number, brokerage_type: string, lot_size: string, exchange: string, quantity: number, transaction: any) {

    try {
      const credits: Array<{ user_id: number; amount: number }> = [];

      const find_client: any = await Users.findOne({ where: { id: client_id }, raw: true, transaction })

      const creditBrokerage = async (id: number, brokerage: number) => {
        const roundedBrokerage = Number(brokerage.toFixed(2));

        await UserWalletHistory.create({
          user_id: id,
          amount: roundedBrokerage,
          transaction_type: 'CREDIT',
          description: `Order Brokerage.`,
          is_brokerage: true
        }, { transaction });

        const wallet = await UserWallet.findOne({ where: { user_id: id }, raw: true, transaction });

        if (wallet) {
          const balance = Number(wallet.balance) + brokerage;
          await UserWallet.update({ balance: Number(balance.toFixed(2)) }, { where: { user_id: id }, transaction });
        }

        // Add to credits array
        credits.push({ user_id: id, amount: roundedBrokerage });
      }

      const brokerage_details = await BrokerageDetails.findOne({ where: { user_id: client_id, exchange }, raw: true, transaction })

      if (!brokerage_details) {
        await creditBrokerage(find_client?.created_by, brokerage_value)
        return { status: true, credits }
      }

      const find_brokers = await UserBrokerDetails.findAll({ where: { brokerage_detail_id: brokerage_details?.id } })

      if (!find_brokers.length) {
        await creditBrokerage(find_client?.created_by, brokerage_value);
        return { status: true, credits };
      }

      const lots = quantity / Number(lot_size);
      let total_distributed = 0;

      for (const element of find_brokers) {

        let credit_to_broker = 0;

        if (brokerage_type === "PERCENT") {

          credit_to_broker = (brokerage_value * Number(element.intraday_comm)) / 100;

        } else if (brokerage_type === "LOT") {

          credit_to_broker = Number(element.intraday_comm) * lots;

        } else {

          credit_to_broker = Number(element.intraday_comm);

        }

        total_distributed += credit_to_broker;
        await creditBrokerage(element.broker_id, credit_to_broker);
      }

      const remaining = brokerage_value - total_distributed;

      if (remaining > 0 && find_client?.created_by) {
        await creditBrokerage(find_client.created_by, remaining);
      }

      return { status: true, data: credits }

    } catch (error: any) {
      throw Error(error)
    }

  }

  static async debitBrokerage(client_id: number, brokerage_value: number, brokerage_type: string, lot_size: number, exchange: string, quantity: number, transaction: any) {

    try {
      const debits: Array<{ user_id: number; amount: number }> = [];

      const find_client: any = await Users.findOne({ where: { id: client_id }, raw: true, transaction })

      const debitBrokerage = async (id: number, brokerage: number) => {
        const roundedBrokerage = Number(brokerage.toFixed(2));

        await UserWalletHistory.create({
          user_id: id,
          amount: roundedBrokerage,
          transaction_type: 'DEBIT',
          description: `Order Brokerage Reversal(Broker Refresh).`,
          is_brokerage: true
        }, { transaction });

        const wallet = await UserWallet.findOne({ where: { user_id: id }, raw: true, transaction });

        if (wallet) {
          const balance = Number(wallet.balance) - brokerage;
          await UserWallet.update({ balance: Number(balance.toFixed(2)) }, { where: { user_id: id }, transaction });
        }

        // Add to debits array
        debits.push({ user_id: id, amount: Math.abs(roundedBrokerage) });
      }

      const brokerage_details = await BrokerageDetails.findOne({ where: { user_id: client_id, exchange }, raw: true, transaction })

      if (!brokerage_details) {
        await debitBrokerage(find_client?.created_by, brokerage_value)
        return { status: true, debits }
      }

      const find_brokers = await UserBrokerDetails.findAll({ where: { brokerage_detail_id: brokerage_details?.id } })

      if (!find_brokers.length) {
        await debitBrokerage(find_client?.created_by, brokerage_value);
        return { status: true, debits };
      }

      const lots = quantity / lot_size;
      let total_distributed = 0;

      for (const element of find_brokers) {

        let debit_from_broker = 0;

        if (brokerage_type === "PERCENT") {

          debit_from_broker = (brokerage_value * Number(element.intraday_comm)) / 100;

        } else if (brokerage_type === "LOT") {

          debit_from_broker = Number(element.intraday_comm) * lots;

        } else {

          debit_from_broker = Number(element.intraday_comm);

        }

        total_distributed += debit_from_broker;
        await debitBrokerage(element.broker_id, debit_from_broker);
      }

      const remaining = brokerage_value - total_distributed;

      if (remaining > 0 && find_client?.created_by) {
        await debitBrokerage(find_client.created_by, remaining);
      }

      return { status: true, data: debits }

    } catch (error: any) {
      throw Error(error)
    }

  }

  static async assignBrokerageSelectedBroker(client_id: string, broker_id: number, brokerage_value: number, brokerage_type: string, lot_size: string, exchange: string, quantity: number, mode: string = 'NORMAL', transaction: any) {

    try {
      const credits: Array<{ user_id: number; amount: number }> = [];

      if (mode == 'NORMAL') {
        const find_client: any = await Users.findOne({ where: { id: client_id }, raw: true, transaction })

        const creditBrokerage = async (id: number, brokerage: number) => {
          const roundedBrokerage = Number(brokerage.toFixed(2));

          await UserWalletHistory.create({
            user_id: id,
            amount: roundedBrokerage,
            transaction_type: 'CREDIT',
            description: `Order Brokerage.`,
            is_brokerage: true
          }, { transaction });

          const wallet = await UserWallet.findOne({ where: { user_id: id }, raw: true, transaction });

          if (wallet) {
            const balance = Number(wallet.balance) + brokerage;
            await UserWallet.update({ balance: Number(balance.toFixed(2)) }, { where: { user_id: id }, transaction });
          }

          // Add to credits array
          credits.push({ user_id: id, amount: roundedBrokerage });
        }

        const brokerage_details = await BrokerageDetails.findOne({ where: { user_id: client_id, exchange }, raw: true, transaction })

        if (!brokerage_details) {
          await creditBrokerage(find_client?.created_by, brokerage_value)
          return { status: true, credits }
        }

        const find_brokers = await UserBrokerDetails.findAll({ where: { broker_id, brokerage_detail_id: brokerage_details?.id } })

        if (!find_brokers.length) {
          await creditBrokerage(find_client?.created_by, brokerage_value);
          return { status: true, credits };
        }

        const lots = quantity / Number(lot_size);
        let total_distributed = 0;

        for (const element of find_brokers) {

          let credit_to_broker = 0;

          if (brokerage_type === "PERCENT") {

            credit_to_broker = (brokerage_value * Number(element.intraday_comm)) / 100;

          } else if (brokerage_type === "LOT") {

            credit_to_broker = Number(element.intraday_comm) * lots;

          } else {

            credit_to_broker = Number(element.intraday_comm);

          }

          total_distributed += credit_to_broker;
          await creditBrokerage(element.broker_id, credit_to_broker);
        }

        const remaining = brokerage_value - total_distributed;

        if (remaining > 0 && find_client?.created_by) {
          await creditBrokerage(find_client.created_by, remaining);
        }

        return { status: true, data: credits }

      } else {

        const find_client: any = await ProUsers.findOne({ where: { id: client_id }, raw: true, transaction })

        const creditBrokerage = async (id: number, brokerage: number) => {
          const roundedBrokerage = Number(brokerage.toFixed(2));

          await UserWalletHistory.create({
            user_id: id,
            amount: roundedBrokerage,
            transaction_type: 'CREDIT',
            description: `Order Brokerage.`,
            is_brokerage: true
          }, { transaction });

          const wallet = await UserWallet.findOne({ where: { user_id: id }, raw: true, transaction });

          if (wallet) {
            const balance = Number(wallet.balance) + brokerage;
            await UserWallet.update({ balance: Number(balance.toFixed(2)) }, { where: { user_id: id }, transaction });
          }

          // Add to credits array
          credits.push({ user_id: id, amount: roundedBrokerage });
        }

        const brokerage_details = await ProBrokerageDetails.findOne({ where: { user_id: find_client?.id, exchange }, raw: true, transaction })
        const client_parent = await ProUsers.findOne({ where: { id: find_client?.created_by }, raw: true, transaction })

        if (!client_parent) {
          return { status: true, credits }
        }

        if (!brokerage_details) {
          await creditBrokerage(client_parent?.user_id, brokerage_value)
          return { status: true, credits }
        }

        const find_pro_broker = await ProUsers.findOne({ where: { user_id: broker_id }, raw: true, transaction })

        if (!find_pro_broker) {
          return { status: true, credits }
        }

        const find_brokers = await ProUserBrokerDetails.findAll({ where: { broker_id: find_pro_broker?.id, brokerage_detail_id: brokerage_details?.id } })

        if (!find_brokers.length) {
          await creditBrokerage(client_parent?.user_id, brokerage_value);
          return { status: true, credits };
        }

        const lots = quantity / Number(lot_size);
        let total_distributed = 0;

        for (const element of find_brokers) {

          let credit_to_broker = 0;

          if (brokerage_type === "PERCENT") {

            credit_to_broker = (brokerage_value * Number(element.intraday_comm)) / 100;

          } else if (brokerage_type === "LOT") {

            credit_to_broker = Number(element.intraday_comm) * lots;

          } else {

            credit_to_broker = Number(element.intraday_comm);

          }

          const find_pro_broker = await ProUsers.findOne({ where: { id: element.broker_id }, raw: true, transaction })

          total_distributed += credit_to_broker;
          if (find_pro_broker) {
            await creditBrokerage(find_pro_broker?.user_id, credit_to_broker);
          }
        }

        const remaining = brokerage_value - total_distributed;

        if (remaining > 0 && client_parent?.user_id) {
          await creditBrokerage(client_parent?.user_id, remaining);
        }

        return { status: true, data: credits }
      }
    } catch (error: any) {
      throw Error(error)
    }

  }

  static async debitBrokerageSelectedBroker(client_id: number, broker_id: number, brokerage_value: number, brokerage_type: string, lot_size: number, exchange: string, quantity: number, mode: string = 'NORMAL', transaction: any) {

    try {
      const debits: Array<{ user_id: number; amount: number }> = [];

      if (mode == 'NORMAL') {

        const find_client: any = await Users.findOne({ where: { id: client_id }, raw: true, transaction })

        const debitBrokerage = async (id: number, brokerage: number) => {
          const roundedBrokerage = Number(brokerage.toFixed(2));

          await UserWalletHistory.create({
            user_id: id,
            amount: roundedBrokerage,
            transaction_type: 'DEBIT',
            description: `Order Brokerage Reversal(Broker Refresh).`,
            is_brokerage: true
          }, { transaction });

          const wallet = await UserWallet.findOne({ where: { user_id: id }, raw: true, transaction });

          if (wallet) {
            const balance = Number(wallet.balance) - brokerage;
            await UserWallet.update({ balance: Number(balance.toFixed(2)) }, { where: { user_id: id }, transaction });
          }

          // Add to debits array
          debits.push({ user_id: id, amount: Math.abs(roundedBrokerage) });
        }

        const brokerage_details = await BrokerageDetails.findOne({ where: { user_id: client_id, exchange }, raw: true, transaction })

        if (!brokerage_details) {
          await debitBrokerage(find_client?.created_by, brokerage_value)
          return { status: true, debits }
        }

        const find_brokers = await UserBrokerDetails.findAll({ where: { broker_id, brokerage_detail_id: brokerage_details?.id } })

        if (!find_brokers.length) {
          await debitBrokerage(find_client?.created_by, brokerage_value);
          return { status: true, debits };
        }

        const lots = quantity / lot_size;
        let total_distributed = 0;

        for (const element of find_brokers) {

          let debit_from_broker = 0;

          if (brokerage_type === "PERCENT") {

            debit_from_broker = (brokerage_value * Number(element.intraday_comm)) / 100;

          } else if (brokerage_type === "LOT") {

            debit_from_broker = Number(element.intraday_comm) * lots;

          } else {

            debit_from_broker = Number(element.intraday_comm);

          }

          total_distributed += debit_from_broker;
          await debitBrokerage(element.broker_id, debit_from_broker);
        }

        const remaining = brokerage_value - total_distributed;

        if (remaining > 0 && find_client?.created_by) {
          await debitBrokerage(find_client.created_by, remaining);
        }

        return { status: true, data: debits }
      } else {
        const find_client: any = await ProUsers.findOne({ where: { id: client_id }, raw: true, transaction })

        const debitBrokerage = async (id: number, brokerage: number) => {
          const roundedBrokerage = Number(brokerage.toFixed(2));

          await UserWalletHistory.create({
            user_id: id,
            amount: roundedBrokerage,
            transaction_type: 'DEBIT',
            description: `Order Brokerage Reversal(Broker Refresh).`,
            is_brokerage: true
          }, { transaction });

          const wallet = await UserWallet.findOne({ where: { user_id: id }, raw: true, transaction });

          if (wallet) {
            const balance = Number(wallet.balance) - brokerage;
            await UserWallet.update({ balance: Number(balance.toFixed(2)) }, { where: { user_id: id }, transaction });
          }

          // Add to debits array
          debits.push({ user_id: id, amount: Math.abs(roundedBrokerage) });
        }

        const brokerage_details = await ProBrokerageDetails.findOne({ where: { user_id: find_client?.id, exchange }, raw: true, transaction })
        const client_parent = await ProUsers.findOne({ where: { id: find_client?.created_by }, raw: true, transaction })

        if (!client_parent) {
          return { status: true, debits }
        }

        if (!brokerage_details) {
          await debitBrokerage(client_parent?.user_id, brokerage_value)
          return { status: true, debits }
        }

        const find_pro_broker = await ProUsers.findOne({ where: { user_id: broker_id }, raw: true, transaction })

        if (!find_pro_broker) {
          return { status: true, debits }
        }

        const find_brokers = await ProUserBrokerDetails.findAll({ where: { broker_id: find_pro_broker?.id, brokerage_detail_id: brokerage_details?.id } })

        if (!find_brokers.length) {
          await debitBrokerage(client_parent?.user_id, brokerage_value);
          return { status: true, debits };
        }

        const lots = quantity / lot_size;
        let total_distributed = 0;

        for (const element of find_brokers) {

          let debit_from_broker = 0;

          if (brokerage_type === "PERCENT") {

            debit_from_broker = (brokerage_value * Number(element.intraday_comm)) / 100;

          } else if (brokerage_type === "LOT") {

            debit_from_broker = Number(element.intraday_comm) * lots;

          } else {

            debit_from_broker = Number(element.intraday_comm);

          }

          const find_pro_broker = await ProUsers.findOne({ where: { id: element.broker_id }, raw: true, transaction })

          total_distributed += debit_from_broker;
          if (find_pro_broker) {
            await debitBrokerage(find_pro_broker?.user_id, debit_from_broker);
          }
        }

        const remaining = brokerage_value - total_distributed;

        if (remaining > 0 && client_parent?.user_id) {
          await debitBrokerage(client_parent?.user_id, remaining);
        }

        return { status: true, data: debits }
      }
    } catch (error: any) {
      throw Error(error)
    }

  }

  static async createOrderRejectionLog(client_id: number, order_created_by: number | null, instrument_token: string, order_mode: string, order_type: string, lot: number, quantity: number, price: number | null, message: any, ip_address: string, device: string, mode: string, old_price: boolean = false) {

    try {
      let obj: any = { client_id, order_created_by, instrument_token, order_mode, order_type, lot, quantity, price, message, ip_address, device, mode };
      const find_token = await TokenToUse.findOne({ where: { instrument_token }, raw: true })

      if (!find_token) {
        await OrderRejectionLogs.create(obj)
        return { status: true }
      }

      let current_price: any = null;

      const redisKey = `stock:${instrument_token}`;
      const redisData: any = await redis.get(redisKey);

      if (!redisData) {
        current_price = null
      }

      const liveData = JSON.parse(redisData);
      current_price = parseFloat(liveData.last_price);

      await OrderRejectionLogs.create({ ...obj, ...(!old_price && { price: current_price }), symbol: find_token?.tradingsymbol, market_id: find_token?.market_access_id, script_name: find_token?.name })
      return { status: true }

    } catch (err: any) {
      console.log('Error :-', err)
      return { status: false, message: err }
    }

  }

  static async userBuyAndSellQuantityToday(user_id: number, mode: string, market_id: number | null) {
    try {
      // Build where condition
      const whereCondition: any = {
        user_id,
        createdAt: await this.getTodayCondition(),
        mode
      };

      // Add market_id to where condition if provided
      if (market_id !== null) {
        whereCondition.market_id = market_id;
      }

      // Get all orders for today sorted by ID (chronological order)
      const orders = await Order.findAll({
        where: whereCondition,
        attributes: ['order_type', 'lot', 'net_amount', 'instrument_token'],
        order: [['id', 'ASC']]
      });

      // Group orders by instrument_token
      const instrumentGroups: { [key: number]: any[] } = {};
      orders.forEach(order => {
        const token = order.instrument_token;
        if (!instrumentGroups[token]) {
          instrumentGroups[token] = [];
        }
        instrumentGroups[token].push(order);
      });

      let total_buy_lot = 0;
      let total_sell_lot = 0;
      let total_buy_amount = 0;
      let total_sell_amount = 0;

      // Process each instrument separately
      Object.keys(instrumentGroups).forEach(token => {
        const instrumentOrders = instrumentGroups[Number(token)];
        let net_position = 0;  // Running position tracker for this instrument

        instrumentOrders.forEach(order => {
          let lot = Number(order.lot) || 0;
          const amount = Number(order.net_amount) || 0;

          if (order.order_type === 'BUY') {
            if (net_position < 0) {
              // We have a short position to cover
              const covering_lot = Math.min(lot, Math.abs(net_position));
              const opening_lot = lot - covering_lot;

              net_position += covering_lot; // Cover short (not counted)

              if (opening_lot > 0) {
                // Remaining lot opens new long position
                total_buy_lot += opening_lot;
                total_buy_amount += (amount * opening_lot / lot);
                net_position += opening_lot;
              }
            } else {
              // Opening or adding to long position (count all)
              total_buy_lot += lot;
              total_buy_amount += amount;
              net_position += lot;
            }
          } else if (order.order_type === 'SELL') {
            if (net_position > 0) {
              // We have a long position to close
              const closing_lot = Math.min(lot, net_position);
              const opening_lot = lot - closing_lot;

              net_position -= closing_lot; // Close long (not counted)

              if (opening_lot > 0) {
                // Remaining lot opens new short position
                total_sell_lot += opening_lot;
                total_sell_amount += (amount * opening_lot / lot);
                net_position -= opening_lot;
              }
            } else {
              // Opening or adding to short position (count all)
              total_sell_lot += lot;
              total_sell_amount += amount;
              net_position -= lot;
            }
          }
        });
      });

      // Total lot = sum of opening positions only
      const total_lot = total_buy_lot + total_sell_lot;
      const total_amount = total_buy_amount + total_sell_amount;

      return {
        status: true,
        data: {
          buy_lot: total_buy_lot,
          sell_lot: total_sell_lot,
          total_lot,
          buy_amount: total_buy_amount,
          sell_amount: total_sell_amount,
          total_amount
        }
      };
    } catch (err: any) {
      console.log('Error :-', err);
      return { status: false, message: err };
    }
  }

  static async checkStopOrder(order_type: string, current_price: number, limit_price: number = 0) {
    try {

      if (order_type === 'BUY' && current_price <= limit_price) {
        return { status: true, message: 'Stop', data: { stop_order: true } }
      } else if (order_type === 'SELL' && current_price >= limit_price) {
        return { status: true, message: 'Stop', data: { stop_order: true } }
      }

      return { status: false, message: null, data: { stop_order: false } }

    } catch (err: any) {
      console.log('Error :-', err);
      return { status: false, message: err };
    }
  }

}
