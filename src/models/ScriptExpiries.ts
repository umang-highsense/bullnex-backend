import { Table, Column, Model, DataType, BelongsTo, ForeignKey, HasOne } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { Users } from './users';
import { TokenToUse } from './TokenToUse';


@Table({ tableName: 'scripts_expiries', timestamps: true })
export class ScriptExpiries extends Model<ScriptExpiries> {

  @Column({
    type: DataType.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  })
  id!: number;

  @Column({
    type: DataType.BIGINT,
    allowNull: true,
  })
  market_access_id!: MarketAccess;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  script_name!: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  segment!: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  expiry!: string;


  @Column({ type: DataType.DATEONLY, allowNull: true })
  start_date!: Date;

  @Column({ type: DataType.DATEONLY, allowNull: true })
  end_date!: Date;

  @Column({ type: DataType.STRING, allowNull: false })
  ip_address?: string;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  created_by!: number;

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator?: Users;

  @BelongsTo(() => MarketAccess, { as: 'market_access', foreignKey: 'market_access_id' })
  market_access!: MarketAccess[]

}
