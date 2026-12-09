import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { ProUsers } from './pro_users';
import { ProUserBrokerDetails } from './pro_user_broker_details';

@Table({ tableName: 'pro_broker_script_details', timestamps: true, underscored: true })
export class ProBrokerScriptDetails extends Model<ProBrokerScriptDetails> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => ProUserBrokerDetails)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_broker_details_id!: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  selected_script!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  specific_script_name!: string;

  @Column({ type: DataType.FLOAT, allowNull: false })
  delivery_comm!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  intraday_comm!: number;

  // ===== Relations =====

  @BelongsTo(() => ProUserBrokerDetails, { foreignKey: 'user_broker_details_id', targetKey: 'id', as: 'user_broker' })
  user_broker?: ProUserBrokerDetails;

  @BelongsTo(() => ProUsers, { foreignKey: 'broker_id', targetKey: 'id', as: 'broker' })
  broker?: ProUsers;

}
