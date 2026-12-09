import dotenv from 'dotenv';
dotenv.config();

import pg from 'pg';
import { Sequelize } from 'sequelize-typescript';
import { Users } from '../models/users';
import { RolePermissions } from '../models/role_permissions';
import { Roles } from '../models/role';
import { Permissions } from '../models/permissions';
import { UserActivityLog } from '../models/UserActivityLog';
import { UserMarketAccess } from '../models/usermarketaccess';
import { MarketAccess } from '../models/marketaccess';
import { TokenToUse } from '../models/TokenToUse';
import { UserWallet } from '../models/user_wallet';
import { UserLedger } from '../models/user_ledger';
import { UserSetting } from '../models/usersetting';
import { BrokerDetails } from '../models/brokerdetails';
import { BrokerageDetails } from '../models/brokeragedetails';
import { MarginDetails } from '../models/margindetails';
import { OtherDetails } from '../models/otherdetails';
import { AddedScript } from '../models/AddedScript';
import { KiteLoginCred } from '../models/KiteLoginCred';
import { Order } from '../models/order';
import { IndexScript } from '../models/Indexscript';
import { GlobalScript } from '../models/global_script';
import { UserBrokerDetails } from '../models/UserBrokerDetails';
import { BrokerScriptDetails } from '../models/BrokerScriptDetails';
import { MarginLimits } from '../models/margin_limits';
import { AllToken } from '../models/AllToken';
import { PositionReport } from '../models/PositionReport';
import { NotificationMarquee } from '../models/NotificationMarquee';
import { BannedAndBlockedScript } from '../models/BannedAndBlockedScript';
import { SubPermission } from '../models/sub_permission';
import { SetMasterWiseLotQty } from '../models/SetMasterWiseLotQty';
import { ScriptList } from '../models/ScriptList';
import { UserWatchList } from '../models/UserWatchList';
import { WatchlistStocks } from '../models/WatchlistStocks';
import { UserSquareOffMarketAccess } from '../models/user_square_off_market_access';
import { Holiday } from '../models/holiday';
import { ScriptExpiries } from '../models/ScriptExpiries';
import { AllScripts } from '../models/AllScripts';
import { UserLedgerHistory } from '../models/user_ledger_history';
import { UserWalletHistory } from '../models/user_wallet_history';
import { ScriptPrice } from '../models/ScriptPrice';
import { JvHistory } from '../models/jv_history';
import { CashDepositeEntry } from '../models/cash_deposite_entry';
import { JobHistory } from '../models/job_history';
import { MasterWiseLot } from '../models/master_wise_lot';
import { LoginHistory } from '../models/login_history';
import { ScriptUpdateHistory } from '../models/script_update_history';
import { ProUserSetting } from '../models/pro_user_setting';
import { ProBrokerDetails } from '../models/pro_broker_details';
import { ProBrokerageDetails } from '../models/pro_brokerage_details';
import { ProMarginDetails } from '../models/pro_margin_details';
import { ProOtherDetails } from '../models/pro_other_details';
import { ProUserBrokerDetails } from '../models/pro_user_broker_details';
import { ProGlobalScript } from '../models/pro_global_script';
import { ProBrokerScriptDetails } from '../models/pro_broker_script_details';
import { ProMarginLimits } from '../models/pro_margin_limits';
import { ProAddedScript } from '../models/pro_added_script';
import { ProUserMarketAccess } from '../models/pro_user_market_access';
import { ProUsers } from '../models/pro_users';
import { ProUserSquareOffMarketAccess } from '../models/pro_user_square_off_market_access';
import { ClientBrokerDetails } from '../models/client_broker_details';
import { Rules } from '../models/rules';
import { BlockScriptUserWise } from '../models/block_script_user_wise';
import { SegmentTiming } from '../models/segment_timing';
import { MarketTiming } from '../models/MarketTiming';
import { Valan } from '../models/valan';
import { ManualTrading } from '../models/manual_trading';
import { ManualTradeJobHistory } from '../models/manual_trade_job_history';
import { LinkedAccounts } from '../models/linked_accounts';
import { OtherDetailsScripts } from '../models/other_details_scripts';
import { ProOtherDetailsScripts } from '../models/pro_other_details_scripts';
import { CashDepositeEntryReplica } from '../models/cash_deposite_entry_replica';
import { JvBrokerHistory } from '../models/jv_broker_history';
import { JvBrokerClientHistory } from '../models/jv_broker_client_history';
import { GlobalUpis } from '../models/global_upis';
import { UserBankDetails } from '../models/user_bank_details';
import { WithdrawRequests } from '../models/withdraw_requests';
import { FundRequests } from '../models/fund_requests';
import { RoleSubPermissions } from '../models/role_sub_permissions';
import { UserEditLog } from '../models/user_edit_log';
import { SwitchModeLog } from '../models/switch_mode_log';
import { ScriptWiseBill } from '../models/script_wise_bill';
import { SellTransaction } from '../models/sell_transaction';
import { BuyTransaction } from '../models/buy_transaction';
import { UplineBill } from '../models/upline_bill';
import { FeedbackReason } from '../models/feedback_reason';
import { HelpSupportFeedback } from '../models/help_support_feedback';
import { AppGuide } from '../models/app_guide';
import { Faq } from '../models/faq';
import { FaqOption } from '../models/faq_options';
import { BrokerRefresh } from '../models/broker_refresh';
import { ValanFinalUserEntry } from '../models/valan_final_user_entry';
import { OrderRejectionLogs } from '../models/order_rejection_logs';
import { QuantitySetting } from '../models/quantity_setting';
import { EditDeleteLogs } from '../models/order_edit_delete_logs';

pg.types.setTypeParser(20, (val: any) => (val === null ? null : Number(val)));
pg.types.setTypeParser(21, (val: any) => (val === null ? null : val));
pg.types.setTypeParser(23, (val: any) => (val === null ? null : val));
pg.types.setTypeParser(1700, (val: any) => (val === null ? null : val));

const SERVER_MODE = process.env.SERVER_MODE || 'UAT';

const uat_config = {
  DATABASE: {
    NAME: process.env.DB_NAME || 'bullnex',
    USER: process.env.DB_USER || 'postgres',
    PASSWORD: process.env.DB_PASSWORD || '',
    HOST: process.env.DB_HOST || 'localhost',
    PORT: parseInt(process.env.DB_PORT || '5432', 10),
  },
  IMAGE_BASE_URL: 'http://localhost:5025/file/',
  WEB_LINK: 'http://localhost:5173/',
};

const live_config = {
  DATABASE: {
    NAME: process.env.DB_LIVE_NAME || 'bullnex',
    USER: process.env.DB_LIVE_USER || 'postgres',
    PASSWORD: process.env.DB_LIVE_PASSWORD || '',
    HOST: process.env.DB_LIVE_HOST || 'localhost',
    PORT: parseInt(process.env.DB_LIVE_PORT || '5432', 10),
  },
  IMAGE_BASE_URL: '',
  WEB_LINK: '',
};

// Use LIVE or UAT configuration
const db_config = SERVER_MODE === 'LIVE' ? live_config : uat_config;

// SSL options only for LIVE mode
const dialectOptions = SERVER_MODE === 'LIVE'
  ? { ssl: { rejectUnauthorized: false } }
  : {};

export const db: Sequelize = new Sequelize(
  db_config.DATABASE.NAME,
  db_config.DATABASE.USER,
  db_config.DATABASE.PASSWORD,
  {
    host: db_config.DATABASE.HOST,
    port: db_config.DATABASE.PORT,
    dialect: 'postgres',
    dialectOptions,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    models: [Users, Permissions, MarketTiming, SubPermission, UserSquareOffMarketAccess, Roles, RolePermissions, UserActivityLog, UserMarketAccess, MarketAccess, TokenToUse, KiteLoginCred, UserWallet, UserLedger, UserSetting, BrokerDetails, BrokerageDetails, UserBrokerDetails, BrokerScriptDetails, MarginDetails, OtherDetails, IndexScript, GlobalScript, AddedScript, Order, MarginLimits, AllToken, PositionReport, NotificationMarquee, BannedAndBlockedScript, SetMasterWiseLotQty, ScriptList, UserWatchList, WatchlistStocks, Holiday, UserWalletHistory, UserLedgerHistory, ScriptExpiries, AllScripts, ScriptPrice, JvHistory, CashDepositeEntry, JobHistory, MasterWiseLot, LoginHistory, ScriptUpdateHistory, ProUserSetting, ProBrokerDetails, ProBrokerageDetails, ProMarginDetails, ProOtherDetails, ProUserBrokerDetails, ProGlobalScript, ProBrokerScriptDetails, ProMarginLimits, ProAddedScript, ProUserMarketAccess, ProUsers, ProUserSquareOffMarketAccess, ClientBrokerDetails, Rules, BlockScriptUserWise, SegmentTiming, Valan, ManualTrading, ManualTradeJobHistory, LinkedAccounts, OtherDetailsScripts, ProOtherDetailsScripts, CashDepositeEntryReplica, JvBrokerHistory, JvBrokerClientHistory, GlobalUpis, UserBankDetails, WithdrawRequests, FundRequests, RoleSubPermissions, UserEditLog, SwitchModeLog, ScriptWiseBill, SellTransaction, BuyTransaction, UplineBill, FeedbackReason, HelpSupportFeedback, AppGuide, Faq, FaqOption, BrokerRefresh, ValanFinalUserEntry, OrderRejectionLogs, QuantitySetting, EditDeleteLogs],
  }
);

export default db_config;
