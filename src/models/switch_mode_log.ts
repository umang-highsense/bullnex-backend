import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'switch_mode_log', timestamps: true })
export class SwitchModeLog extends Model<SwitchModeLog> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.ENUM('PRO', 'NORMAL'), allowNull: false })
  switch_from!: string;

  @Column({ type: DataType.ENUM('PRO', 'NORMAL'), allowNull: false })
  switch_to!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user!: Users

}