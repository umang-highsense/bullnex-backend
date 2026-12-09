import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'user_edit_log', timestamps: true })
export class UserEditLog extends Model<UserEditLog> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.TEXT, allowNull: false })
  old_value!: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  new_value!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  updated_by!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.ENUM('PRO', 'NORMAL'), allowNull: false })
  mode!: string;

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'updated_user' })
  updated_user!: Users

  @BelongsTo(() => Users, { foreignKey: 'updated_by', as: 'updator' })
  updator!: Users

}