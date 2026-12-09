import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { ProUsers } from './pro_users';

@Table({ tableName: 'pro_added_scripts', timestamps: true, underscored: true })
export class ProAddedScript extends Model<ProAddedScript> {

  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => ProUsers)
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

  @BelongsTo(() => ProUsers, { foreignKey: 'user_id', targetKey: 'id', as: 'user' })
  user!: ProUsers;

  @BelongsTo(() => MarketAccess, { foreignKey: 'market_access_id', targetKey: 'id', as: 'marketAccess' })
  marketAccess!: MarketAccess;

}
