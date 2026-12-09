import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
@Table({ tableName: 'user_activity_logs', timestamps: true })
export class UserActivityLog extends Model {

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT })
  user_id!: number;

  @Column({ type: DataType.STRING })
  activity!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  ip_address?: string;

  @Column({ type: DataType.STRING, allowNull: true })
  user_agent?: string;


  @BelongsTo(() => Users, { foreignKey: "user_id" })
  user!: Users;

}
