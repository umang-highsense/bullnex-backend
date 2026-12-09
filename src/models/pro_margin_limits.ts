import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';
import { ProMarginDetails } from './pro_margin_details';

@Table({ tableName: 'pro_margin_limits', timestamps: true })
export class ProMarginLimits extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true, })
  id!: number;

  @ForeignKey(() => ProMarginDetails)
  @Column({ type: DataType.BIGINT, allowNull: false })
  margin_details_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  select_script!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  specific_script_name!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  lqv_type!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  strike!: string;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  min_order!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  max_order!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false })
  position_limit!: number;

}