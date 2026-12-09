import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { UserBrokerDetails } from './UserBrokerDetails';
import { Users } from './users';

@Table({ tableName: 'broker_script_details', timestamps: true, underscored: true })
export class BrokerScriptDetails extends Model<BrokerScriptDetails> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => UserBrokerDetails)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_broker_details_id!: number;

  @ForeignKey(() => Users)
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

  @BelongsTo(() => UserBrokerDetails, { foreignKey: 'user_broker_details_id', targetKey: 'id', as: 'user_broker' })
  user_broker?: UserBrokerDetails;

  @BelongsTo(() => Users, { foreignKey: 'broker_id', targetKey: 'id', as: 'broker' })
  broker?: Users;

}
