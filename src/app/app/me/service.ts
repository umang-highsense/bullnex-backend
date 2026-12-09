import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Users } from "../../../models/users";
import { Roles } from "../../../models/role";
import { Permissions } from "../../../models/permissions";
import { UserWallet } from "../../../models/user_wallet";
import { UserWalletHistory } from "../../../models/user_wallet_history";
import { UserSetting } from "../../../models/usersetting";
import { CashDepositeEntry } from "../../../models/cash_deposite_entry";
import { CashDepositeEntryReplica } from "../../../models/cash_deposite_entry_replica";
import db_config from "../../../config";
import { JvHistory } from "../../../models/jv_history";
import { JvBrokerHistory } from "../../../models/jv_broker_history";
import moment from 'moment'

class MeService {

    async getMeService(req: any) {
        try {

            const find_user: any = await Users.findOne({
                where: { id: req.user.id },
                attributes: ['id', 'accountcode', 'username', 'mode', 'role_id', 'opening_balance_wallet_history_id'],
                include: [
                    {
                        model: Roles,
                        as: 'role',
                        attributes: ['id', 'role_name', ['role_name', 'role']]
                    }
                ]
            });

            let { status, data, message } = await Handler.getAllRolePermission(find_user?.dataValues?.role_id)

            if (!status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message)
            }

            //@ts-ignore
            find_user?.dataValues?.permissions = data

            const find_wallet = await UserWallet.findOne({ where: { user_id: req?.user?.id }, raw: true })
            const find_wallet_history = await UserWalletHistory.findOne({ where: { id: find_user?.dataValues?.opening_balance_wallet_history_id }, raw: true })

            let other_details_permission = await Handler.getOtherDetailsOrderPermissionsPermission(req.user.id)

            if (!other_details_permission.status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, other_details_permission.message)
            }

            let total_deposite:any = 0

            if (req?.user?.id) {
                const deposite_history = await CashDepositeEntry.sum('amount', {
                    where: { to_account_id: req.user.id, type: 'deposit' }
                }) || 0

                if (req?.user?.account_type_id == db_config.ROLE.CLIENT) {

                    const jv_deposite_history = await CashDepositeEntryReplica.sum('amount', {
                        where: { client_id: req.user.id, type: 'deposit' }
                    }) || 0

                    total_deposite += jv_deposite_history

                }


                // if (req?.user?.account_type_id == db_config.ROLE.BROKER) {

                //     const jv_deposite_history = await CashDepositeEntryReplica.sum('amount', {
                //         where: { broker_id: req.user.id, type: 'receive' }
                //     }) || 0

                //     const jv_broker = await await JvBrokerHistory.sum('amount', {
                //         where: { broker_id: req.user.id }
                //     }) || 0

                //     total_deposite += jv_deposite_history
                //     total_deposite += jv_broker

                // }

                // const jv = await await JvHistory.sum('amount', {
                //     where: { to_account_id: req.user.id, type: 'receive' }
                // }) || 0

                total_deposite += deposite_history
                // total_deposite += jv
            }

            // const today = new Date();
            // const notification = await NotificationMarquee.findAll({
            //   attributes: ["id", "message", "start_date", "end_date"],
            //   //@ts-ignore
            //   where: {
            //     type: "Marquee",
            //     account_type: {
            //       [Op.contains]: [Number(exist_user?.account_type_id)],
            //     },
            //     [Op.and]: [
            //       where(fn("DATE", col("start_date")), "<=", today),
            //       where(fn("DATE", col("end_date")), ">=", today),
            //     ],
            //   },
            // });

            //@ts-ignore
            let role = find_user?.dataValues?.role?.role_name;
            let role_id = find_user?.dataValues?.role?.id;
            delete find_user?.dataValues?.role
            total_deposite = total_deposite?.toString()
            const opening_balance_date = await moment(find_wallet_history?.createdAt).format("DD-MM-YYYY hh:mm:ss A");

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Login Successfully!", { ...find_user?.dataValues, role, role_id, wallet_balance: find_wallet?.balance || '0', opening_balance: find_wallet_history?.amount || '0', opening_balance_date, other_details_permission: other_details_permission?.data, total_deposite })

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getMarginDetailsService(req: any) {
        try {

            const find_wallet = await UserWallet.findOne({ where: { user_id: req?.user?.id }, raw: true });

            if (!find_wallet) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Wallet not found!')
            }

            const user_setting = await UserSetting.findOne({ where: { user_id: req?.user?.id }, raw: true })

            if (!user_setting) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User setting not found!')
            }

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", { wallet_balance: find_wallet?.balance, total_margin: user_setting.segment_main_margin })

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new MeService();