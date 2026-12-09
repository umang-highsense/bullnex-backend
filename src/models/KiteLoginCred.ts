import { Table, Column, Model, DataType } from 'sequelize-typescript';
@Table({ tableName: 'kitelogincred', timestamps: true })
export class KiteLoginCred extends Model<KiteLoginCred> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  username!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  apikey!: string;

  @Column({ type: DataType.STRING, allowNull: false })
  accesstoken!: string;

}
