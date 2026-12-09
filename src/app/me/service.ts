import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { Roles } from "../../models/role";
import { Permissions } from "../../models/permissions";
import { NotificationMarquee } from "../../models/NotificationMarquee";
import { col, fn, Op, where } from 'sequelize'

class MeService {

    async getMeService(req: any) {
        try {

            const find_user: any = await Users.findOne({
                where: { id: req.user.id },
                attributes: [['id', 'userId'], ['accountcode', 'accountname'], 'account_type_id', 'mode'],
                include: [
                    {
                        model: Roles,
                        as: 'role',
                        attributes: ['id', 'role_name', ['role_name', 'role']]
                    }
                ]
            });

            const today = new Date();
            const notification = await NotificationMarquee.findAll({
                attributes: ["id", "message", "start_date", "end_date"],
                //@ts-ignore
                where: {
                    type: "Marquee",
                    account_type: {
                        [Op.contains]: [Number(find_user?.account_type_id)],
                    },
                    [Op.and]: [
                        where(fn("DATE", col("start_date")), "<=", today),
                        where(fn("DATE", col("end_date")), ">=", today),
                    ],
                },
            });

            let { status, data, message } = await Handler.getAllRolePermission(find_user?.dataValues?.role?.id)

            if (!status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message)
            }

            let other_details_permission = await Handler.getOtherDetailsOrderPermissionsPermission(req.user.id)

            if (!other_details_permission.status) {
              return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, other_details_permission.message)
            }

            //@ts-ignore
            find_user?.dataValues?.permissions = data
            //@ts-ignore
            find_user?.dataValues?.role = find_user?.dataValues?.role?.name
            delete find_user?.dataValues?.role


            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, { ...find_user?.dataValues, marquee_notification: notification, other_details_permission : other_details_permission?.data })

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new MeService();