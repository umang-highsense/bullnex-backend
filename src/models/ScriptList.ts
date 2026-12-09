import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'script_list', timestamps: true })
export class ScriptList extends Model<ScriptList> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => MarketAccess)
    @Column({ type: DataType.BIGINT, allowNull: false })
    market_access_id!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    name!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    segment!: string;

    @Column({ type: DataType.INTEGER, allowNull: false })
    lot_size!: number;

    @Column({ type: DataType.DATE, allowNull: false })
    end_date!: string;  

    @Column({ type: DataType.STRING, allowNull: false })
    expiry!: string;  

    @Column({ type: DataType.STRING, allowNull: false })
    ip_address?: string;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    created_by!: number;

    @BelongsTo(() => Users, { foreignKey: 'created_by', as: 'creator' })
    creator?: Users;

    @BelongsTo(() => MarketAccess, { as: 'market_access', foreignKey: 'market_access_id' })
    market_access!: MarketAccess[]

}