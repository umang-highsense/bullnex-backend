import { Users } from '../../models/users';
import { Roles } from '../../models/role';
import Handler from "../../common/handler";
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import { Permissions } from '../../models/permissions';
import { MarketAccess } from '../../models/marketaccess';
import { BrokerDetails } from '../../models/brokerdetails';
import { Op, where } from 'sequelize';
import { db } from '../../config/db';
import { UserWallet } from '../../models/user_wallet';
import { CashMode, EntryType, UserLedger } from '../../models/user_ledger';
import { UserSetting } from '../../models/usersetting';
import { NotificationMarquee } from '../../models/NotificationMarquee';
import { MarketTiming } from '../../models/MarketTiming';
import db_config from '../../config';
import { SetMasterWiseLotQty } from '../../models/SetMasterWiseLotQty';
import { AddedScript } from '../../models/AddedScript';
import { UserMarketAccess } from '../../models/usermarketaccess';
import { UserWalletHistory } from '../../models/user_wallet_history';
import { SubPermission } from '../../models/sub_permission';

interface WalletTransactionRequest {
  entry_type: EntryType;
  cash_mode: CashMode;
  to_account_id: number;
  transaction_date?: Date;
  amount: number;
  remarks?: string;
}


class UserService {


  public async getAllUsers(req: any) {
    try {
      const users = await Users.findAll({
        include: [
          { model: Roles, as: 'role', attributes: ['role_name'] },
          { model: Users, as: 'creator', attributes: ['username'] },
          { model: Users, as: 'parent', attributes: ['id', 'username'] }
        ],
        order: [['createdAt', 'DESC']]
      });

      const response = users.map(user => ({
        loginId: user.id,
        name: user.username,
        master: user.creator?.username || 'N/A',
        role: user.role?.role_name || 'N/A',
        parent_id: user.parent?.id || null,
        parentName: user.parent?.username || 'N/A',
        joinDate: user.createdAt,
        status: "Inactive"
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Users fetched successfully", response);
    } catch (error) {
      console.error("Error fetching users:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }


  public async getAccountTypes(req: any) {
    try {
      const userRoleId = req.user.role_id;

      const currentUserRole = await Roles.findByPk(userRoleId);
      if (!currentUserRole) {
        return Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC403,
          "Current user's role not found"
        );
      }

      const currentRoleNameLower = currentUserRole.role_name.toLowerCase();

      const roleHierarchy: { [key: string]: string[] } = {
        // superadmin: ['Admin', 'Sub Admin', 'Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
        admin: ['Subadmin'],
        subadmin: ['Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
        supermaster: ['Master', 'Dealer', 'Broker', 'Client'],
        master: ['Dealer', 'Broker', 'Client'],
        dealer: ['Broker', 'Client'],
        broker: ['Client'],
      };

      const allowedChildRoles = roleHierarchy[currentRoleNameLower] || [];

      if (allowedChildRoles.length === 0) {
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "No account types available for your role", []);
      }

      const allRoles = await Roles.findAll();
      const accountTypes = allRoles.filter(r => allowedChildRoles.some(allowedRole => allowedRole.toLowerCase() === r.role_name.toLowerCase())).map(r => ({ id: r.id, role_name: r.role_name }));
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Account types fetched successfully", accountTypes);

    } catch (error) {
      console.error("Error in getAccountTypes:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }


  public async getAllBrokers(request: any, queryParams: any = {}) {
    try {
      const user_id = request?.user?.id;
      if (!user_id) {
        return { success: { status: false, statusCode: STATUS_CODE.EC401, message: "User not authenticated" }, data: { data: [] }, error: null };
      }

      const brokerRole = await Roles.findOne({
        where: { role_name: 'Broker' },
        attributes: ['id'],
        raw: true
      });

      if (!brokerRole) {
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Brokers fetched successfully", []);
      }

      const { count, rows } = await Users.findAndCountAll({
        where: {
          role_id: brokerRole.id,
          parent_id: user_id,
        },
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: ['role_name']
          },
          {
            model: BrokerDetails,
            as: 'brokerDetails',
            required: false,
            attributes: ['broker_partnership', 'is_active']
          },
          {
            model: Users,
            as: 'creator',
            attributes: ['username']
          }
        ],
        order: [['createdAt', 'DESC']]
      });

      const formattedData = rows.map(user => ({
        id: user.id,
        username: user.username,
        accountcode: user.accountcode,
        role: user.role?.role_name || 'N/A',
        creator: user.creator?.username || 'N/A',
        brokerDetails: user.brokerDetails || [],
        createdAt: user.createdAt
      }));

      return { success: { status: true, statusCode: STATUS_CODE.EC200, message: "Brokers fetched successfully" }, data: { data: formattedData }, error: null };
    } catch (error) {
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }


  public async findInvalidAccessIds(accessIds: number[]): Promise<number[]> {
    try {

      const existingAccesses = await MarketAccess.findAll({
        where: { id: accessIds },
        attributes: ['id'],
        raw: true
      });

      const existingIds = existingAccesses.map(ma => Number(ma.id));
      return accessIds.filter(id => !existingIds.includes(id));
    } catch (error) {
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async assignMarketAccessToUser(req: any) {
    const { userId, accessIds } = req.body;
    const user = await Users.findByPk(userId);
    if (!user) {
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
    }

    const invalidIds = await this.findInvalidAccessIds(accessIds);

    if (invalidIds.length > 0) {
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Invalid market access IDs: ${invalidIds.join(', ')}`);
    }

    await user.$set('marketAccesses', accessIds);

    return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Market access updated successfully", null);
  }

  async getAllMarketAccessOptions() {
    const options = await MarketAccess.findAll({
      attributes: ['id', 'name'],
      order: [['id', 'ASC']]
    });

    return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Market access options fetched successfully", options);
  }

  public async getUserMarketAccess(userId: number) {
    try {
      const user = await Users.findByPk(userId, {
        include: [{
          model: MarketAccess,
          through: { attributes: [] },
          attributes: ['id', 'name']
        }]
      });

      if (!user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User market access fetched successfully", user.marketAccesses || []);

    } catch (error) {
      console.error("Error fetching user market access:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async getAccountSetting(req: any) {
    try {
      const userId = req.user.id;

      const user = await Users.findByPk(userId, {
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: ['id', 'role_name'],
            include: [{
              model: Permissions,
              as: 'permissions',
              through: { attributes: [] },
              attributes: ['id', 'permition_name', 'permition_value', 'module_name']
            }]

          },
          {
            model: MarketAccess,
            through: { attributes: [] },
            attributes: ['id', 'name']
          },
          { model: Users, as: 'creator', attributes: ['username'] },
          { model: Users, as: 'parent', attributes: ['id', 'username'] }
        ]
      });

      if (!user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
      }

      const rolePermissions = user.role?.permissions?.map((perm: any) => ({
        id: perm.id,
        name: perm.name,
        module: perm.module,
        action: perm.action
      })) || [];

      const marketAccess = user.marketAccesses?.map(ma => ma.name) || [];

      const accountSettings = {
        loginId: user.id,
        accountCode: user.accountcode,
        accountName: user.username,
        email: user.email,
        password: '******',
        role: user.role?.role_name || 'N/A',
        rolePermissions,
        marketAccess,
        master: user.creator?.username || 'N/A',
        parent_id: user.parent?.id || null,
        parentName: user.parent?.username || 'N/A',
        joinDate: user.createdAt,
      };

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Account settings fetched successfully", accountSettings);
    } catch (error) {
      console.error("Error fetching account settings:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async getAllSystemSettings(req: any) {
    try {
      const userId = req.user.id;
      const user = await Users.findByPk(userId);
      if (!user)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User not found");

      const userRole = await Roles.findByPk(user.role_id);
      if (!userRole)
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User role not found");

      const currentRoleNameLower = userRole.role_name.toLowerCase();

      const roleHierarchy: { [key: string]: string[] } = {
        // 'super admin': ['Admin', 'Sub Admin', 'Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
        // admin: ['Sub Admin', 'Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
        admin: ['Sub Admin'],
        'sub admin': ['Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
        'super master': ['Master', 'Dealer', 'Broker', 'Client'],
        master: ['Dealer', 'Broker', 'Client'],
        dealer: ['Broker', 'Client'],
        broker: ['Client'],
        client: []  // Clients have no child roles
      };

      const allowedChildRoles = roleHierarchy[currentRoleNameLower] || [];

      const allRoles = await Roles.findAll({
        attributes: ['id', 'role_name'],
        include: [{
          model: Permissions,
          as: 'permissions',
          attributes: ['id', 'name', 'slug'],
          include: [
            {
              model: SubPermission,
              as: 'sub_permission',
              attributes: ['id', 'name', 'slug'],
            }
          ]
        }],
        order: [['id', 'ASC']]
      });

      const filteredRoles = allRoles.filter(r =>
        allowedChildRoles.some(allowedRole =>
          allowedRole.toLowerCase() === r.role_name.toLowerCase()
        )
      );

      const accountTypes = filteredRoles.map(role => ({
        id: Number(role.id),
        role_name: role.role_name
      }));


      // userId
      let market_access: any = []
      if (req.user.role_id != db_config.ROLE.ADMIN) {
        const user_market_access = await UserMarketAccess.findAll({ attributes: ['market_access_id'], where: { user_id: req?.user?.id }, raw: true })
        const marketIds = await user_market_access.map((el) => el.market_access_id)

        market_access = await MarketAccess.findAll({
          where: { id: marketIds },
          attributes: ['id', 'name'],
          order: [['name', 'ASC']],
          raw: true
        });
      } else {
        market_access = await MarketAccess.findAll({
          attributes: ['id', 'name'],
          order: [['name', 'ASC']],
          raw: true
        });
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "System settings fetched successfully", { account_type: accountTypes, my_partnership: user?.my_partnership, role_permission: allRoles, market_access });

    } catch (error) {
      console.error("Error fetching system settings:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async updateAccountLimit(req: any) {
    try {
      const { newLimit } = req.body;
      const { userId } = req.params;
      const requester = req.user;

      const requesterRole = await Roles.findByPk(requester.role_id);
      if (requesterRole?.role_name !== 'Admin') {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Only admin can modify account limits");
      }

      const user = await Users.findByPk(userId);
      if (!user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
      }

      await user.update({ account_limit: newLimit });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Account limit updated successfully", { userId, newLimit });
    } catch (error) {
      console.error("Error updating account limit:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async getUsersByRole(role_name: string) {
    try {
      const role = await Roles.findOne({ where: { role_name } });
      if (!role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, `Role '${role_name}' not found`);
      }

      const users = await Users.findAll({
        where: { role_id: role.id },
        include: [
          { model: Roles, as: 'role', attributes: ['role_name'] },
          { model: Users, as: 'creator', attributes: ['username'] },
          { model: Users, as: 'parent', attributes: ['id', 'username'] }
        ],
        order: [['createdAt', 'DESC']]
      });

      const response = users.map(user => ({
        loginId: user.id,
        name: user.username,
        master: user.creator?.username || 'N/A',
        role: user.role?.role_name || 'N/A',
        parent_id: user.parent?.id || null,
        parentName: user.parent?.username || 'N/A',
        joinDate: user.createdAt,
        status: "Inactive"
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Users by role fetched successfully", response);
    } catch (error) {
      console.error("Error fetching users by role:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async getAllWalletTransactions(req: any): Promise<any> {
    try {
      const userIdRaw = req.user?.id;
      const userId = userIdRaw ? Number(userIdRaw) : null;

      if (!userId) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, 'Unauthorized: User ID missing');
      }

      const { entry_type: entry_typeRaw, cash_mode: cashModeRaw, transaction_type: transaction_typeRaw, fromDate: fromDateRaw, toDate: toDateRaw, limit: limitRaw, offset: offsetRaw } = req.query;

      const baseFilters: any = {
        [Op.or]: [
          { user_id: userId },              // owner
          { to_account_id: userId }, // recipient
        ],
      };

      if (entry_typeRaw) {
        baseFilters.entry_type = String(entry_typeRaw);
      }
      if (cashModeRaw) {
        baseFilters.cash_mode = String(cashModeRaw);
      }
      if (transaction_typeRaw) {
        baseFilters.transaction_type = String(transaction_typeRaw);
      }

      const fromDate = fromDateRaw ? new Date(String(fromDateRaw)) : null;
      const toDate = toDateRaw ? new Date(String(toDateRaw)) : null;

      if (fromDate && isNaN(fromDate.getTime())) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid fromDate');
      }
      if (toDate && isNaN(toDate.getTime())) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid toDate');
      }

      if (fromDate && toDate) {
        baseFilters.transaction_date = { [Op.between]: [fromDate, toDate] };
      } else if (fromDate) {
        baseFilters.transaction_date = { [Op.gte]: fromDate };
      } else if (toDate) {
        baseFilters.transaction_date = { [Op.lte]: toDate };
      }

      const limit = Math.min(Number(limitRaw) || 50, 200);
      const offset = Math.max(Number(offsetRaw) || 0, 0);

      const { rows: transactions, count: totalCount } = await UserLedger.findAndCountAll({
        where: baseFilters,
        order: [['transaction_date', 'DESC']],
        limit,
        offset,
        include: [
          {
            model: Users,
            as: 'user',
            attributes: ['accountcode'],
          },
          {
            model: Users,
            as: 'toAccount',
            attributes: ['accountcode'],
            required: false,
          },
          {
            model: Users,
            as: 'created_by',
            attributes: ['accountcode'],
            required: false,
          },
        ],
      });

      const wallet = await UserWallet.findOne({ where: { user_id: userId } });
      const currentBalances = {
        normal: parseFloat(String(wallet?.balance || 0)),
      };

      const formatted = transactions.map((txn) => {
        const plain: any = txn.get({ plain: true });

        return {
          ...plain,
          id: Number(plain.id),
          userId: Number(plain.userId),
          userName: plain.user?.accountcode || null,
          to_account_id: plain.to_account_id != null ? Number(plain.to_account_id) : null,
          toAccountName: plain.toAccount?.accountcode || null,
          created_by_id: plain.created_by_id != null ? Number(plain.created_by_id) : null,
          created_byName: plain.created_by?.accountcode || null,
          amount: plain.amount != null ? parseFloat(String(plain.amount)) : null,
          currentNormalBalance: currentBalances.normal,
          transaction_date: plain.transaction_date
            ? new Date(plain.transaction_date).toISOString()
            : null,
        };
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Wallet transactions fetched successfully', { transactions: formatted, totalCount, currentBalances });
    } catch (error: any) {
      console.error('Error in getAllWalletTransactions:', error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, 'Internal Server Error');
    }
  }

  public async getMyClients(userId: number) {
    try {
      const clientsRaw = await Users.findAll({
        where: { created_by: userId },
        attributes: ['id', 'username', 'accountcode', 'email', 'role_id'],
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: ['id', 'role_name'],
            where: { role_name: 'Client' }
          }
        ],
        order: [['username', 'ASC']]
      });

      const clients = clientsRaw.map(user => {
        const plain = user.get({ plain: true });
        return {
          ...plain,
          id: Number(plain.id),
          role_id: Number(plain.role_id),
          role: plain.role ? {
            ...plain.role,
            id: Number(plain.role.id)
          } : null
        };
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Clients fetched successfully', clients);
    } catch (error) {
      console.error("Error in getMyClients service:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async getUserBalanceDetails(userId: number) {
    try {
      const user = await Users.findByPk(userId, {
        include: [
          {
            model: UserWallet,
            as: 'user_wallet',
            attributes: ['balance']
          },
          {
            model: UserSetting,
            attributes: ['segment_main_margin']
          }
        ]
      });

      if (!user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
      }

      const balance = Number(user.user_wallet?.balance) || 0;
      const segmentMargin = Number(user.user_setting?.segment_main_margin) || 0;

      const netEquity = balance;
      const totalMargin = segmentMargin;
      const freeMargin = Math.max(0, netEquity - totalMargin);
      const marginLevel = totalMargin > 0 ? (netEquity / totalMargin) * 100 : 0;

      const response = {
        balance,
        netEquity: netEquity,
        totalMargin: totalMargin,
        freeMargin: freeMargin,
        marginLevel: marginLevel,
        transactionFees: 1
      };

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User balance details fetched successfully", response);
    } catch (error) {
      console.error("getUserBalanceDetails error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  public async deleteMarkettiming(id: number) {
    try {
      const timing = await MarketTiming.findByPk(id);
      if (!timing) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Market timing not found");
      }

      await timing.destroy();

      return Handler.Success(
        RES_STATUS.E1,
        STATUS_CODE.EC200,
        "Market timing deleted successfully",
        { id: Number(id) }
      );

    } catch (error) {
      console.error("Delete MarketTiming Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Failed to delete market timing");
    }
  }

  public async createNotificationMarquee(req: any) {
    try {
      const { account_type, type, title, message, mode, start_date, end_date } = req.body;

      const userId = req.user?.id;

      const user = await Users.findByPk(userId, {
        include: [{ model: Roles, as: "role" }]
      });

      if (!user || !user.role) { return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User role not found"); }

      if (user.role.role_name !== "Admin") {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Only Admin can create markettiming");
      }


      if (!account_type || !type || !title || !message || !mode || !start_date || !end_date) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Missing required fields");
      }

      const roles = await Roles.findAll({ where: { id: account_type }, raw: true });

      if (roles.length !== account_type.length) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "One or more roles not found");

      const ip_address = req.ip_address;

      let notifications: any = await NotificationMarquee.create(
        {
          //@ts-ignore
          account_type,
          type,
          title,
          message,
          mode,
          start_date,
          end_date,
          created_by: req.user.id,
          ip_address,
        }
      );
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Notification/Marquee created successfully", notifications);
    } catch (error) {
      console.error("Create NotificationMarquee Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Transaction failed");
    }
  }

  public async createMasterWiseLotQtyService(req: any) {
    try {
      const { market_access_id, script_id, client_role_id, master_id, lqv_type, max_order, position_limit } = req.body;
      console.log(req.body, "====090req.body");

      const userId = req.user?.id;

      const user = await Users.findByPk(userId, { include: [{ model: Roles, as: "role" }] });
      if (!user || !user.role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User role not found");
      }

      // Only Admin check (if needed)
      // if (user.role.role_name !== "Admin") {
      //   return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Only Admin can create master wise lot qty");
      // }

      // Required fields validation (null/undefined check)
      if (market_access_id == null || script_id == null || client_role_id == null || master_id == null || !lqv_type || max_order == null || position_limit == null) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Missing required fields");
      }

      const exists = await SetMasterWiseLotQty.findOne({
        where: { market_access_id, script_id, client_role_id, master_id, lqv_type }
      });

      console.log(exists, '=0=0=0=exists')
      if (exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "Configuration already exists");
      }

      const [find_market_access, find_script, find_client_role, find_master] = await Promise.all([
        MarketAccess.findOne(market_access_id),
        AddedScript.findOne(script_id),
        Roles.findOne(client_role_id),
        Users.findOne(master_id)
      ]);

      if (!find_market_access) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Invalid market_access_id");
      }
      if (!find_script) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Invalid script_id");
      }
      if (!find_client_role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Invalid client_role_id");
      }
      if (!find_master) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Invalid master_id");
      }

      // Create record
      const result = await SetMasterWiseLotQty.create({
        market_access_id,
        script_id,
        client_role_id,
        master_id,
        lqv_type,
        max_order,
        position_limit,
        created_by: userId
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Master wise lot qty set successfully", result);

    } catch (error) {
      console.error("Create MasterWiseLotQty Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "MasterWiseLotQty failed");
    }
  }



  public async getAllNotificationMarquee(req: any) {
    try {
      const { page_no = 1, limit = 10 } = req?.query

      const userId = req.user?.id;
      const user = await Users.findByPk(userId, {
        include: [{ model: Roles, as: 'role' }]
      });

      if (!user || !user.role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User role not found");
      }

      const notifications = await NotificationMarquee.findAndCountAll({
        // where: { created_by: userId },
        //@ts-ignore
        account_type: { [Op.contains]: [user.role.id] },
        attributes: ['id', 'type', 'title', 'message', 'start_date', 'end_date', 'ip_address', 'createdAt'],
        include: [
          { model: Users, as: 'creator', attributes: ['id', 'username'] }
        ],
        order: [['createdAt', 'DESC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Notifications/Marquees fetched successfully", notifications);
    } catch (error) {
      console.error("Get All NotificationMarquee Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Transaction failed");
    }
  }

  public async deleteNotificationMarquee(req: any) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      const user = await Users.findByPk(userId, {
        include: [{ model: Roles, as: 'role' }]
      });

      if (!user || !user.role) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User role not found");
      }


      const notification = await NotificationMarquee.findByPk(id);
      if (!notification) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Notification/Marquee not found");
      }

      await notification.destroy();

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Notification/Marquee deleted successfully", { id: Number(id) });

    } catch (error) {
      console.error("Delete NotificationMarquee Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Transaction failed");
    }
  }

  async getUsersTypeRole(userId: number, accounttype: string) {
    try {
      if (!accounttype) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "accounttype is required");
      }

      const users = await Users.findAll({
        where: { created_by: userId },
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: ['id', 'role_name'],
            where: { role_name: accounttype }
          },
          {
            model: BrokerDetails,
            as: 'brokerDetails',
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['username']
              }
            ],
            where: { '$role.id$': db_config.ROLE.CLIENT },
            required: false,
          },
          {
            model: Users,
            as: 'creator',
            attributes: ['username']
          }
        ],
        attributes: ['id', 'username', 'createdAt', 'web_sessionkey', 'app_sessionKey'],
        order: [['createdAt', 'DESC']]
      });

      const formatted = users.map(user => ({
        Name: `${user.username}`,
        LoginID: user.id,
        Status: user.web_sessionkey || user.app_sessionKey ? 'Active' : 'Inactive',
        AccType: user.role?.role_name,
        Join: user.createdAt
      }));

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User List Fetched Successfully!", formatted);
    } catch (error: any) {
      console.log("Error From getUsersTypeRole:- ", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateUserStatus(requestingUser: any, userId: number, isActive: boolean) {
    try {
      const user = await Users.findByPk(userId, {
        include: [{ model: Users, as: 'creator', attributes: ['id', 'username'] }]
      });

      const user_setting: any = await UserSetting.findOne({ where: { user_id: userId }, attributes: ['only_position_squareoff'], raw: true });

      if (!user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
      }

      if (user_setting && !user_setting?.only_position_squareoff && !isActive) {
        const update = await user.update({ user_end_date: new Date() }, { where: { id: userId } })
      }

      const isAdmin = requestingUser.roleName === "Admin";
      const isCreator = user.created_by === requestingUser.id;

      if (!isAdmin && !isCreator) {
        return Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC403,
          "You are not authorized to update this user's status"
        );
      }
      const updateFields: any = { is_active: isActive };
      if (!isActive) {
        updateFields.web_sessionkey = null;
        updateFields.web_token = null;
        updateFields.app_sessionKey = null;
        updateFields.app_token = null;
      }

      await user.update(updateFields);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `User ${isActive ? "activated" : "deactivated"} successfully`, { userId: user.id, is_active: user.is_active });
    } catch (error) {
      console.error("Error in updateUserStatus service:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new UserService();
