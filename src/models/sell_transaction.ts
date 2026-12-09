import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { ScriptWiseBill } from './script_wise_bill';
import { Order } from './order';

@Table({ tableName: 'sell_transaction', timestamps: true })
export class SellTransaction extends Model<SellTransaction> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => ScriptWiseBill)
  @Column({ type: DataType.BIGINT, allowNull: false })
  script_wise_bill_id!: number;

  @ForeignKey(() => Order)
  @Column({ type: DataType.BIGINT, allowNull: false })
  order_id!: number;

  @Column({ type: DataType.STRING(10), allowNull: false, defaultValue: 'NRM' })
  transaction_type!: string;

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false })
  lot_size!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  quantity!: number;

  @Column({ type: DataType.DECIMAL(15, 2), allowNull: false })
  total_rate!: number;

  @Column({ type: DataType.DECIMAL(15, 2), allowNull: false })
  net_rate!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false })
  net_amount!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue : 0 })
  brokerage!: number;

  @Column({ type: DataType.ENUM('NORMAL', 'PRO'), allowNull: false })
  mode!: string;

  @Column({ type: DataType.DATE, allowNull: false })
  transaction_date!: Date;

  // ===== Relations =====

  @BelongsTo(() => ScriptWiseBill, { foreignKey: 'script_wise_bill_id', as: 'scriptWiseBill' })
  scriptWiseBill?: SellTransaction;

}