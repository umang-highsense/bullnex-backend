import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { Permissions } from './permissions';

@Table({ tableName: 'sub_permission', timestamps: true })
export class SubPermission extends Model<SubPermission> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Permissions)
    @Column({ type: DataType.BIGINT, allowNull: false })
    permission_id!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    slug!: string;

    @BelongsTo(() => Permissions, { foreignKey: 'permission_id', as: 'parent' })
    permission!: Permissions;

}
