import { Table, Column, Model, DataType, HasMany, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { SubPermission } from './sub_permission';

@Table({ tableName: 'permissions', timestamps: true })
export class Permissions extends Model<Permissions> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  name!: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  slug!: string;

  @HasMany(() => SubPermission, { as: 'sub_permission', foreignKey: 'permission_id' })
  sub_permission!: SubPermission[]

}
