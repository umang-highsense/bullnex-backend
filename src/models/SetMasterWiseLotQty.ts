import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { Users } from './users';
import { Roles } from './role';
import { AddedScript } from './AddedScript';

@Table({ tableName: 'set_master_wise_lot_qty', timestamps: true })
export class SetMasterWiseLotQty extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: false })
  market_access_id!: number;

  @ForeignKey(() => AddedScript)
  @Column({ type: DataType.BIGINT, allowNull: false })
  script_id!: number;

  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT, allowNull: false })
  client_role_id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  master_id!: number;

  @Column({ type: DataType.ENUM('L', 'Q', 'V'), allowNull: false })
  lqv_type!: 'L' | 'Q' | 'V';

  @Column({ type: DataType.INTEGER, allowNull: false })
  max_order!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  position_limit!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  // @BelongsTo(() => MarketAccess)
  // market!: MarketAccess;

  // @BelongsTo(() => AddedScript)
  // script!: AddedScript;

  // @BelongsTo(() => Roles, { foreignKey: 'client_role_id', as: 'clientRole' })
  // clientRole!: Roles;

  // @BelongsTo(() => Users, { foreignKey: 'master_id', as: 'master' })
  // master!: Users;

  // @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  // creator!: Users;
}
