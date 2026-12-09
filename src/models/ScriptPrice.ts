import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'script_price', timestamps: true })
export class ScriptPrice extends Model<ScriptPrice> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: true })
  market_access_id!: MarketAccess;

  @Column({ type: DataType.STRING, allowNull: true })
  script_name!: string;

  @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0.00 })
  price!: number;

  @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: 0 })
  percentage!: number;

  @BelongsTo(() => MarketAccess, { as: 'market_access', foreignKey: 'market_access_id' })
  market_access!: MarketAccess[]

}
