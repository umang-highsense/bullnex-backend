import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'all_tokens', timestamps: true })
export class AllToken extends Model<AllToken> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: true })
  instrument_token!: number;

  @ForeignKey(() => MarketAccess)
  @Column({ type: DataType.BIGINT, allowNull: false })
  market_access_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  exchange_token!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  tradingsymbol!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  name!: string;

  @Column({ type: DataType.FLOAT, allowNull: false })
  last_price!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  expiry!: string;

  @Column({ type: DataType.FLOAT, allowNull: false })
  strike!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  tick_size!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  lot_size!: number;

  @Column({ type: DataType.STRING, allowNull: false })
  instrument_type!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  segment!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  exchange!: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  is_approved!: boolean;

  @BelongsTo(() => MarketAccess, { as: 'market_access', foreignKey: 'market_access_id' })
  market_access!: MarketAccess[]

}
