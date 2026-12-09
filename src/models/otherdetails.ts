import { Table, Column, Model, DataType, BelongsTo, ForeignKey, HasMany } from 'sequelize-typescript';
import { Users } from './users';
import { ExchangeType } from './brokeragedetails';
import { OtherDetailsScripts } from './other_details_scripts';

@Table({ tableName: 'other_details', timestamps: true, underscored: true, indexes: [{ unique: true, name: 'other_details_user_exchange_unique', fields: ['user_id', 'exchange'] }] })
export class OtherDetails extends Model<OtherDetails> {

  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  id!: number;

  @ForeignKey(() => Users)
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

  @BelongsTo(() => Users)
  user!: Users;

  @HasMany(() => OtherDetailsScripts, { as: 'scripts', foreignKey: 'user_id', sourceKey: 'user_id', constraints: false })
  scripts!: OtherDetailsScripts;

}