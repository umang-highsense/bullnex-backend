import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { ProUsers } from './pro_users';

export interface ProBrokerDetailsAttributes {
  id?: number;
  user_id: number;
  broker_id: number;
  broker_partnership: number;
  is_active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// Set & Get Functions

function getBrokerPartnership(this: any) {
  const raw = this.getDataValue('broker_partnership');
  return raw === null ? null : parseFloat(raw);
}

function setBrokerPartnership(this: any, value: number) {
  this.setDataValue('broker_partnership', value.toString());
}

@Table({ tableName: 'pro_broker_details', timestamps: true, underscored: true, indexes: [{ unique: true, fields: ['user_id', 'broker_id'] }] })
export class ProBrokerDetails extends Model<ProBrokerDetailsAttributes> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => ProUsers)
  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @Column({ type: DataType.DECIMAL(5, 2), allowNull: false, comment: 'Partnership in percent (0–70)', validate: { min: 0, max: 70 }, get: getBrokerPartnership, set: setBrokerPartnership })
  broker_partnership!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true, comment: 'true = active, false = inactive' })
  is_active!: boolean;

  // ===== Relations  =====

  @BelongsTo(() => ProUsers, { foreignKey: 'broker_id', targetKey: 'id', as: 'user' })
  user?: ProUsers;


  // @BelongsTo(() => Users, { foreignKey: 'broker_id', targetKey: 'id', as: 'broker' })
  // broker?: Users;

}
