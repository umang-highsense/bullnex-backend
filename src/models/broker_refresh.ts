import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';
import { Valan } from './valan';

@Table({ tableName: 'broker_refresh', timestamps: true })
export class BrokerRefresh extends Model<BrokerRefresh> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  valan_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: 0 })
  refresh_count!: number;

  @Column({ type: DataType.DATE, allowNull: true })
  last_update!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.ENUM('NORMAL', 'PRO'), allowNull: false })
  mode!: string;
  
  @BelongsTo(() => Users, { as: 'client', foreignKey: 'client_id' })
  client!: Users;

  @BelongsTo(() => Users, { as: 'broker', foreignKey: 'broker_id' })
  broker!: Users;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

  @BelongsTo(() => Valan, { as: 'valan', foreignKey: 'valan_id' })
  valan!: Valan;

  @BelongsTo(() => Users, { as: 'creator', foreignKey: 'created_by' })
  creator!: Users;

}
