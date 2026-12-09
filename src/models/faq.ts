import { Table, Column, Model, DataType, CreatedAt, UpdatedAt, HasMany } from 'sequelize-typescript';
import { FaqOption } from './faq_options';

@Table({ tableName: 'faqs', timestamps: true })
export class Faq extends Model<Faq> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @Column({ type: DataType.STRING(255), allowNull: false })
  title!: string;

  @Column({ type: DataType.STRING(255), allowNull: false, unique: true })
  slug!: string;

  // ===== Relations =====
  @HasMany(() => FaqOption, { foreignKey: 'faq_id', as: 'options' })
  options?: FaqOption[];

}
