import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'valan', timestamps: true })
export class Valan extends Model<Valan> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  name!: string;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  start_date!: string;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  end_date!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by?: number;

  @Column({ type: DataType.DATE, allowNull: true, defaultValue: null })
  generated_time?: boolean;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  is_generated?: boolean;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator?: Users;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market?: MarketAccess;

}
