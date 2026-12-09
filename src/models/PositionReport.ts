import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';
import { TokenToUse } from './TokenToUse';

@Table({ tableName: 'position_report', timestamps: true })
export class PositionReport extends Model {

  @Column({ type: DataType.BIGINT, primaryKey: true, autoIncrement: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  client_name!: string;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  starting_wallet_balance!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  segment!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  instrument_token!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  script_name!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  symbol!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  lot_size!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  total_lot!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  available_lot!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  total_quantity!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  available_quantity!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  buy_average!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  sell_average!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  buy_amount!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  sell_amount!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  buy_quantity!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  sell_quantity!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  expiry!: string;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  profit!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  loss!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  bea!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  mtm!: number;

  @Column({ type: DataType.ENUM('OPEN', 'CLOSED'), allowNull: false })
  status!: 'OPEN' | 'CLOSED';

  @Column({ type: DataType.ENUM('BF', 'CF'), allowNull: true })
  order_status!: 'BF' | 'CF';

  @Column({ type: DataType.DATEONLY, allowNull: true })
  close_date!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  ip_address!: string;

  @Column({ type: DataType.ENUM('NORMAL', 'PRO'), allowNull: true })
  mode!: string;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  converted_rate!: number;

  @Column({ type: DataType.ENUM('LONG', 'SHORT'), allowNull: false })
  position_type!: string;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  blocked_margin!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  margin_status!: string;

  @BelongsTo(() => Users, { as: 'user', foreignKey: 'user_id' })
  user!: Users;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

  @BelongsTo(() => TokenToUse, { as: 'script', foreignKey: 'instrument_token', targetKey: 'instrument_token', constraints: false })
  script!: TokenToUse;

}
