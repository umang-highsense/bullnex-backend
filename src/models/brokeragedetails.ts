import { Table, Column, Model, DataType, ForeignKey, HasMany } from 'sequelize-typescript';
import { Users } from './users';
import { GlobalScript } from './global_script';
import { UserBrokerDetails } from './UserBrokerDetails';

export enum ExchangeType {
  NSE = 'NSE',
  MCX = 'MCX',
  NOPT = 'NOPT',
  NCDS = 'NCDS',
  MOPT = 'MOPT',
  FOREX = 'FOREX',
  COMEX = 'COMEX',
  GLOBAL = 'GLOBAL'
}

export enum MarginType {
  LOT = 'LOT',
  AMOUNT = 'AMOUNT'
}

export enum ScriptType {
  ALL = 'ALL',
  SPECIFIC = 'SPECIFIC',
}

export enum MCXAccess {
  ALLOW = 'ALLOW',
  BLOCK = 'BLOCK',
}

export enum BrokerageType {
  PERCENT = 'PERCENT',
  LOT = 'LOT',
  FIX = 'FIX',
}

@Table({ tableName: 'brokerage_details', timestamps: true })
export class BrokerageDetails extends Model<BrokerageDetails> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.ENUM(...Object.values(ExchangeType)), allowNull: false })
  exchange!: ExchangeType;

  @Column({ type: DataType.ENUM(...Object.values(BrokerageType)), allowNull: true })
  brokerage_type!: BrokerageType | null;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  min_percentage_wise_brokerage!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  min_lot_wise_brokerage!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  min_fix_wise_brokerage!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  min_brokrage_type_percentage_wise!: number;

  @Column({ type: DataType.DOUBLE(20, 2), allowNull: false, defaultValue: 0 })
  min_mcx_lot_wise_brokerage!: number;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: true })
  delivery_comm!: number | null;

  @Column({ type: DataType.DECIMAL(20, 2), allowNull: true })
  intraday_comm!: number | null;

  @Column({ type: DataType.ENUM(...Object.values(MCXAccess)), allowNull: true })
  allow_mcx_scripts!: MCXAccess | null;

  @Column({ type: DataType.STRING, allowNull: true })
  specific_script_name!: string | null;

  // ===== Relations  =====
  
  @HasMany(() => GlobalScript, { as: 'global_script', foreignKey: 'brokerage_detail_id' })
  global_scripts?: GlobalScript[];

  @HasMany(() => UserBrokerDetails, { as: 'brokers', foreignKey: 'brokerage_detail_id' })
  user_brokers?: UserBrokerDetails[];

}
