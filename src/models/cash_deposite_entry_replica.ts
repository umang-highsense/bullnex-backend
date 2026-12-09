import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'cash_and_deposit_entry_replica', timestamps: true })
export class CashDepositeEntryReplica extends Model<CashDepositeEntryReplica> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  broker_id!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue : false })
  replica!: boolean;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  date!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  payment_mode!: string;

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

  @BelongsTo(() => Users, { foreignKey: 'client_id', as: 'client' })
  client!: Users

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator!: Users

}