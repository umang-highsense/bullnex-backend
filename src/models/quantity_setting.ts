import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'quantity_setting', timestamps: true })
export class QuantitySetting extends Model<QuantitySetting> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING(255), allowNull: false })
  script_name!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  min_quantity!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  max_quantity!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  limit!: number;

  // ===== Relations =====

  @BelongsTo(() => MarketAccess, { foreignKey: 'market_id', as: 'market' })
  market?: MarketAccess;

}
