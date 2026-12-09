import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';
@Table({ tableName: 'user_wallet', timestamps: true })
export class UserWallet extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  balance!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  blocked_margin!: number; // Total margin currently blocked for open positions

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

}