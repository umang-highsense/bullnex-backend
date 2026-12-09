import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'jv_history', timestamps: true })
export class JvHistory extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  from_account_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  to_account_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  date!: string;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: true })
  amount!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  remark!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  type!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  @BelongsTo(() => Users, { foreignKey: 'from_account_id', as: 'from_user' })
  from_user!: Users

  @BelongsTo(() => Users, { foreignKey: 'to_account_id', as: 'to_user' })
  to_user!: Users

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator!: Users

}