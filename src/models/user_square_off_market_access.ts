import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'user_square_off_market_access', timestamps: true })
export class UserSquareOffMarketAccess extends Model<UserSquareOffMarketAccess> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_access_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_setting_id!: number;

  @HasMany(() => MarketAccess, { as : 'market_access', foreignKey: 'market_access_id' })
  marketAccess?: MarketAccess[];

}