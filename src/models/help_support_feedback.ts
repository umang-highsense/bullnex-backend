import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';
import { FeedbackReason } from './feedback_reason';

export enum FeedbackStatus {
    PENDING = 'pending',
    IN_PROGRESS = 'in_progress',
    RESOLVED = 'resolved',
    CLOSED = 'closed'
}

@Table({ tableName: 'help_support_feedbacks', timestamps: true })
export class HelpSupportFeedback extends Model {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    user_id!: number;

    @ForeignKey(() => FeedbackReason)
    @Column({ type: DataType.BIGINT, allowNull: false })
    reason_id!: number;

    @Column({ type: DataType.TEXT, allowNull: false })
    message!: string;

    @Column({ type: DataType.ENUM(...Object.values(FeedbackStatus)), allowNull: false, defaultValue: FeedbackStatus.PENDING })
    status!: FeedbackStatus;

    @Column({ type: DataType.TEXT, allowNull: true })
    admin_response?: string;

    // ===== Relations =====

    @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
    user?: Users;

    @BelongsTo(() => FeedbackReason, { foreignKey: 'reason_id', as: 'reason' })
    reason?: FeedbackReason;

}