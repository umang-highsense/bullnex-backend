import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { ProUsers } from "../../models/pro_users";
import { Order } from "../../models/order";
import { col, fn, Op, where } from "sequelize";
import bcrypt from 'bcrypt'
import { LinkedAccounts } from "../../models/linked_accounts";
import { Roles } from "../../models/role";
import { Permissions } from "../../models/permissions";
import AuthService from '../auth/service'
import { LoginHistory } from "../../models/login_history";
import { NotificationMarquee } from "../../models/NotificationMarquee";

class LinkAccountService {

    async LoginHistory(req: any, device_type: string, user_id: number, login_type: string) {
        try {
            const ip_address = req.ip_address;
            const userAgent = req.info.user_agent
            const version = req.info.version
            const device = req.info.device

            let obj: any = { user_id, login_type, device, device_type, version, user_agent: userAgent, ip_address, }
            await LoginHistory.create(obj)

        } catch (err) {
            console.error("Failed To Create Login/Logout History:", err);
        }
    }

    async generateSessionKey(len: number = 11) {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    };

    async accountLogin(req: any, data: any, base_linked_id: number) {
        try {

            const { user_id, platform } = data;

            const exist_user: any = await Users.findOne({ where: { id: user_id }, attributes: ['id', 'password', 'account_type_id'], raw: true });

            if (!exist_user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Account not found");
            }

            const find_user: any = await Users.findOne({
                where: { id: user_id },
                attributes: [['id', 'userId'], ['accountcode', 'accountname'], 'mode'],
                include: [
                    {
                        model: Roles,
                        as: 'role',
                        attributes: ['id', 'role_name']
                    }
                ]
            });


            const token = await Handler.generateToken({ id: exist_user.id, base_linked_id, platform }, '24h');
            const sessionkey = await this.generateSessionKey();

            if (platform === 'app') {
                await Users.update({ app_token: token, app_sessionKey: sessionkey }, { where: { id: exist_user?.id } });
            } else {
                await Users.update({ web_token: token, web_sessionkey: sessionkey }, { where: { id: exist_user?.id } });
            }

            await this.LoginHistory(req, platform === 'app' ? 'Mobile' : 'Web', exist_user.id, 'Login');

            const today = new Date();
            const notification = await NotificationMarquee.findAll({
                attributes: ["id", "message", "start_date", "end_date"],
                //@ts-ignore
                where: {
                    type: "Marquee",
                    account_type: {
                        [Op.contains]: [Number(exist_user?.account_type_id)],
                    },
                    [Op.and]: [
                        where(fn("DATE", col("start_date")), "<=", today),
                        where(fn("DATE", col("end_date")), ">=", today),
                    ],
                },
            });

            let permission = await Handler.getAllRolePermission(find_user?.dataValues?.role?.id)

            if (!permission?.status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, permission?.message)
            }

            let other_details_permission = await Handler.getOtherDetailsOrderPermissionsPermission(exist_user?.id)

            if (!other_details_permission.status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, other_details_permission.message)
            }

            //@ts-ignore
            find_user?.dataValues?.permissions = permission?.data

            let role = find_user?.dataValues?.role?.role_name;
            let role_id = find_user?.dataValues?.role?.id;
            delete find_user?.dataValues?.role

            return { success: { status: true, statusCode: STATUS_CODE.EC200, message: 'Account Switch Successfully!' }, data: { token, sessionkey, role, role_id, platform, ...find_user?.dataValues, marquee_notification: notification, other_details_permission: other_details_permission?.data }, error: null };

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getSwitchedAccounts(req: any, user_id: number) {
        try {

            let request_user_id = req.user.id;

            const links = await LinkedAccounts.findAll({
                attributes: ['linked_account_id'],
                where: { user_id },
                raw: true,
            });

            let ids = links.map((el) => el.linked_account_id);

            if (request_user_id != user_id) {

                if (!ids.includes(user_id)) {
                    ids.push(user_id);
                }

                ids = ids.filter(id => id !== request_user_id);
            }

            const switchableAccounts = await Users.findAll({
                where: { id: [...ids] },
                attributes: ["id", "username", "accountcode"],
            });

            return { status: true, data: switchableAccounts }

        } catch (error) {
            console.log('Error :', error)
            return { status: false, message: RES_MESSAGE.EM500 }
        }
    }

    async createLinkAccountService(req: any) {
        try {

            const { accountcode, password, platform = 'web' } = req.body
            let user_id = req.user.base_linked_id

            const find_user = await Users.findOne({ where: { accountcode: accountcode?.toUpperCase() }, raw: true })

            if (!find_user) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "user not exists with this accountcode!")
            }

            if (find_user.id == user_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "You can't link your own account!");
            }

            const dPass = await bcrypt.compare(password, find_user.password);

            if (!dPass) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Incorrect password!");
            }

            let obj: any = { user_id, linked_account_id: find_user.id }

            const find_exists = await LinkedAccounts.findOne({ where: { ...obj } })

            if (find_exists) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Account Aleready Linked!")
            }

            await LinkedAccounts.create(obj)

            const login = this.accountLogin(req, { user_id: find_user.id, platform }, user_id)
            return login

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getLinkedAccountService(req: any) {
        try {

            let user_id = req.user.base_linked_id

            const { status, message = null, data = null }: any = await this.getSwitchedAccounts(req, user_id)

            if (!status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message)
            }

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `Account linked successfully!`, data);

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async switchAccountService(req: any) {
        try {

            let base_linked_id = req.user.base_linked_id
            const { user_id, platform = 'web' } = req.body

            const { status, message = null, data = null }: any = await this.getSwitchedAccounts(req, base_linked_id)

            if (!status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message)
            }

            const allowedIds = data.map((a: any) => a.id);

            if (!allowedIds.includes(user_id)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Account not linked!')
            }

            const login = this.accountLogin(req, { user_id, platform }, base_linked_id)
            return login

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteLinkedAccountService(req: any) {
        try {

            const { id } = req.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "id require!")
            }

            const find_account = await LinkedAccounts.findOne({ where: { user_id: req.user.base_linked_id, linked_account_id: id }, raw: true })

            if (!find_account) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "account not found!")
            }

            await LinkedAccounts.destroy({ where: { user_id: req.user.base_linked_id, linked_account_id: id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, `Account unlinked successfully!`, null);

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new LinkAccountService();