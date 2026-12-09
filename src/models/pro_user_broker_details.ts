import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { ProUsers } from './pro_users';
import { ProBrokerageDetails } from './pro_brokerage_details';
import { ProBrokerScriptDetails } from './pro_broker_script_details';

@Table({ tableName: 'pro_user_broker_details', timestamps: true, underscored: true })
export class ProUserBrokerDetails extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => ProBrokerageDetails)
  @Column({ type: DataType.BIGINT, allowNull: false })
  brokerage_detail_id!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  delivery_comm!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  intraday_comm!: number;

  // ===== Relations =====

  // @BelongsTo(() => BrokerDetails, { foreignKey: 'broker_id', targetKey : 'broker_id' })
  // broker?: BrokerDetails;

  @BelongsTo(() => ProUsers)
  user?: ProUsers;

  @BelongsTo(() => ProBrokerageDetails, { foreignKey: 'brokerage_detail_id', as: 'brokerageDetails' })
  brokerage_detail?: ProBrokerageDetails;

  @HasMany(() => ProBrokerScriptDetails, { as: 'script' })
  scripts?: ProBrokerScriptDetails[];

}