import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'manual_trade_job_history', timestamps: true })
export class ManualTradeJobHistory extends Model<ManualTradeJobHistory> {

  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.INTEGER, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  manual_trade_id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  job_name!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  job_id!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  generated_order_id!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  instrument_token!: string;

  @Column({ type: DataType.ENUM('BUY', 'SELL', 'BF', 'CF'), allowNull: false })
  order_type!: 'BUY' | 'SELL';

  @Column({ type: DataType.ENUM('LIMIT'), allowNull: false })
  order_mode!: 'LIMIT';

}
