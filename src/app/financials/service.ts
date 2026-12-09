import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { UserWallet } from "../../models/user_wallet";
import { JvHistory } from "../../models/jv_history";
import { UserWalletHistory } from "../../models/user_wallet_history";
import { db } from "../../config/db";
import { CashMode, EntryType, UserLedger } from "../../models/user_ledger";
import { UserLedgerHistory } from "../../models/user_ledger_history";
import { CashDepositeEntry } from "../../models/cash_deposite_entry";
import { CashDepositeEntryReplica } from "../../models/cash_deposite_entry_replica";
import db_config from "../../config";
import { Op } from 'sequelize';
import { ClientBrokerDetails } from "../../models/client_broker_details";
import { JvBrokerHistory } from "../../models/jv_broker_history";
import { JvBrokerClientHistory } from "../../models/jv_broker_client_history";

class JvService {

    async transferAmountService(req: any) {

        let transaction: any = await db.transaction();

        try {

            const userId = req?.user?.id
            const { from_account_id, to_account_id, amount } = req.body
            req.body.date = await Handler.dateFormate(req.body.date)

            const find_from_account = await Users.findOne({ where: { id: from_account_id, created_by: userId } })

            if (!find_from_account) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid From Account!")
            }

            const find_to_account = await Users.findOne({ where: { id: to_account_id, created_by: userId }, raw: true })

            if (!find_to_account) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid To Account!")
            }

            const find_from_account_wallet: any = await UserWallet.findOne({ where: { user_id: from_account_id }, raw: true })

            if (!find_from_account_wallet) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "From Account Wallet Not Found!")
            }

            if (amount > parseFloat(find_from_account_wallet.balance)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, `Not Enough Amount In ${find_from_account.username} User Wallet!`)
            }

            const find_to_account_wallet: any = await UserWallet.findOne({ where: { user_id: to_account_id }, raw: true })

            if (!find_to_account_wallet) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Reciver Account Wallet Not Found!")
            }

            let remail_amount = parseFloat(find_from_account_wallet.balance) - amount

            let from_wallet_history: any = { user_id: from_account_id, amount, transaction_type: 'DEBIT', description: `Transfer amount to ${find_to_account?.username}` }
            await UserWalletHistory.create(from_wallet_history, { transaction })
            await UserWallet.update({ balance: remail_amount }, { where: { user_id: from_account_id }, transaction })

            let to_wallet_history: any = { user_id: to_account_id, amount, transaction_type: 'CREDIT', description: `Credit by ${find_from_account?.username}` }
            await UserWalletHistory.create(to_wallet_history, { transaction })
            let to_balance = parseFloat(find_to_account_wallet.balance) + amount
            await UserWallet.update({ balance: to_balance }, { where: { user_id: to_account_id }, transaction })

            await JvHistory.create({ ...req.body, created_by: userId, ip_address: req?.ip_address }, { transaction })

            await transaction.commit()
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Amount Transfer Successfully!!", null)

        } catch (error: any) {
            if (transaction && !transaction?.finished) {
                try { await transaction.rollback(); } catch { }
            }
            console.error("Jv Amount Transfer error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getTransferAmountHistoryService(req: any) {

        try {

            const { page_no = 1, limit = 10 } = req?.query
            const userId = req?.user?.id

            const history = await JvHistory.findAndCountAll({
                where: { created_by: userId },
                include: [
                    {
                        model: Users,
                        as: 'from_user',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'to_user',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Get Successfully!", history)

        } catch (error: any) {
            console.error("Get Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getHistoryByIdService(req: any) {

        try {

            const { id } = req?.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const userId = req?.user?.id

            const history = await JvHistory.findOne({
                where: { created_by: userId, id },
                include: [
                    {
                        model: Users,
                        as: 'from_user',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'to_user',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ]
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Get Successfully!", history)

        } catch (error: any) {
            console.error("Get Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteHistoryService(req: any) {

        try {

            const { id } = req?.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const userId = req?.user?.id
            const history = await JvHistory.findOne({ where: { created_by: userId, id } })

            if (!history) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "History Not Found!")
            }

            await JvHistory.destroy({ where: { created_by: userId, id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Delete Successfully!", null)

        } catch (error: any) {
            console.error("Delete Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async cashAndDepositeService(req: any) {
        const transaction = await db.transaction();

        try {

            const { type, payment_mode, to_account_id, date, amount, remarks } = req.body;

            if (!Object.values(EntryType).includes(type)) {
                await transaction.rollback();
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid type');
            }

            if (!Object.values(CashMode).includes(payment_mode)) {
                await transaction.rollback();
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid cash mode');
            }

            const find_to_user = await Users.findOne({ where: { id: to_account_id }, raw: true })

            if (!find_to_user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Reciver Not Found!")
            }

            const find_to_account_wallet: any = await UserWallet.findOne({ where: { user_id: to_account_id }, raw: true })

            if (!find_to_account_wallet) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Reciver Wallet Not Found!")
            }

            const find_to_account_ledger: any = await UserLedger.findOne({ where: { user_id: to_account_id }, raw: true })

            if (!find_to_account_ledger) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Reciver ledger Not Found!")
            }

            if (type?.toLowerCase() == 'receive') {

                let to_wallet_history: any = { user_id: to_account_id, amount, transaction_type: 'CREDIT', description: `${payment_mode} entry.` }
                await UserWalletHistory.create(to_wallet_history, { transaction })

                let to_balance: any = Number(find_to_account_wallet.balance) + Number(amount)
                await UserWallet.update({ balance: parseFloat(to_balance) }, { where: { user_id: to_account_id }, transaction })

                let to_ledger_history: any = { user_id: to_account_id, amount, transaction_type: 'CREDIT', description: `${payment_mode} entry.` }
                await UserLedgerHistory.create(to_ledger_history, { transaction })

                let to_ledger_balance: any = Number(find_to_account_ledger.balance) + Number(amount)
                await UserLedger.update({ balance: parseFloat(to_ledger_balance) }, { where: { user_id: to_account_id }, transaction })

            } else {

                let to_wallet_history: any = { user_id: to_account_id, amount, transaction_type: 'DEBIT', description: `${payment_mode} entry.` }
                await UserWalletHistory.create(to_wallet_history, { transaction })

                let to_balance: any = Number(find_to_account_wallet.balance) - Number(amount)
                await UserWallet.update({ balance: parseFloat(to_balance) }, { where: { user_id: to_account_id }, transaction })

                let to_ledger_history: any = { user_id: to_account_id, amount, transaction_type: 'DEBIT', description: `${payment_mode} entry.` }
                await UserLedgerHistory.create(to_ledger_history, { transaction })

                let to_ledger_balance: any = Number(find_to_account_ledger.balance) - Number(amount)
                await UserLedger.update({ balance: parseFloat(to_ledger_balance) }, { where: { user_id: to_account_id }, transaction })

            }

            await CashDepositeEntry.create({ ...req.body, created_by: req?.user?.id, ip_address: req?.ip_address }, { transaction })

            await transaction.commit();
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Transaction completed successfully!', null);

        } catch (error) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Rollback Failed:', rollbackError);
            }
            console.error('Transaction Error:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, 'Transaction failed');
        }
    }

    async cashAndDepositeHistoryService(req: any) {

        try {

            const { page_no = 1, limit = 10 } = req?.query
            const userId = req?.user?.id

            const history = await CashDepositeEntry.findAndCountAll({
                where: { created_by: userId },
                include: [
                    {
                        model: Users,
                        as: 'to_user',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Get Successfully!", history)

        } catch (error: any) {
            console.error("Get Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async cashAndDepositeHistoryByIdService(req: any) {

        try {

            const { id } = req?.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const userId = req?.user?.id

            const history = await CashDepositeEntry.findOne({
                where: { created_by: userId, id },
                include: [
                    {
                        model: Users,
                        as: 'to_user',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ]
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Get Successfully!", history)

        } catch (error: any) {
            console.error("Get Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteCashAndDepositeHistoryService(req: any) {

        try {

            const { id } = req?.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const userId = req?.user?.id
            const history = await CashDepositeEntry.findOne({ where: { created_by: userId, id } })

            if (!history) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "History Not Found!")
            }

            await CashDepositeEntry.destroy({ where: { created_by: userId, id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Delete Successfully!", null)

        } catch (error: any) {
            console.error("Delete Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async cashAndDepositeReplicaService(req: any) {
        const transaction = await db.transaction();

        try {

            const { type, broker_id = null, replica = null, payment_mode, client_id, date, amount, remarks } = req.body;

            if (replica) {
                if (!broker_id) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Broker Id Require!")
                }
            }

            if (!Object.values(EntryType).includes(type)) {
                await transaction.rollback();
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid type');
            }

            if (!Object.values(CashMode).includes(payment_mode)) {
                await transaction.rollback();
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid cash mode');
            }

            const find_client = await Users.findOne({ where: { id: client_id, account_type_id: db_config.ROLE.CLIENT }, raw: true })

            if (!find_client) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Client Not Found!")
            }

            if (broker_id) {
                const find_broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER, is_replica: true }, raw: true })

                if (!find_broker) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Broker!")
                }
            }

            const find_to_account_wallet: any = await UserWallet.findOne({ where: { user_id: client_id }, raw: true })

            if (!find_to_account_wallet) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Reciver Wallet Not Found!")
            }

            const find_to_account_ledger: any = await UserLedger.findOne({ where: { user_id: client_id }, raw: true })

            if (!find_to_account_ledger) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Reciver ledger Not Found!")
            }

            if (type?.toLowerCase() == 'receive') {

                let to_wallet_history: any = { user_id: client_id, amount, transaction_type: 'CREDIT', description: `${payment_mode} entry.` }
                await UserWalletHistory.create(to_wallet_history, { transaction })

                let to_balance = parseFloat(find_to_account_wallet.balance) + amount
                await UserWallet.update({ balance: to_balance }, { where: { user_id: client_id }, transaction })

                let to_ledger_history: any = { user_id: client_id, amount, transaction_type: 'CREDIT', description: `${payment_mode} entry.` }
                await UserLedgerHistory.create(to_ledger_history, { transaction })

                let to_ledger_balance = parseFloat(find_to_account_ledger.balance) + amount
                await UserLedger.update({ balance: to_ledger_balance }, { where: { user_id: client_id }, transaction })

                if (replica) {
                    let to_wallet_history: any = { user_id: broker_id, amount, transaction_type: 'CREDIT', description: `${payment_mode} entry.` }
                    await UserWalletHistory.create(to_wallet_history, { transaction })

                    let to_balance = parseFloat(find_to_account_wallet.balance) + amount
                    await UserWallet.update({ balance: to_balance }, { where: { user_id: broker_id }, transaction })

                    let to_ledger_history: any = { user_id: broker_id, amount, transaction_type: 'CREDIT', description: `${payment_mode} entry.` }
                    await UserLedgerHistory.create(to_ledger_history, { transaction })

                    let to_ledger_balance = parseFloat(find_to_account_ledger.balance) + amount
                    await UserLedger.update({ balance: to_ledger_balance }, { where: { user_id: broker_id }, transaction })
                }

            } else {

                let to_wallet_history: any = { user_id: client_id, amount, transaction_type: 'DEBIT', description: `${payment_mode} entry.` }
                await UserWalletHistory.create(to_wallet_history, { transaction })

                let to_balance = parseFloat(find_to_account_wallet.balance) - amount
                await UserWallet.update({ balance: to_balance }, { where: { user_id: client_id }, transaction })

                let to_ledger_history: any = { user_id: client_id, amount, transaction_type: 'DEBIT', description: `${payment_mode} entry.` }
                await UserLedgerHistory.create(to_ledger_history, { transaction })

                let to_ledger_balance = parseFloat(find_to_account_ledger.balance) - amount
                await UserLedger.update({ balance: to_ledger_balance }, { where: { user_id: client_id }, transaction })

                if (replica) {
                    let to_wallet_history: any = { user_id: broker_id, amount, transaction_type: 'DEBIT', description: `${payment_mode} entry.` }
                    await UserWalletHistory.create(to_wallet_history, { transaction })

                    let to_balance = parseFloat(find_to_account_wallet.balance) - amount
                    await UserWallet.update({ balance: to_balance }, { where: { user_id: broker_id }, transaction })

                    let to_ledger_history: any = { user_id: broker_id, amount, transaction_type: 'DEBIT', description: `${payment_mode} entry.` }
                    await UserLedgerHistory.create(to_ledger_history, { transaction })

                    let to_ledger_balance = parseFloat(find_to_account_ledger.balance) - amount
                    await UserLedger.update({ balance: to_ledger_balance }, { where: { user_id: broker_id }, transaction })
                }

            }

            await CashDepositeEntryReplica.create({ ...req.body, created_by: req?.user?.id, ip_address: req?.ip_address }, { transaction })

            await transaction.commit();
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Transaction completed successfully!', null);

        } catch (error) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Rollback Failed:', rollbackError);
            }
            console.error('Transaction Error:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, 'Transaction failed');
        }
    }

    async cashAndDepositeReplicaHistoryService(req: any) {

        try {

            const { page_no = 1, limit = 10 } = req?.query
            const userId = req?.user?.id

            const history = await CashDepositeEntryReplica.findAndCountAll({
                where: { created_by: userId },
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Get Successfully!", history)

        } catch (error: any) {
            console.error("Get Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async cashAndDepositeReplicaHistoryByIdService(req: any) {

        try {

            const { id } = req?.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const userId = req?.user?.id

            const history = await CashDepositeEntryReplica.findOne({
                where: { created_by: userId, id },
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ]
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Get Successfully!", history)

        } catch (error: any) {
            console.error("Get Jv Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteCashAndDepositeReplicaHistoryService(req: any) {

        try {

            const { id } = req?.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const userId = req?.user?.id
            const history = await CashDepositeEntryReplica.findOne({ where: { created_by: userId, id } })

            if (!history) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "History Not Found!")
            }

            await CashDepositeEntryReplica.destroy({ where: { created_by: userId, id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History Delete Successfully!", null)

        } catch (error: any) {
            console.error("Delete Transfer History error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async debitAndCreditBalanceService(req: any) {
        let transaction: any = await db.transaction()
        try {

            let { broker_id } = req?.body
            let clients_ids: number[] = Array.from(new Set(req.body.clients_ids));

            const find_broker = await Users.findOne({ where: { id: broker_id, account_type_id: db_config.ROLE.BROKER, is_replica: false }, raw: true, transaction })

            if (!find_broker) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Broker!")
            }

            const find_clients_ids = await ClientBrokerDetails.findAll({ attributes: ['client_id'], where: { broker_id }, raw: true, transaction })

            let all_clients_ids = await find_clients_ids.map((el) => el.client_id)
            for (let index = 0; index < clients_ids.length; index++) {
                const client_id = clients_ids[index];

                if (!all_clients_ids.includes(client_id)) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Clients Id!')
                }

            }

            let obj: any = { broker_id, remark: 'Credited balance by client operation.', ip_address: req.ip_address, created_by: req.user.id }
            let create_jv_broker_history = await JvBrokerHistory.create(obj, { transaction })

            const find_all_ledgers = await UserLedger.findAll({ where: { user_id: { [Op.in]: clients_ids } }, raw: true, transaction })
            const find_all_wallets = await UserWallet.findAll({ where: { user_id: { [Op.in]: clients_ids } }, raw: true, transaction })

            let total_debited_balance: any = 0

            for (let index = 0; index < clients_ids.length; index++) {
                const client_id = clients_ids[index];

                const wallet: any = await find_all_wallets.find((el) => el.user_id == client_id);

                if (wallet && parseFloat(wallet.balance) > 0) {

                    await UserWalletHistory.create({ user_id: client_id, amount: wallet.balance, transaction_type: 'DEBIT', description: 'Debited all current balance by broker operation.', user_mode: req.user.mode }, { transaction });
                    await UserWallet.update({ balance: 0 }, { where: { user_id: client_id }, transaction });
                }

                const ledger: any = await find_all_ledgers.find((el) => el.user_id == client_id);

                if (ledger && parseFloat(ledger.balance) > 0) {

                    await UserLedgerHistory.create({ user_id: client_id, amount: wallet.balance, transaction_type: 'DEBIT', description: 'Debited all current balance by broker operation.', user_mode: req.user.mode }, { transaction });
                    await UserLedger.update({ balance: (ledger.balance - wallet.balance) }, { where: { user_id: client_id }, transaction });
                }

                let obj: any = { jv_broker_id: create_jv_broker_history.id, client_id, amount: wallet.balance, }
                const save = await JvBrokerClientHistory.create(obj, { transaction })

                total_debited_balance += wallet.balance

            }

            const find_broker_ledger = await UserLedger.findOne({ where: { user_id: broker_id }, raw: true, transaction })
            const find_broker_wallet = await UserWallet.findOne({ where: { user_id: broker_id }, raw: true, transaction })

            const broker_wallet_history = { user_id: broker_id, amount: parseFloat(total_debited_balance), transaction_type: 'CREDIT', description: 'Credited balance by client operation.', user_mode: req.user.mode }
            const broker_ledger_history = { user_id: broker_id, amount: parseFloat(total_debited_balance), transaction_type: 'CREDIT', description: 'Credited balance by client operation.', user_mode: req.user.mode }

            if (find_broker_ledger && find_broker_wallet) {
                await UserWalletHistory.create(broker_wallet_history, { transaction })
                await UserLedgerHistory.create(broker_ledger_history, { transaction })

                let w_balance = find_broker_wallet.balance + total_debited_balance
                let l_balance = find_broker_ledger.balance + total_debited_balance

                await UserWallet.update({ balance: parseFloat(w_balance) }, { where: { user_id: broker_id }, transaction })
                await UserLedger.update({ balance: parseFloat(l_balance) }, { where: { user_id: broker_id }, transaction })
            }

            await JvBrokerHistory.update({ amount: parseFloat(total_debited_balance) }, { where: { id: create_jv_broker_history.id }, transaction })
            await transaction.commit()
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Transaction create successfully!", null)

        } catch (error: any) {
            if (transaction && !transaction.finished) {
                try { await transaction.rollback(); } catch { }
            }
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getJvBrokerHistoryService(req: any) {

        try {

            const { page_no = 1, limit = 10 } = req.query

            let history = await JvBrokerHistory.findAndCountAll({
                include: [
                    {
                        model: Users,
                        as: 'broker',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History get successfully!", history)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getJvBrokerHistoryClientsService(req: any) {

        try {

            const { id, page_no = 1, limit = 10 } = req.body

            const find_history = await JvBrokerHistory.findOne({ where: { id } })

            if (!find_history) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Id!')
            }

            let history = await JvBrokerClientHistory.findAndCountAll({
                where: { jv_broker_id: id },
                include: [
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "History get successfully!", history)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new JvService();
