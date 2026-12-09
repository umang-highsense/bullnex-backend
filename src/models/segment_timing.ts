import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { Users } from './users';

@Table({ tableName: 'segment_timing', timestamps: true, underscored: true })
export class SegmentTiming extends Model<SegmentTiming> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.TIME, allowNull: false })
  start_time!: Date;

  @Column({ type: DataType.TIME, allowNull: false })
  end_time!: Date;

  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  marketAccess!: MarketAccess;

  @BelongsTo(() => Users, { as: 'creator', foreignKey: 'created_by' })
  creator!: Users;

}
