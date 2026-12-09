import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { MarketAccess } from './marketaccess';
import { Users } from './users';

export enum ScriptStatus {
  DISAPPROVED = 1,
  APPROVED = 2,
  REMOVED = 3,
}
@Table({ tableName: 'all_scripts', timestamps: true })
export class AllScripts extends Model<AllScripts> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  market_access_id!: number;

  @Column({ type: DataType.STRING, allowNull: true, })
  script_name!: string;

  @Column({ type: DataType.STRING, allowNull: true, })
  segment!: string;

  @Column({ type: DataType.STRING, allowNull: true, })
  tradingsymbol!: string;

  @Column({ type: DataType.STRING, allowNull: true, })
  expiry!: string;

  @Column({ type: DataType.INTEGER, allowNull: true, })
  lot_size!: number;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: ScriptStatus.DISAPPROVED, validate: { isIn: [[1, 2, 3]], }, })
  script_status!: ScriptStatus;

  @Column({ type: DataType.STRING, allowNull: true })
  ip_address?: string;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: true })
  created_by!: number;

  @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
  creator?: Users;

  @BelongsTo(() => MarketAccess, { as: 'market_access', foreignKey: 'market_access_id' })
  market_access!: MarketAccess[]

}
