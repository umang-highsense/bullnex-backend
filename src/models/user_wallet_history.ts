import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'user_wallet_history', timestamps: true })
export class UserWalletHistory extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.DECIMAL(15, 2), allowNull: false, defaultValue: 0 })
  amount!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  transaction_type!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  description!: string;

  @Column({ type: DataType.ENUM('NORMAL', 'PRO'), allowNull: false, defaultValue: 'NORMAL' })
  user_mode!: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  is_brokerage!: boolean;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

}