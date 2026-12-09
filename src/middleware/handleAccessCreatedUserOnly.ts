import { FastifyRequest, FastifyReply } from 'fastify';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import Handler from '../common/handler';
import { Users } from '../models/users';

declare module 'fastify' {
    interface FastifyRequest {
        user?: any;
    }
}

const handleAccessCreatedUserOnly = async (request: FastifyRequest, reply: FastifyReply) => {
    try {

        const loginUserId = request.user.id;
        //@ts-ignore
        const accessUserId = request.params.userId || request.params.userId;

        const find_login_user = await Users.findOne({
            where: {
                id: loginUserId
            }
        })

        if (!find_login_user) {
            return reply.status(STATUS_CODE.EC400).send(
                Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Login User Not Found!")
            );
        }

        const find_access_user = await Users.findOne({
            where: {
                id: accessUserId
            }
        })

        if (!find_access_user) {
            return reply.status(STATUS_CODE.EC400).send(
                Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Access User Not Found!")
            );
        }

        const find_user = await Users.findOne({
            where: {
                created_by: loginUserId,
                id: accessUserId
            }
        })

        if (!find_user) {
            return reply.status(STATUS_CODE.EC400).send(
                Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Can't Access Other UserInformation!")
            );
        }

    } catch (err) {
        console.error("Authorization Error:", err);
        return reply.status(STATUS_CODE.EC500).send(
            Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500)
        );
    }
};

export default handleAccessCreatedUserOnly;
