import dotenv from "dotenv"
import { fn, col, Op, where } from 'sequelize';
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import bcrypt from 'bcrypt'
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { Roles } from "../../models/role";
import { Permissions } from "../../models/permissions";
import { UserActivityLog } from "../../models/UserActivityLog";
import { NotificationMarquee } from "../../models/NotificationMarquee";
import { LoginHistory } from "../../models/login_history";
import { ProUsers } from "../../models/pro_users";
let soultRoute: number = 10

class AuthService {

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

  async loginService(req: any) {
    try {

      const { accountcode, password, platform = 'web' } = req.body;

      const exist_user: any = await Users.findOne({
        where: { accountcode: accountcode?.toUpperCase() },
        attributes: ['id', 'password', 'account_type_id'],
        raw: true
      });

      if (!exist_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Account not found");
      }

      const find_user: any = await Users.findOne({
        where: { accountcode: accountcode?.toUpperCase() },
        attributes: [['id', 'userId'], ['accountcode', 'accountname'], 'mode'],
        include: [
          {
            model: Roles,
            as: 'role',
            attributes: ['id', 'role_name']
          }
        ]
      });

      const dPass = await bcrypt.compare(password, exist_user.password);

      if (!dPass) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Incorrect password");
      }

      const token = await Handler.generateToken({ id: exist_user.id, base_linked_id: exist_user.id, platform }, '24h');
      const sessionkey = await this.generateSessionKey();

      await Users.update({ web_token: token, web_sessionkey: sessionkey }, { where: { id: exist_user?.id } });
      await this.LoginHistory(req, 'Web', exist_user.id, 'Login');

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

      let { status, data, message } = await Handler.getAllRolePermission(find_user?.dataValues?.role?.id)

      if (!status) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, message)
      }

      let other_details_permission = await Handler.getOtherDetailsOrderPermissionsPermission(exist_user?.id)

      if (!other_details_permission.status) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, other_details_permission.message)
      }

      //@ts-ignore
      find_user?.dataValues?.permissions = data

      let role = find_user?.dataValues?.role?.role_name;
      let role_id = find_user?.dataValues?.role?.id;
      delete find_user?.dataValues?.role

      return { success: { status: true, statusCode: STATUS_CODE.EC200, message: RES_MESSAGE.EM200 }, data: { token, sessionkey, role, role_id, platform, ...find_user?.dataValues, marquee_notification: notification, other_details_permission : other_details_permission?.data }, error: null };

    } catch (error: any) {
      console.error("Login error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async logoutService(req: any) {
    try {
      const { devicetype, sessionkey } = req.body;

      const user = await Users.findByPk(req.user.id);

      if (!user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "User not found");
      }

      if (devicetype === 'web') {
        if (user.web_sessionkey !== sessionkey) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, "Invalid session key for web");
        }
        await user.update({ web_token: null, web_sessionkey: null });
      } else {
        if (user.app_sessionKey !== sessionkey) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, "Invalid session key for app");
        }
        await user.update({ app_token: null, app_sessionKey: null });
      }

      await this.LoginHistory(req, devicetype === 'app' ? 'Mobile' : 'Web', req.user.id, 'Logout');
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Logged out successfully!", null)

    } catch (error: any) {
      console.error("Logout error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async changePasswordService(req: any) {
    try {

      const { current_password, new_password, confirm_new_password } = req.body
      const user_id = req.user.id;

      if (new_password !== confirm_new_password) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "new password does not match confirm password!");
      }

      const find_user = await Users.findOne({ where: { id: user_id }, raw: true });

      if (!find_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "user not found!");
      }

      const dPass = await bcrypt.compare(current_password, find_user.password);

      if (!dPass) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Incorrect current password!");
      }

      const enPass = await bcrypt.hash(new_password, soultRoute);

      await Users.update({ password: enPass }, { where: { id: user_id } })
      await ProUsers.update({ password: enPass }, { where: { user_id } })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "password change successfully!", null)

    } catch (error: any) {
      console.error("Error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new AuthService();
