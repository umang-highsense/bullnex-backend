import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';
import { ClientBrokerDetails } from './client_broker_details';
import { TokenToUse } from './TokenToUse';
@Table({ tableName: 'orders', timestamps: true })
export class Order extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  order_id!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  instrument_token!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  script_name!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  lot_size!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  symbol!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  strike!: string;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0.00 })
  base_price!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0.00 })
  net_amount!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  price!: number;

  @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0.0 })
  net_price!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  lot!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  quantity!: number;

  @Column({ type: DataType.ENUM('BUY', 'SELL'), allowNull: false })
  order_type!: 'BUY' | 'SELL';

  @Column({ type: DataType.ENUM('MARKET', 'LIMIT'), allowNull: false })
  order_mode!: 'MARKET' | 'LIMIT';

  @Column({ type: DataType.ENUM('PENDING', 'EXECUTED', 'CANCEL'), defaultValue: 'PENDING' })
  status!: 'PENDING' | 'EXECUTED' | 'CANCEL';

  @Column({ type: DataType.ENUM('BF', 'CF'), allowNull: true, defaultValue: null })
  order_status!: 'BF' | 'CF';

  @Column({ type: DataType.STRING, allowNull: true })
  description!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  rejection_reason?: string;

  @Column({ type: DataType.FLOAT, allowNull: true })
  limit_price?: number;

  @Column({ type: DataType.STRING, allowNull: false, defaultValue: 'M' })
  stop_order_status?: string;

  @Column({ type: DataType.STRING, allowNull: true })
  execute_time?: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  device!: string;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  brokerage!: number;

  @Column({ type: DataType.ENUM('PRO', 'NORMAL'), allowNull: false, defaultValue: 'NORMAL' })
  mode!: string;

  @BelongsTo(() => Users, { as: 'user', foreignKey: 'user_id' })
  user!: Users;

  @BelongsTo(() => TokenToUse, { as: 'script', foreignKey: 'instrument_token', targetKey: 'instrument_token', constraints: false })
  script!: TokenToUse;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

  @HasMany(() => ClientBrokerDetails, { as: 'order_brokers', foreignKey: 'order_id' })
  order_brokers!: ClientBrokerDetails[];

}