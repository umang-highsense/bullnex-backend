import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'jv_broker_client_history', timestamps: true })
export class JvBrokerClientHistory extends Model<JvBrokerClientHistory> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  jv_broker_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: true })
  amount!: number;

  @BelongsTo(() => Users, { foreignKey: 'client_id', as: 'client' })
  client!: Users

}