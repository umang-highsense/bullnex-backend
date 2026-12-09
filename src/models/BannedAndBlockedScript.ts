import { Table, Column, Model, DataType, ForeignKey } from 'sequelize-typescript';

@Table({ tableName: 'banned_and_blocked_script', timestamps: true })
export class BannedAndBlockedScript extends Model<BannedAndBlockedScript> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    script_name!: string;

    @Column({ type: DataType.STRING })
    block_by!: string;
    
}