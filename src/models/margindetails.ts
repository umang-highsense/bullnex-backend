import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { Users } from './users';
import { ExchangeType, MarginType } from './brokeragedetails';
import { MarginLimits } from './margin_limits';
import { MarketAccess } from './marketaccess';
import { PositionReport } from './PositionReport';
import { Order } from './order';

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

@Table({ tableName: 'margin_details', timestamps: true, indexes: [{ unique: true, name: 'margin_details_user_exchange_script_unique', fields: ['user_id', 'exchange'] }] })
export class MarginDetails extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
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

  @Column({ type: DataType.ENUM(...Object.values(LQVType)), allowNull: true })
  lqv_type!: LQVType | null;

  @BelongsTo(() => Users)
  user?: Users;

  @HasMany(() => MarginLimits, { as: 'margin_limits', foreignKey: 'margin_details_id' })
  margin_limits!: MarginLimits[];

  @BelongsTo(() => MarketAccess, {as : 'market', foreignKey : 'market_access_id'})
  market?: MarketAccess;

  @HasMany(() => PositionReport, { as: 'position', foreignKey: 'user_id', sourceKey: 'user_id', constraints: false })
  position?: PositionReport[];

  @HasMany(() => Order, { as: 'orders', foreignKey: 'user_id', sourceKey: 'user_id', constraints: false })
  orders?: Order[];

}
