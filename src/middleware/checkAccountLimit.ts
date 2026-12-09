import { FastifyRequest, FastifyReply } from 'fastify';
import { Users } from '../models/users';
import Handler from '../common/handler';
import { RES_STATUS, STATUS_CODE } from '../common/satusMessageCode';
import { Roles } from '../models/role';

export const checkAccountLimit = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const creatorId = request.user.id;
        const creator = await Users.findByPk(creatorId, {
            include: [{
                model: Roles,
                as: 'role',
                attributes: ['default_account_limit'] 
            }]
        });

        if (!creator) {
            return reply.status(STATUS_CODE.EC404).send(
                Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Creator not found")
            );
        }

        // Get count of accounts already created by this user
        const createdAccountsCount = await Users.count({
            where: { created_by: creatorId }
        });

        // Determine the limit (user-specific override or role default)
        const accountLimit = creator.account_limit ?? creator.role?.default_account_limit ?? 0;

        if (accountLimit > 0 && createdAccountsCount >= accountLimit) {
            return reply.status(STATUS_CODE.EC403).send(
                Handler.Error(
                    RES_STATUS.E2,
                    STATUS_CODE.EC403,
                    `Account creation limit reached (${createdAccountsCount}/${accountLimit})`
                )
            );
        }

        return; // Continue to next handler
    } catch (error) {
        console.error("Account limit check error:", error);
        return reply.status(STATUS_CODE.EC500).send(
            Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Internal Server Error")
        );
    }
};