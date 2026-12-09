import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { Users } from './users';

@Table({ tableName: 'master_wise_lot', timestamps: true })
export class MasterWiseLot extends Model<MasterWiseLot> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  script_name!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  master_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.ENUM('VALUE', 'LOT', 'QTY'), allowNull: false })
  selected_type!: string;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  max_order!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  position_limit!: number;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

  @BelongsTo(() => Users, { as: 'master', foreignKey: 'master_id' })
  master!: Users;

  @BelongsTo(() => Users, { as: 'client', foreignKey: 'client_id' })
  client!: Users;

}