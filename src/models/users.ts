import { Table, Column, Model, DataType, ForeignKey, BelongsTo, BelongsToMany, HasMany, HasOne, BeforeCreate } from 'sequelize-typescript';
import { Roles } from './role';
import { MarketAccess } from './marketaccess';
import { UserMarketAccess } from './usermarketaccess';
import { BrokerDetails } from './brokerdetails';
import { UserSetting } from './usersetting';
import { MarginDetails } from './margindetails';
import { OtherDetails } from './otherdetails';
import { UserWallet } from './user_wallet';
import { BrokerageDetails } from './brokeragedetails';

@Table({ tableName: 'users', timestamps: true })
export class Users extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  username!: string;

  @Column({ type: DataType.STRING })
  accountcode!: string;

  @Column({ type: DataType.STRING })
  email!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  password!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  user_note!: string;

  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT, allowNull: false })
  role_id!: number;

  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT, allowNull: false })
  account_type_id!: number;

  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT, allowNull: true })
  user_role_id?: number;

  @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: 0 })
  show_weekly_bill?: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  created_by?: number | null;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  parent_id?: number | null;

  @Column({ type: DataType.STRING, allowNull: true })
  web_sessionkey!: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  web_token!: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  app_sessionKey!: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  app_token!: string | null;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  default_account_limit!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  account_limit!: number | null;

  @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0.0 })
  my_partnership!: number;

  @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0.0 })
  downline_partnership!: number;

  @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0.0 })
  remain_partnership!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_active!: boolean;

  @Column({ type: DataType.DATE, allowNull: true })
  user_end_date!: Date;

  @Column({ type: DataType.STRING, allowNull: false, defaultValue: '0.0.0.0' })
  ip_address!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  user_agent!: string;

  @Column({ type: DataType.BIGINT, allowNull: true })
  opening_balance_wallet_history_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  opening_balance_ledger_history_id!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  is_replica!: boolean;

  @Column({ type: DataType.ENUM('NORMAL', 'PRO'), allowNull: false, defaultValue: 'NORMAL' })
  mode!: string;

  // ===== Relations =====

  @BelongsTo(() => Roles, { as: 'role', foreignKey: 'account_type_id' })
  role?: Roles;

  @BelongsTo(() => Roles, { as: 'userRole', foreignKey: 'user_role_id' })
  userRole?: Roles;

  @BelongsTo(() => Users, 'created_by')
  creator?: Users;

  @BelongsTo(() => Users, 'parent_id')
  parent?: Users;

  @BelongsToMany(() => MarketAccess, () => UserMarketAccess)
  marketAccesses?: MarketAccess[];

  @HasMany(() => BrokerDetails, { foreignKey: 'user_id' })
  brokerDetails?: BrokerDetails[];

  @HasOne(() => UserSetting, { foreignKey: 'user_id' })
  user_setting?: UserSetting;

  @HasMany(() => MarginDetails, { as: 'margin_limits_details', foreignKey: 'user_id' })
  marginDetails?: MarginDetails[];

  @HasMany(() => BrokerageDetails, { as: 'brokerageDetails', foreignKey: 'user_id' })
  brokerage_details?: BrokerageDetails[];

  // @HasOne(() => OtherDetails, { foreignKey: 'user_id' })
  // other_details?: OtherDetails;

  @HasMany(() => OtherDetails, { as: 'other_details', foreignKey: 'user_id' })
  otherDetails?: OtherDetails;

  @HasOne(() => UserWallet, { foreignKey: 'user_id', as: 'user_wallet' })
  user_wallet?: UserWallet;


  @BeforeCreate
  static setAccountTypeId(user: Users) {
    if (!user.account_type_id) {
      user.account_type_id = user.role_id;
    }
  }

}