import { Table, Column, Model, DataType, ForeignKey, BelongsTo, BelongsToMany, HasMany, HasOne, BeforeCreate } from 'sequelize-typescript';
import { Roles } from './role';
import { MarketAccess } from './marketaccess';
import { UserWallet } from './user_wallet';
import { ProOtherDetails } from './pro_other_details';
import { ProBrokerageDetails } from './pro_brokerage_details';
import { ProMarginDetails } from './pro_margin_details';
import { ProUserSetting } from './pro_user_setting';
import { ProBrokerDetails } from './pro_broker_details';
import { ProUserMarketAccess } from './pro_user_market_access';
import { Users } from './users';

@Table({ tableName: 'pro_users', timestamps: true })
export class ProUsers extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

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

  @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: 0 })
  show_weekly_bill?: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: true })
  created_by?: number | null;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: true })
  parent_id?: number | null;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  default_account_limit!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  account_limit!: number | null;

  @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0.0 })
  my_partnership!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_active!: boolean;

  @Column({ type: DataType.DATE, allowNull: true })
  user_end_date!: Date;

  @Column({ type: DataType.STRING, allowNull: false, defaultValue: 'PRO' })
  account_type!: string;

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

  // ===== Relations =====

  @BelongsTo(() => Roles, { as: 'role', foreignKey: 'account_type_id' })
  role?: Roles;

  @BelongsTo(() => Roles, { as: 'userRole', foreignKey: 'user_role_id' })
  userRole?: Roles;

  @BelongsTo(() => ProUsers, 'created_by')
  creator?: ProUsers;

  @BelongsTo(() => ProUsers, 'parent_id')
  parent?: ProUsers;

  @BelongsToMany(() => MarketAccess, () => ProUserMarketAccess)
  marketAccesses?: MarketAccess[];

  @HasMany(() => ProBrokerDetails, { foreignKey: 'user_id' })
  brokerDetails?: ProBrokerDetails[];

  @HasOne(() => ProUserSetting, { foreignKey: 'user_id' })
  user_setting?: ProUserSetting;

  @HasMany(() => ProMarginDetails, { as: 'margin_limits_details', foreignKey: 'user_id' })
  marginDetails?: ProMarginDetails[];

  @HasMany(() => ProBrokerageDetails, { as: 'brokerageDetails', foreignKey: 'user_id' })
  brokerage_details?: ProBrokerageDetails[];

  // @HasOne(() => OtherDetails, { foreignKey: 'user_id' })
  // other_details?: OtherDetails;

  @HasMany(() => ProOtherDetails, { as: 'other_details', foreignKey: 'user_id' })
  otherDetails?: ProOtherDetails;

  @HasOne(() => UserWallet, { foreignKey: 'user_id', sourceKey : 'user_id', as: 'user_wallet' })
  user_wallet?: UserWallet;


  @BeforeCreate
  static setAccountTypeId(user: ProUsers) {
    if (!user.account_type_id) {
      user.account_type_id = user.role_id;
    }
  }

}