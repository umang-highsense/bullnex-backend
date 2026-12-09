import { FastifyRequest, FastifyReply } from 'fastify';
import { Users } from '../models/users';
import { Roles } from '../models/role';
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import Handler from '../common/handler';

// Extend FastifyRequest to include user object
declare module 'fastify' {
  interface FastifyRequest {
    user?: any,
    //@ts-ignore
    ip: string,
  }
}

const isAdmin = async (request: FastifyRequest, reply: FastifyReply) => {
  try {

    const token = request.headers['authorization']?.replace('Bearer ', '');
    const sessionKey = request.headers['x-session-key'] as string | undefined;

    if (!token) {
      return reply.status(STATUS_CODE.EC401).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, RES_MESSAGE.EM401)
      );
    }

    if (!sessionKey) {
      return reply.status(STATUS_CODE.EC401).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, RES_MESSAGE.EM403)
      );
    }


    const decoded = await Handler.verifyToken(token);

    if (!decoded) {
      return reply.status(STATUS_CODE.EC401).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, RES_MESSAGE.EM402)
      );
    }

    const userId = decoded?.id;

    if (!userId) {
      return reply.status(403).send({ message: 'User not authenticated' });
    }

    const user = await Users.findByPk(userId, {
      include: [{ model: Roles, as: 'role', where: { role_name: 'Admin' }, required: true }]
    });

    if (!user) {
      return reply.status(STATUS_CODE.EC403).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, 'Only Admin can perform this action')
      );
    }

    request.user = {
      id: user.id,
      platform: decoded.platform,
      role_id: user.role_id,
      account_type_id: user.account_type_id,
      accountcode: user.accountcode
    }
    // If admin, continue to the handler
    return;
  } catch (error) {
    console.log('error:-', error)
    return reply.status(500).send({ message: 'Internal server error', error });
  }
};

export default isAdmin;
