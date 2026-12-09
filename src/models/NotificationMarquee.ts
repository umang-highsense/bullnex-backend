import { Table, Column, Model, DataType, CreatedAt, UpdatedAt, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Roles } from './role';
import { Users } from './users';

export interface NotificationMarqueeAttribute {
  id?: number;
  account_type: number;
  type: 'Notification' | 'Marquee';
  title: string;
  message: string;
  mode: 'Normal' | 'Pro';
  start_date: Date;
  created_by?: number; 
  ip_address?: string;
  end_date: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

@Table({ tableName: 'notification_marquee', timestamps: true })
export class NotificationMarquee extends Model<NotificationMarquee, NotificationMarqueeAttribute> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.ARRAY(DataType.BIGINT), allowNull: false })
  account_type!: number;

  @Column({ type: DataType.ENUM('Notification', 'Marquee'), allowNull: false, defaultValue: 'Notification' })
  type!: 'Notification' | 'Marquee';

  // @Column({ type: DataType.STRING, allowNull: false})
  // select_mode!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  title!: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  message!: string;

  @Column({ type: DataType.ENUM('Normal', 'Pro'), allowNull: false, defaultValue: 'Normal' })
  mode!: 'Normal' | 'Pro';

  @Column({ type: DataType.DATE, allowNull: false })
  start_date!: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  end_date!: Date;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  created_by?: number;

  @BelongsTo(() => Users, { as: 'creator', foreignKey: 'created_by' })
  creator?: Users;

  @Column({ type: DataType.STRING, allowNull: true })
  ip_address?: string;

}
