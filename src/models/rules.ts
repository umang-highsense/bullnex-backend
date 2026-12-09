import { Table, Column, Model, DataType, BelongsToMany, ForeignKey, HasMany, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'rules', timestamps: true })
export class Rules extends Model<Rules> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.TEXT, allowNull: false })
  description!: string;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by?: number;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator?: Users;

}
