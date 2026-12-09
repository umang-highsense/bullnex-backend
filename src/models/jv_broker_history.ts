import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'jv_broker_history', timestamps: true })
export class JvBrokerHistory extends Model<JvBrokerHistory> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  amount!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  remark!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  @BelongsTo(() => Users, { foreignKey: 'broker_id', as: 'broker' })
  broker!: Users

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator!: Users

}