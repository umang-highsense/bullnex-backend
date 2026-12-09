import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { BrokerageDetails } from './brokeragedetails';

export interface GlobalScriptAttributes {
  selected_script: string;
  specific_script_name: string;
  delivery_comm: string;
  intraday_comm: string;
  brokerage_detail_id: number;
}

@Table({ tableName: 'global_script', timestamps: true, underscored: true })
export class GlobalScript extends Model<GlobalScript, GlobalScriptAttributes> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => BrokerageDetails)
  @Column({ type: DataType.BIGINT, allowNull: false })
  brokerage_detail_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  selected_script!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  specific_script_name!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  delivery_comm!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  intraday_comm!: string;

  @BelongsTo(() => BrokerageDetails)
  brokerage_detail?: BrokerageDetails;

}
