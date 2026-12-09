import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'global_upis', timestamps: true })
export class GlobalUpis extends Model<GlobalUpis> {

    @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    user_id!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    upi!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    file!: string

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue : true })
    is_active!: boolean

    @BelongsTo(() => Users, { as: 'creator', foreignKey: 'user_id' })
    user!: Users;
}
