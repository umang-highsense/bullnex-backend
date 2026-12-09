import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'app_guides', timestamps: true })
export class AppGuide extends Model {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING(255), allowNull: false })
  title!: string;

  @Column({ type: DataType.STRING(255), allowNull: false })
  url!: string;

  @Column({ type: DataType.STRING(255), allowNull: false })
  slug!: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  file?: string;

}