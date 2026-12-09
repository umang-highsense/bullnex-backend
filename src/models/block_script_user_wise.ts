import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Users } from './users';
import { MarketAccess } from './marketaccess';

@Table({ tableName: 'block_script_user_wise', timestamps: true })
export class BlockScriptUserWise extends Model<BlockScriptUserWise> {

    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    id!: number;

    @ForeignKey(() => MarketAccess)
    @Column({ type: DataType.BIGINT, allowNull: false })
    market_id!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    script_name!: string;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    master_id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: true })
    client_id!: number;

    @ForeignKey(() => Users)
    @Column({ type: DataType.BIGINT, allowNull: false })
    created_by!: number;

    @BelongsTo(() => MarketAccess, { as: 'market', foreignKey: 'market_id' })
    market!: MarketAccess;

    @BelongsTo(() => Users, { as: 'master', foreignKey: 'master_id' })
    master!: Users;

    @BelongsTo(() => Users, { as: 'client', foreignKey: 'client_id' })
    client!: Users;

    @BelongsTo(() => Users, { as: 'creator', foreignKey: 'created_by' })
    creator!: Users;

}