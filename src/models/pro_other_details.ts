import { Table, Column, Model, DataType, BelongsTo, ForeignKey, HasMany } from 'sequelize-typescript';
import { ProUsers } from './pro_users';
import { ExchangeType } from './pro_brokerage_details';
import { ProOtherDetailsScripts } from './pro_other_details_scripts';

@Table({ tableName: 'pro_other_details', timestamps: true, underscored: true})
export class ProOtherDetails extends Model<ProOtherDetails> {

  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  id!: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.ENUM(...Object.values(ExchangeType)), allowNull: false })
  exchange!: ExchangeType;

  @Column({ type: DataType.BIGINT, allowNull: true })
  market_access_id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  min_rate_script_block!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  type!: string;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  fresh_limit_allowed!: boolean;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  short_sell_allowed!: boolean;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  limit_order_allowed!: boolean;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  allowed_quantity_trading!: boolean;

  @Column({ type: DataType.INTEGER, allowNull: true })
  no_of_script!: number;

  // ===== Relations =====

  @BelongsTo(() => ProUsers)
  user!: ProUsers;

  @HasMany(() => ProOtherDetailsScripts, { as: 'scripts', foreignKey: 'user_id', sourceKey: 'user_id', constraints: false })
  scripts!: ProOtherDetailsScripts;

}