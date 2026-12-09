import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'script_update_history', timestamps: true })
export class ScriptUpdateHistory extends Model<ScriptUpdateHistory> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  script_name!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  update_script_name!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  updated_by!: number;

  @BelongsTo(() => Users, { as: 'updator', foreignKey: 'updated_by' })
  updator!: Users;

  @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
  market!: MarketAccess;

}
