import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { ProUsers } from './pro_users';
import { ExchangeType, MarginType } from './pro_brokerage_details';
import { ProMarginLimits } from './pro_margin_limits';

export enum LimitType {
  MIN_ORDER = 'MIN_ORDER',
  MAX_ORDER = 'MAX_ORDER',
  POSITION_LIMIT = 'POSITION_LIMIT'
}

export enum LQVType {
  LOT = 'LOT',
  QUANTITY = 'QUANTITY',
  VALUE = 'VALUE'
}

export enum ScriptSelection {
  ALL = 'ALL',
  SPECIFIC = 'SPECIFIC'
}

@Table({ tableName: 'pro_margin_details', timestamps: true })
export class ProMarginDetails extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.ENUM(...Object.values(MarginType)), allowNull: false })
  margin_type!: string;

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false, defaultValue: 0 })
  margin_value!: number;

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false, defaultValue: 0 })
  margin_lot_value!: number;

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false, defaultValue: 0 })
  margin_amount_value!: number;

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: true })
  free_space!: number | null;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  down_line_client_limit!: number;

  @Column({ type: DataType.ENUM(...Object.values(ExchangeType)), allowNull: false })
  exchange!: ExchangeType;

  @Column({ type: DataType.BIGINT, allowNull: true })
  market_access_id!: number;

  @Column({ type: DataType.ENUM(...Object.values(LQVType)), allowNull: true, defaultValue: LQVType.LOT })
  lqv_type!: LQVType | null;

  @BelongsTo(() => ProUsers)
  user?: ProUsers;

  @HasMany(() => ProMarginLimits, { as: 'margin_limits', foreignKey: 'margin_details_id' })
  margin_limits!: ProMarginLimits[];

}
