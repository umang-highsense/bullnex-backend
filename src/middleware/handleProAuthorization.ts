import { FastifyRequest, FastifyReply } from 'fastify';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import Handler from '../common/handler';
import { Users } from '../models/users';
import { ProUsers } from '../models/pro_users';

declare module 'fastify' {
    interface FastifyRequest {
        user?: any;
    }
}

const handleProAuthorization = async (request: any, reply: FastifyReply) => {
    try {

        const token = request.headers['authorization']?.replace('Bearer ', '');
        console.log(token, '=000token')
        const sessionKey = request.headers['x-session-key'] as string | undefined;
        console.log('=0=0sessionKey', sessionKey)
        if (!token) {
            return reply.status(STATUS_CODE.EC401).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, RES_MESSAGE.EM401));
        }

        if (!sessionKey) {
            return reply.status(STATUS_CODE.EC401).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, RES_MESSAGE.EM403));
        }

        const decoded = await Handler.verifyToken(token);

        if (!decoded) {
            return reply.status(STATUS_CODE.EC401).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, RES_MESSAGE.EM402));
        }

        // let where = null
        // if (decoded.platform?.toLowerCase() === 'web') {
        //     where = { web_token: token, web_sessionkey: sessionKey }
        // } else {
        //     where = { app_token: token, app_sessionKey: sessionKey }
        // }

        // const user = await Users.findOne({ where, raw: true })

        // if (!user) {
        //     return reply.status(STATUS_CODE.EC422).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC422, "User not found!"));
        // }

        const user: any = await Users.findOne({ where: { id: decoded.id }, raw: true })

        if (!user.is_active) {
            await user.update({ web_sessionkey: null, web_token: null, app_sessionKey: null, app_token: null, is_active: false });
            return reply.status(STATUS_CODE.EC403).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "User account is inactive!"));
        }


        if (user.id != decoded.id) {
            return reply.status(STATUS_CODE.EC403).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Something Wrong!"));
        }

        const find_current_pro_user = await ProUsers.findOne({ where: { user_id: user.id }, raw: true })

        console.log(find_current_pro_user, 'find_current_pro_user')

        if (!find_current_pro_user) {
            return reply.status(STATUS_CODE.EC400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Current Pro User Not Found!"));
        }

        let params_id = null;
        if (request.params.userId) {
            const find_normal_user = await Users.findOne({ where: { id: parseInt(request.params.userId), created_by: user?.id }, raw: true })

            if (!find_normal_user) {
                return reply.status(STATUS_CODE.EC400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Normal User Not Fount!"));
            }

            const find_pro_user = await ProUsers.findOne({ where: { user_id: find_normal_user.id }, raw: true })

            if (!find_pro_user) {
                return reply.status(STATUS_CODE.EC400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Pro User Not Found!"));
            }

            request.params.userId = find_pro_user.id
            params_id = find_normal_user.id
        }

        if (request.params.id) {
            const find_normal_user = await Users.findOne({ where: { id: parseInt(request.params.id), created_by: user?.id }, raw: true })

            if (!find_normal_user) {
                return reply.status(STATUS_CODE.EC400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Normal User Not Fount!"));
            }

            const find_pro_user = await ProUsers.findOne({ where: { user_id: find_normal_user.id }, raw: true })

            if (!find_pro_user) {
                return reply.status(STATUS_CODE.EC400).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Pro User Not Found!"));
            }

            request.params.id = find_pro_user.id
            params_id = find_normal_user.id
        }

        console.log(request.params.userId, 'request.params.userId-------->')
        // If session valid, attach user to request
        request.user = {
            id: find_current_pro_user.id,
            user_id: user.id,
            params_id,
            platform: decoded.platform,
            role_id: find_current_pro_user.role_id,
            account_type_id: find_current_pro_user.account_type_id,
            accountcode: find_current_pro_user.accountcode,
            account_type: find_current_pro_user.account_type,
        };

    } catch (err) {
        console.error("Authorization Error:", err);
        return reply.status(STATUS_CODE.EC500).send(
            Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
        );
    }
};

export default handleProAuthorization;