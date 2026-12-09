import { Table, Column, Model, DataType, CreatedAt, UpdatedAt } from 'sequelize-typescript';

@Table({ tableName: 'feedback_reasons', timestamps: true })
export class FeedbackReason extends Model<FeedbackReason> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING(255), allowNull: false })
  reason!: string;

  @Column({ type: DataType.STRING(255), allowNull: false, unique: true })
  slug!: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description?: string;

}