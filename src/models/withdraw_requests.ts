import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { GlobalUpis } from './global_upis';
import { UserBankDetails } from './user_bank_details';

@Table({ tableName: 'withdraw_requests', timestamps: true })
export class WithdrawRequests extends Model<WithdrawRequests> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    user_id!: number;

    @Column({ type: DataType.BIGINT, allowNull: true })
    bank_id!: number;

    @Column({ type: DataType.STRING, allowNull: true })
    upi!: string;

    @Column({ type: DataType.ENUM('UPI', 'BANK'), allowNull: true })
    payment_method!: string;

    @Column({ type: DataType.DECIMAL(20, 2), allowNull: false })
    amount!: number;

    @Column({ type: DataType.DATEONLY, allowNull: false })
    date!: number;

    @Column({ type: DataType.STRING, allowNull: true })
    comment!: string;

    @Column({ type: DataType.ENUM('Pending', 'Success', 'Failed'), allowNull: false, defaultValue: 'Pending' })
    status!: 'Pending' | 'Success' | 'Failed';

    @BelongsTo(() => Users, { as: 'user', foreignKey: 'user_id' })
    user!: Users;

    @BelongsTo(() => UserBankDetails, { as: 'bank_detail', foreignKey: 'bank_id' })
    bank_details!: UserBankDetails;

}
