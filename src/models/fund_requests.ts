import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { GlobalUpis } from './global_upis';

@Table({ tableName: 'fund_requests', timestamps: true })
export class FundRequests extends Model<FundRequests> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    user_id!: number;

    @ForeignKey(() => GlobalUpis)
    @Column({ type: DataType.BIGINT, allowNull: false })
    upi_id!: number;

    @Column({ type: DataType.DECIMAL(20, 2), allowNull: false })
    amount!: number;

    @Column({ type: DataType.DECIMAL(20, 2), allowNull: true })
    approved_amount!: number;

    @Column({ type: DataType.STRING, allowNull: true })
    req_ref_no!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    file!: string;

    @Column({ type: DataType.DATEONLY, allowNull: false })
    date!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    comment!: string;

    @Column({ type: DataType.ENUM('Pending', 'Success', 'Failed'), allowNull: false, defaultValue: 'Pending' })
    status!: 'Pending' | 'Success' | 'Failed';

    @BelongsTo(() => Users, { as: 'user', foreignKey: 'user_id' })
    user!: Users;
}
