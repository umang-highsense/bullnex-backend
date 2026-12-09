import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';

export interface BrokerDetailsAttributes {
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

@Table({ tableName: 'broker_details', timestamps: true, underscored: true, indexes: [{ unique: true, fields: ['user_id', 'broker_id'] }] })
export class BrokerDetails extends Model<BrokerDetailsAttributes> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  broker_id!: number;

  @Column({ type: DataType.DECIMAL(5, 2), allowNull: false, comment: 'Partnership in percent (0–70)', validate: { min: 0, max: 70 }, get: getBrokerPartnership, set: setBrokerPartnership })
  broker_partnership!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true, comment: 'true = active, false = inactive' })
  is_active!: boolean;

  // ===== Relations  =====

  @BelongsTo(() => Users, { foreignKey: 'broker_id', targetKey: 'id', as: 'user' })
  user?: Users;


  // @BelongsTo(() => Users, { foreignKey: 'broker_id', targetKey: 'id', as: 'broker' })
  // broker?: Users;

}
