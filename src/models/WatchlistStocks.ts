import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'watchlist_stock', timestamps: true })
export class WatchlistStocks extends Model<WatchlistStocks> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.INTEGER, allowNull: false })
    user_id!: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    instrument_token!: number;

}