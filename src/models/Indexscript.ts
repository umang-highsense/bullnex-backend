import { Table, Column, Model, DataType, CreatedAt, UpdatedAt } from 'sequelize-typescript';

@Table({ tableName: 'index_scripts', timestamps: true })
export class IndexScript extends Model<IndexScript> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.INTEGER, allowNull: false, comment: 'Numeric Exchange ID (1 = NSE, 2 = MCX, etc.)' })
  index_id!: number;

  @Column({ type: DataType.STRING, allowNull: false, comment: 'Script name like NIFTY, BANKNIFTY, etc.' })
  script_name!: string;

}
