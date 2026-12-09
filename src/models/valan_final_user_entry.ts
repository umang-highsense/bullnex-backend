import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';
import { Valan } from './valan';

@Table({ tableName: 'valan_final_user_entry', timestamps: true })
export class ValanFinalUserEntry extends Model<ValanFinalUserEntry> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @ForeignKey(() => Valan)
  @Column({ type: DataType.BIGINT, allowNull: false })
  valan_id!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  amount!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  pro_amount!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: false, defaultValue: 0 })
  normal_amount!: number;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

  @BelongsTo(() => Valan, { foreignKey: 'valan_id', as: 'valan' })
  valan?: Valan;

}