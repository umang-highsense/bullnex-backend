import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'login_history', timestamps: true })
export class LoginHistory extends Model<LoginHistory> {

  @Column({ type: DataType.BIGINT, primaryKey: true, autoIncrement: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  login_type!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  device!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  device_type!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  version!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  user_agent!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address?: string;

  @BelongsTo(() => Users, { as: 'user', foreignKey: "user_id" })
  user!: Users;

}
