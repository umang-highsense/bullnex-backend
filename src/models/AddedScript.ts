import { Table, Column, Model, DataType, CreatedAt, UpdatedAt, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';
import { UserMarketAccess } from './usermarketaccess';

@Table({ tableName: 'added_scripts', timestamps: true, underscored: true })
export class AddedScript extends Model<AddedScript> {

  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.INTEGER, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.ARRAY(DataType.DOUBLE(20, 2)), allowNull: true })
  instrument_tokens!: number[];

  @Column({ type: DataType.STRING, allowNull: false })
  market_access!: string;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.INTEGER, allowNull: false, comment: 'Numeric Exchange ID (1 = NSE, 2 = MCX, etc.)' })
  market_access_id!: number;

  // ===== Relations  =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', targetKey: 'id', as: 'user' })
  user!: Users;

  @BelongsTo(() => MarketAccess, { foreignKey: 'market_access_id', targetKey: 'id', as: 'marketAccess' })
  marketAccess!: MarketAccess;

}
