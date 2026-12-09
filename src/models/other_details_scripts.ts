import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'other_details_script', timestamps: true })
export class OtherDetailsScripts extends Model<OtherDetailsScripts> {

  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  market_access_id!: number;

  @Column({ type: DataType.ENUM('ALLOW', 'BLOCK'), allowNull: false })
  type!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  script_name!: string;

}