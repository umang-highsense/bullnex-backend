import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'user_bank_details', timestamps: true })
export class UserBankDetails extends Model<UserBankDetails> {

    @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    user_id!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    bank_name!: string;

    @Column({ type: DataType.BIGINT, allowNull: false })
    acount_number!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    ifsc_code!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    account_holder_name!: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    is_default_account!: boolean;

    @BelongsTo(() => Users, { as: 'user', foreignKey: 'user_id' })
    user!: Users;

}