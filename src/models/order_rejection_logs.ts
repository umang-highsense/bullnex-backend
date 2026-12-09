import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'order_rejection_logs', timestamps: true })
export class OrderRejectionLogs extends Model<OrderRejectionLogs> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  order_created_by!: number;

  @Column({ type: DataType.STRING(255), allowNull: true })
  symbol!: string;

  @Column({ type: DataType.BIGINT, allowNull: true })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  script_name!: string;

  @Column({ type: DataType.ENUM('MARKET', 'LIMIT'), allowNull: false })
  order_mode!: string;

  @Column({ type: DataType.ENUM('BUY', 'SELL'), allowNull: false })
  order_type!: string;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false })
  lot!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false })
  quantity!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: true })
  price!: number;

  @Column({ type: DataType.STRING(255), allowNull: false })
  message!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  device!: string;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'client_id', as: 'client' })
  client?: Users[];

  @BelongsTo(() => Users, { foreignKey: 'order_created_by', as: 'creator' })
  creator?: Users[];

  @BelongsTo(() => MarketAccess, { foreignKey: 'market_id', as: 'market' })
  market?: MarketAccess[];

}
