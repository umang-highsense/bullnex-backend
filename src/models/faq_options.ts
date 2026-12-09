import { Table, Column, Model, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Faq } from './faq';

@Table({ tableName: 'faq_options', timestamps: true, })
export class FaqOption extends Model<FaqOption> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => Faq)
    @Column({ type: DataType.BIGINT, allowNull: false })
    faq_id!: number;

    @Column({ type: DataType.TEXT, allowNull: false })
    option!: string;

    @Column({ type: DataType.TEXT, allowNull: false })
    slug!: string;

    // ===== Relations =====
    @BelongsTo(() => Faq, { foreignKey: 'faq_id', as: 'faq' })
    faq?: Faq;

}