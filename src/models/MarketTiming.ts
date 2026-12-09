import { Table, Column, Model, DataType, CreatedAt, UpdatedAt, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';

export interface MarkettimingAttributes {
  id?: number;
  marketaccess_id: number;
  segment: string;
  start_time: Date;
  end_time: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

@Table({ tableName: 'market_timing', timestamps: true, underscored: true })
export class MarketTiming extends Model<MarketTiming, MarkettimingAttributes> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: false })
  marketaccess_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  segment!: string;

  @Column({ type: DataType.TIME, allowNull: false })
  start_time!: Date;

  @Column({ type: DataType.TIME, allowNull: false })
  end_time!: Date;

  @BelongsTo(() => MarketAccess)
  marketAccess!: MarketAccess;

}
