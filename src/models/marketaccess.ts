import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript';
import { UserMarketAccess } from './usermarketaccess';
import { MarketTiming } from './MarketTiming';

export interface IMarketAccessAttributes {
  id: number;
  name: string;
  description: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IMarketAccessCreationAttributes extends Omit<IMarketAccessAttributes, 'id' | 'createdAt' | 'updatedAt'> { }
@Table({ tableName: 'market_access', timestamps: true, underscored: true, paranoid: false })
export class MarketAccess extends Model<IMarketAccessAttributes, IMarketAccessCreationAttributes> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING(50), allowNull: false, validate: { notEmpty: true } })
  name!: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description!: string | null;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  is_block!: boolean;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_open_for_watchlist!: boolean;

  @HasMany(() => MarketTiming)
  market_timing!: MarketTiming[];

  @HasMany(() => UserMarketAccess)
  userMarketAccesses!: UserMarketAccess[];

}
