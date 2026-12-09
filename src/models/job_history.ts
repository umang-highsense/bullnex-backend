import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'job_history', timestamps: true })
export class JobHistory extends Model {
    
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.INTEGER, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  job_name!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  job_id!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  generated_order_id!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  instrument_token!: string;

  @Column({ type: DataType.ENUM('BUY', 'SELL'), allowNull: false })
  order_type!: 'BUY' | 'SELL';

  @Column({ type: DataType.ENUM('MARKET', 'LIMIT'), allowNull: false })
  order_mode!: 'MARKET' | 'LIMIT';

}
