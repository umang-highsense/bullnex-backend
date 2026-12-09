import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { Users } from './users';
import { BrokerageDetails } from './brokeragedetails';
import { BrokerScriptDetails } from './BrokerScriptDetails';
import { BrokerDetails } from './brokerdetails';
@Table({ tableName: 'user_broker_details', timestamps: true, underscored: true })
export class UserBrokerDetails extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => BrokerageDetails)
  @Column({ type: DataType.BIGINT, allowNull: false })
  brokerage_detail_id!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  delivery_comm!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  intraday_comm!: number;

  // ===== Relations =====

  // @BelongsTo(() => BrokerDetails, { foreignKey: 'broker_id', targetKey : 'broker_id' })
  // broker?: BrokerDetails;

  @BelongsTo(() => Users)
  user?: Users;

  @BelongsTo(() => BrokerageDetails, { foreignKey: 'brokerage_detail_id', as: 'brokerageDetails' })
  brokerage_detail?: BrokerageDetails;

  @HasMany(() => BrokerScriptDetails, { as: 'script' })
  scripts?: BrokerScriptDetails[];

}