import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Roles } from './role';
import { Permissions } from './permissions';

@Table({ tableName: 'role_sub_permissions', timestamps: false })
export class RoleSubPermissions extends Model<RoleSubPermissions> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;
  
  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT })
  role_id!: number;

  @ForeignKey(() => Permissions)
  @Column({ type: DataType.BIGINT })
  sub_permission_id!: number;

}
