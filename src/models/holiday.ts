import { Table, Column, Model, DataType, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'holiday', timestamps: true })
export class Holiday extends Model<Holiday> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  holiday!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_id!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  start_date!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  end_date!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address!: string;

  @Column({ type: DataType.BIGINT, allowNull: false })
  created_by!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  session!: string;

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  user?: Users;


}