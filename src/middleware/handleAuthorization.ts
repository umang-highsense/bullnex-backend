import { FastifyRequest, FastifyReply } from 'fastify';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import Handler from '../common/handler';
import { Users } from '../models/users';
import { RolePermissions } from '../models/role_permissions';
import db_config from '../config';
import { SubPermission } from '../models/sub_permission';
import { Op } from 'sequelize';
import { RoleSubPermissions } from '../models/role_sub_permissions';

declare module 'fastify' {
    interface FastifyRequest {
        user?: any;
        routerPath?: any;
    }
}

const handleAuthorization = (sub_permission_ids: number[] = []) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        try {

            // console.log("permissionId:", permission_id); // e.g. "/users/5?sort=desc"
            console.log("Original URL:", request.raw.url); // e.g. "/users/5?sort=desc"
            console.log("Method:", request.method); // "GET", "POST", etc.

            const token = request.headers['authorization']?.replace('Bearer ', '');
            const sessionKey = request.headers['x-session-key'] as string | undefined;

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


            const permissions = await SubPermission.findAll({
                attributes: ['permission_id'],
                where: { id: { [Op.in]: sub_permission_ids } },
                group: ['permission_id'],
                raw: true
            });

            const permission_id = permissions.map(p => p.permission_id);

            // with permission id
            if (permission_id.length >= 1 && user.role_id != db_config.ROLE.ADMIN) {
                const rolePermissions = await RolePermissions.findAll({
                    where: { role_id: user.role_id },
                    raw: true
                });

                const roleSubPermissions = await RoleSubPermissions.findAll({
                    where: { role_id: user.role_id },
                    raw: true
                });

                const rolePermissionIds = rolePermissions.map(rp => rp.permission_id);
                const roleSubPermissionIds = roleSubPermissions.map((rp: any) => rp.sub_permission_id).filter(Boolean).flat();

                const hasMainPermission = permission_id.every((pid: any) => rolePermissionIds.includes(pid));
                const hasSubPermission = sub_permission_ids.every((spid: any) => roleSubPermissionIds.includes(spid));

                console.log(rolePermissions, hasSubPermission, 'hasSubPermission---->')

                if (!hasMainPermission || !hasSubPermission) {
                    return reply.status(403).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Access Denied!"));
                }
            }

            // If session valid, attach user to request
            request.user = {
                id: user.id,
                mode: user.mode,
                base_linked_id: decoded.base_linked_id,
                platform: decoded.platform,
                role_id: user.role_id,
                account_type_id: user.account_type_id,
                accountcode: user.accountcode,
                account_type: user.account_type,
            };

        } catch (err) {
            console.error("Authorization Error:", err);
            return reply.status(STATUS_CODE.EC500).send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500));
        }
    };
};

export default handleAuthorization;
