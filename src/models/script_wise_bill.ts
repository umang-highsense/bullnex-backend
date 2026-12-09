import { Table, Column, Model, DataType, ForeignKey, HasMany, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { BuyTransaction } from './buy_transaction';
import { SellTransaction } from './sell_transaction';
import { Valan } from './valan';

// ===== Script Wise Bill Model =====
@Table({ tableName: 'script_wise_bill', timestamps: true })
export class ScriptWiseBill extends Model<ScriptWiseBill> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => Valan)
  @Column({ type: DataType.BIGINT, allowNull: false })
  valan_id!: number;

  @Column({ type: DataType.STRING(100), allowNull: false })
  script_name!: string;

  @Column({ type: DataType.DECIMAL(10, 2), defaultValue: 0 })
  total_buy_lots!: number;

  @Column({ type: DataType.DECIMAL(15, 2), defaultValue: 0 })
  total_buy_rate!: number;

  @Column({ type: DataType.DECIMAL(15, 2), defaultValue: 0 })
  total_buy_net_rate!: number;

  @Column({ type: DataType.DECIMAL(20, 2), defaultValue: 0 })
  total_buy_amount!: number;

  @Column({ type: DataType.DECIMAL(10, 2), defaultValue: 0 })
  total_sell_lots!: number;

  @Column({ type: DataType.DECIMAL(15, 2), defaultValue: 0 })
  total_sell_rate!: number;

  @Column({ type: DataType.DECIMAL(15, 2), defaultValue: 0 })
  total_sell_net_rate!: number;

  @Column({ type: DataType.DECIMAL(20, 2), defaultValue: 0 })
  total_sell_amount!: number;

  @Column({ type: DataType.DECIMAL(20, 2), defaultValue: 0 })
  profit_loss!: number;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

  @HasMany(() => BuyTransaction, { foreignKey: 'script_wise_bill_id', as: 'buyTransactions' })
  buyTransactions?: BuyTransaction[];

  @HasMany(() => SellTransaction, { foreignKey: 'script_wise_bill_id', as: 'sellTransactions' })
  sellTransactions?: SellTransaction[];
}