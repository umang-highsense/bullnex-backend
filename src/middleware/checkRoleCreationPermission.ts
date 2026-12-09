import { FastifyRequest, FastifyReply } from 'fastify';
import { Roles } from '../models/role';
import { RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import Handler from '../common/handler';

const roleHierarchy: { [key: string]: string[] } = {
  // superadmin: ['Admin', 'Sub Admin', 'Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
  admin: ['Subadmin'],
  subadmin: ['Super Master', 'Master', 'Dealer', 'Broker', 'Client'],
  supermaster: ['Master', 'Dealer', 'Broker', 'Client'],
  master: ['Dealer', 'Broker', 'Client'],
  dealer: ['Broker', 'Client'],
  broker: ['Client'],
};

export const checkRoleCreationPermission = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    // Only validate for /getaccounttype route
    if (request.routeOptions?.url !== '/getaccounttype') {
      return;
    }

    const creator = request.user;
    const { accountType } = request.query as { accountType: number };

    if (!accountType) {
      return reply.status(STATUS_CODE.EC400).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "accountType is required")
      );
    }

    const creatorRole = await Roles.findByPk(creator.account_type_id);
    if (!creatorRole) {
      return reply
        .status(STATUS_CODE.EC403)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Creator role not found."));
    }

    const targetRole = await Roles.findByPk(accountType);
    if (!targetRole) {
      return reply
        .status(STATUS_CODE.EC403)
        .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Target role not found."));
    }

    const allowedRoles = roleHierarchy[creatorRole.role_name.toLowerCase()] || [];

    if (!allowedRoles.includes(targetRole.role_name.toLowerCase())) {
      return reply.status(STATUS_CODE.EC403).send(
        Handler.Error(
          RES_STATUS.E2,
          STATUS_CODE.EC403,
          `Your role (${creatorRole.role_name}) is not allowed to access ${targetRole.role_name}.`
        )
      );
    }

    return; //Permission granted

  } catch (err) {
    console.error("Role check middleware error:", err);
    return reply
      .status(STATUS_CODE.EC500)
      .send(Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error"));
  }
};
