import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';

export enum EntryType {
  RECEIVE = 'receive',
  PAYMENT = 'payment'
}

export enum CashMode {
  CASH = 'cash',
  DEPOSIT = 'deposit',
  SATTLEMENT = 'sattlement'
}

@Table({ tableName: 'user_ledger', timestamps: true })
export class UserLedger extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.DECIMAL(15, 2), allowNull: false })
  balance!: number;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

}
