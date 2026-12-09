import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Users } from "../../../models/users";
import { ProUsers } from "../../../models/pro_users";
import { Order } from "../../../models/order";
import { PositionReport } from "../../../models/PositionReport";
import { SwitchModeLog } from "../../../models/switch_mode_log";
import db_config from "../../../config";

class SwitchService {

    async switchModeService(req: any) {
        try {

            const { switch_to } = req.body
            let user_id = req.user.id

            const find_normal_user = await Users.findOne({ where: { id: user_id }, raw: true })

            if (!find_normal_user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "user not found!")
            }

            if (find_normal_user.account_type_id != db_config.ROLE.CLIENT) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "only client can switch mode!")
            }

            if (switch_to === 'PRO') {
                const find_user = await ProUsers.findOne({ where: { user_id }, raw: true })

                if (!find_user) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Please contact your upline to enable Pro mode for your account!")
                }
            }

            if (find_normal_user.mode === switch_to) {
                let obj: any = { user_id, switch_from: find_normal_user?.mode, switch_to, ip_address: req?.ip_address }
                await SwitchModeLog.create(obj)
                return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `User switched to ${switch_to} mode successfully!`, null);
            }

            const find_pending_orders = await Order.findAll({ where: { user_id, status: 'PENDING' }, raw: true })

            if (find_pending_orders.length >= 1) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't switch mode because you have pending orders. Please cancel all orders and positions first!");
            }

            const find_open_positions = await PositionReport.findAll({ where: { user_id, status: 'OPEN' }, raw: true })

            if (find_open_positions.length >= 1) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't switch mode because you have open position. Please cancel all positions first!");
            }

            await Users.update({ mode: switch_to?.toUpperCase() }, { where: { id: user_id } })

            let obj: any = { user_id, switch_from: find_normal_user?.mode, switch_to, ip_address: req?.ip_address }
            await SwitchModeLog.create(obj)

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `User switched to ${switch_to} mode successfully!`, { current_mode: switch_to });

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new SwitchService();