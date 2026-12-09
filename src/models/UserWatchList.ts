import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'user_watchlist', timestamps: true })
export class UserWatchList extends Model<UserWatchList> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.INTEGER, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  instrument_token!: number;

}
