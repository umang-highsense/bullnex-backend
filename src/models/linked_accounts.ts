import { Table, Column, Model, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Users } from './users';

@Table({ tableName: 'linked_accounts', timestamps: true })
export class LinkedAccounts extends Model<LinkedAccounts> {

  @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
  id!: number;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  user_id!: string;

  @ForeignKey(() => Users)
  @Column({ type: DataType.BIGINT, allowNull: false })
  linked_account_id!: number;

  @BelongsTo(() => Users, { foreignKey: 'user_id', as: 'user' })
  user?: Users;

  @BelongsTo(() => Users, { foreignKey: 'linked_account_id', as: 'linked_user' })
  linked_user?: Users;

}