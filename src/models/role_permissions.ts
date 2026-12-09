import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Roles } from './role';
import { Permissions } from './permissions';
@Table({ tableName: 'role_permissions', timestamps: false })
export class RolePermissions extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT })
  role_id!: number;

  @ForeignKey(() => Permissions)
  @Column({ type: DataType.BIGINT })
  permission_id!: number;

  @BelongsTo(() => Permissions, { as: 'permission' ,foreignKey: 'permission_id' })
  permission!: Permissions;

  @BelongsTo(() => Roles, { as: 'role',foreignKey: 'role_id' })
  role!: Roles;

}
