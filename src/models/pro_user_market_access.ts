import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { ProUsers } from './pro_users';

@Table({ tableName: 'pro_user_market_access', timestamps: false })
export class ProUserMarketAccess extends Model<ProUserMarketAccess> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;
  
  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, primaryKey: true })
  user_id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, primaryKey: true })
  market_access_id!: number;

  // ===== Relations =====

  @BelongsTo(() => MarketAccess)
  marketAccess!: MarketAccess;

}