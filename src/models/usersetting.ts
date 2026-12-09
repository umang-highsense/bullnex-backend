import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Users } from './users';
import { UserSquareOffMarketAccess } from './user_square_off_market_access';

@Table({ tableName: 'user_settings', timestamps: true })
export class UserSetting extends Model<UserSetting> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.BOOLEAN })
  order_between_high_low!: boolean;

  @Column({ type: DataType.BOOLEAN })
  intraday_auto_square_up!: boolean;

  @Column({ type: DataType.BOOLEAN })
  m2m_linked_with_ledger!: boolean;

  @Column({ type: DataType.BOOLEAN })
  only_position_squareoff!: boolean;

  @Column({ type: DataType.BOOLEAN })
  band_script_allow!: boolean;

  @Column({ type: DataType.BOOLEAN })
  new_expiry_not_work!: boolean;

  @Column({ type: DataType.BOOLEAN })
  rollover_when_account_stuere_mode!: boolean;

  @Column({ type: DataType.BOOLEAN })
  btst_stbt_enable!: boolean;

  @Column({ type: DataType.BOOLEAN })
  apply_auto_square!: boolean;

  @Column({ type: DataType.INTEGER })
  order_limit_min!: number;

  @Column({ type: DataType.INTEGER })
  order_limit_max!: number;

  @Column({ type: DataType.INTEGER })
  alert_percentage!: number;

  @Column({ type: DataType.INTEGER })
  beep_on_alert_percentage!: number;

  @Column({ type: DataType.DECIMAL(15, 2) })
  m2m_loss!: number;

  @Column({ type: DataType.DECIMAL(15, 2) })
  m2m_profit!: number;

  @Column({ type: DataType.STRING })
  expiry_date_time!: string;

  @Column({ type: DataType.STRING })
  today_square_time!: string;

  @Column({ type: DataType.STRING })
  tomorrow_square_time!: string;

  @Column({ type: DataType.STRING })
  trade_square_time!: string;

  @Column({ type: DataType.JSON, allowNull: false, defaultValue: [] })
  market_access!: string[];

  @Column({ type: DataType.DECIMAL(15, 2), allowNull: false, defaultValue: 0 })
  segment_main_margin!: number;

  // ===== Relations =====

  @BelongsTo(() => Users, { foreignKey: 'user_id' })
  user?: Users;


}
