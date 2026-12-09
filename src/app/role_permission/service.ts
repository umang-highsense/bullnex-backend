import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Users } from "../../models/users";
import { Roles } from "../../models/role";
import { Permissions } from "../../models/permissions";
import { NotificationMarquee } from "../../models/NotificationMarquee";
import { col, fn, Op, where } from 'sequelize'
import { RolePermissions } from "../../models/role_permissions";
import { RoleSubPermissions } from "../../models/role_sub_permissions";
import { SubPermission } from "../../models/sub_permission";

class RolePermissionService {

    async getAllPermissionService(req: any) {
        try {

            const permissions = await Permissions.findAll({
                attributes: ['id', 'name', 'slug'],
                include: [
                    {
                        model: SubPermission,
                        as: 'sub_permission',
                        attributes: ['id', 'name', 'slug'],
                    }
                ],
                order: [['id', 'ASC']]
            });


            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, permissions)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getRoleWisePermissionService(req: any) {
        try {

            const { role_id } = req.params

            if (!role_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Role Id!")
            }

            const rolePermissions = await RolePermissions.findAll({
                where: { role_id },
                attributes: ['permission_id'],
                raw: true
            });
            const permissionIds = rolePermissions.map(rp => rp.permission_id);

            // Step 2: Get sub-permission IDs for this role
            const roleSubPermissions = await RoleSubPermissions.findAll({
                where: { role_id },
                attributes: ['sub_permission_id'],
                raw: true
            });
            const subPermissionIds = roleSubPermissions.map(rsp => rsp.sub_permission_id);

            // Step 3: Fetch all permissions with included sub-permissions (only allowed ones)
            const permissions = await Permissions.findAll({
                where: { id: { [Op.in]: permissionIds } },
                attributes: ['id', 'name', 'slug'],
                include: [
                    {
                        model: SubPermission,
                        as: 'sub_permission',
                        attributes: ['id', 'name', 'slug'],
                        where: subPermissionIds.length ? { id: { [Op.in]: subPermissionIds } } : undefined,
                        required: false
                    }
                ],
                order: [['id', 'ASC']]
            });


            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, permissions)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async assignPermissionsService(req: any) {
        try {

            const { role_id, sub_permission_ids = [] } = req.body;

            const permissions = await SubPermission.findAll({
                attributes: ['permission_id'],
                where: { id: { [Op.in]: sub_permission_ids } },
                group: ['permission_id'],
                raw: true
            });

            const permission_ids = permissions.map(p => p.permission_id);

            if (permission_ids.length == 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Permission ids require!");
            }

            const find_role = await Roles.findOne({ where: { id: role_id } });

            if (!find_role) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Role not found!");
            }

            const find_all_permissions = await Permissions.findAll({ where: { id: permission_ids } });

            if (find_all_permissions.length !== permission_ids.length) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "One or more permission IDs are invalid!");
            }


            if (sub_permission_ids.length > 0) {
                const find_all_ubPermissions = await SubPermission.findAll({ where: { id: sub_permission_ids } });

                if (find_all_ubPermissions.length !== sub_permission_ids.length) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "One or more sub-permission IDs are invalid!");
                }
            }

            await RolePermissions.destroy({ where: { role_id } });
            await RoleSubPermissions.destroy({ where: { role_id } });

            if (permission_ids.length > 0) {
                const role_permissions = permission_ids.map((permission_id: number) => ({
                    role_id,
                    permission_id,
                }));
                await RolePermissions.bulkCreate(role_permissions);
            }

            if (sub_permission_ids.length > 0) {
                const role_sub_permissions = sub_permission_ids.map((sub_permission_id: number) => ({
                    role_id,
                    sub_permission_id,
                }));
                await RoleSubPermissions.bulkCreate(role_sub_permissions);
            }

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Permissions assigned successfully!", null)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new RolePermissionService();