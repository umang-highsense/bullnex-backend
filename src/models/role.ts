import { Table, Column, Model, DataType, BelongsToMany, ForeignKey, HasMany, BelongsTo } from 'sequelize-typescript';
import { Permissions } from './permissions';
import { RolePermissions } from './role_permissions';
import { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';
import { Users } from './users';
@Table({ tableName: 'roles', timestamps: true })
export class Roles extends Model<InferAttributes<Roles>, InferCreationAttributes<Roles>> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: CreationOptional<number>;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  role_name!: string;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  is_core!: boolean;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  default_account_limit!: number;

  @ForeignKey(() => Roles)
  @Column({ type: DataType.BIGINT, allowNull: true })
  parent_id!: number | null;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  created_by?: number;

  // ===== Relations =====

  @BelongsTo(() => Roles, { foreignKey: 'parent_id', as: 'parent' })
  parent?: Roles;

  @HasMany(() => Roles, { foreignKey: 'parent_id', as: 'children' })
  children?: Roles[];

  @BelongsToMany(() => Permissions, () => RolePermissions, 'role_id', 'permission_id')
  permissions!: Permissions[];

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator?: Users;

}
