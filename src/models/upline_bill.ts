import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { Valan } from './valan';
import { UserWallet } from './user_wallet';

// ===== WALLET LEDGER TRANSACTIONS =====
@Table({ tableName: 'upline_bill', timestamps: true })
export class UplineBill extends Model<UplineBill> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  client_id!: number; // e.g., "TEST04-SARA"

  @Column({ type: DataType.DATE, allowNull: false })
  tr_date!: Date; // Transaction date

  @Column({ type: DataType.STRING(20), allowNull: false })
  book_name!: string; // e.g., "BILL"

  @Column({ type: DataType.BIGINT, allowNull: true })
  valan_id!: number; // Voucher ID (valan_id as bill_id)

  @Column({ type: DataType.STRING(20), allowNull: false })
  transaction_type!: string; // "BUY" or "SELL"

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks!: string; // Full remarks

  @Column({ type: DataType.TEXT, allowNull: true })
  remark_link!: string; // Full remarks

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  debit!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  credit!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  balance!: number; // Running balance after this transaction

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: true })
  client_pnl!: number; // Client P&L from remarks (e.g., -40.00)

  @Column({ type: DataType.DECIMAL(5, 2), allowNull: true, defaultValue: null })
  partnership_percent!: number; // Running balance after this transaction

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: true, defaultValue: null })
  partner_amount !: number; // Running balance after this transaction

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_link !: boolean;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

  @BelongsTo(() => Users, { foreignKey: 'client_id', as: 'client' })
  client?: Users;

  @BelongsTo(() => Valan, { foreignKey: 'valan_id', as: 'valan' })
  valan?: Valan;

  @BelongsTo(() => UserWallet, { foreignKey: 'user_id', as: 'user_wallet' })
  wallet?: UserWallet;

}
