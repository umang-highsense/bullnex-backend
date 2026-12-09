import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'manual_trading', timestamps: true })
export class ManualTrading extends Model<ManualTrading> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  order_id!: string;

  @Column({ type: DataType.ENUM('BUY', 'SELL', 'BF', 'CF'), allowNull: false })
  trade_type!: string;

  @Column({ type: DataType.ENUM('NORMAL', 'PRO'), allowNull: false })
  mode!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  script_name!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  trading_symbol!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  lot_size!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  quantity!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  price!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  brokerage!: boolean;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  start_date!: string;

  @Column({ type: DataType.TIME, allowNull: false })
  trade_time!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  @BelongsTo(() => Users, { as: 'client', foreignKey: 'client_id' })
  user!: Users;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

  @BelongsTo(() => Users, { as: 'creator', foreignKey: 'created_by' })
  creator!: Users;

}