import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';
import { Order } from './order';

@Table({ tableName: 'client_broker_details', timestamps: true })
export class ClientBrokerDetails extends Model<ClientBrokerDetails> {

  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Order)
  @Column({ type: DataType.BIGINT, allowNull: false })
  order_id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.ENUM('PRO', 'NORMAL'), allowNull: false })
  mode!: string;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  broker_id!: number;

}