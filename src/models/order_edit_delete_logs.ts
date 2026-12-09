import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'order_edit_delete_logs', timestamps: true })
export class EditDeleteLogs extends Model<EditDeleteLogs> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  instrument_token!: string;

  @Column({ type: DataType.ENUM('DELETE', 'EDIT'), allowNull: true })
  type!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  script_name!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  lot!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  quantity!: number;

  @Column({ type: DataType.ENUM('BUY', 'SELL'), allowNull: false })
  order_type!: 'BUY' | 'SELL';

  @Column({ type: DataType.ENUM('MARKET', 'LIMIT'), allowNull: false })
  order_mode!: 'MARKET' | 'LIMIT';

  @Column({ type: DataType.DECIMAL(20,4), allowNull: false })
  price?: number;

  @Column({ type: DataType.ENUM('PRO', 'NORMAL'), allowNull: false, defaultValue: 'NORMAL' })
  mode!: string;

  @BelongsTo(() => Users, { as: 'user', foreignKey: 'user_id' })
  user!: Users;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

}