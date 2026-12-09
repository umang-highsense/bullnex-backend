import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { Users } from './users';
@Table({ tableName: 'tokentouse', timestamps: true })
export class TokenToUse extends Model<TokenToUse> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  instrument_token!: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  market_access_id!: MarketAccess;

  @Column({ type: DataType.BIGINT, allowNull: true })
  exchange_token!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  tradingsymbol!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  name!: string;

  @Column({ type: DataType.FLOAT, allowNull: true })
  last_price!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  expiry!: string;

  @Column({ type: DataType.FLOAT, allowNull: true })
  strike!: number;

  @Column({ type: DataType.FLOAT, allowNull: true })
  tick_size!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  lot_size!: number;

  // @Column({ type: DataType.INTEGER, allowNull: true })
  // custom_lot_size!: number;

  @Column({ type: DataType.STRING, allowNull: true })
  instrument_type!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  segment!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  exchange!: string;
  
  // @Column({ type: DataType.STRING, allowNull: false })
  // ip_address?: string;

  // @ForeignKey(() => Users)
  // @Column({ type: DataType.BIGINT, allowNull: false })
  // created_by!: number;

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator?: Users;

  @BelongsTo(() => MarketAccess, { as: 'market_access', foreignKey: 'market_access_id' })
  market_access!: MarketAccess[]

}
