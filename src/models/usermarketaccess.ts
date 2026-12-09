import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';
@Table({ tableName: 'user_market_access', timestamps: false })
export class UserMarketAccess extends Model<UserMarketAccess> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;
  
  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, primaryKey: true })
  user_id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, primaryKey: true })
  market_access_id!: number;

  // ===== Relations =====

  @BelongsTo(() => MarketAccess)
  marketAccess!: MarketAccess;

}