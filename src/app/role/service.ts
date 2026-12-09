import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from "../../common/handler";
import { Roles } from '../../models/role';
import { RolePermissions } from '../../models/role_permissions';
import { Permissions } from '../../models/permissions';
import { Op } from 'sequelize';
import { Users } from '../../models/users';
import { SubPermission } from '../../models/sub_permission';

class RoleService {

    async createOrUpdateRole(req: any) {
        try {
            const { id, role_name, parent_id, permissions = [] } = req.body;
            const created_by = req.user?.id;

            if (!role_name || typeof role_name !== 'string' || !role_name.trim()) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "role_name' is required and must be a valid string.");
            }

            const trimmedName = role_name.trim();

            const creator = await Users.findByPk(created_by);
            if (!creator) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC403, "Creator user not found.");
            }

            const creatorRole = await Roles.findByPk(creator.account_type_id);
            const isAdmin = creatorRole?.role_name === 'Admin';

            if (id) {
                const role = await Roles.findByPk(id);
                if (!role) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found for update.");
                }

                const roleWithSameName = await Roles.findOne({
                    where: { role_name: trimmedName, id: { [Op.ne]: id } },
                });

                if (roleWithSameName) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "Role name already exists.");
                }

                role.role_name = trimmedName;
                await role.save();

                return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Role updated successfully", {
                    id: Number(role.id),
                    role_name: role.role_name,
                    parent_id: role.parent_id !== null ? Number(role.parent_id) : null,
                });
            }

            const existingRole = await Roles.findOne({ where: { role_name: trimmedName } });
            if (existingRole) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC409, "Role name already exists.");
            }

            let parentRole: Roles | null = null;
            if (parent_id) {
                parentRole = await Roles.findByPk(parent_id);
                if (!parentRole) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Provided parent_id does not exist.");
                }
            }

            const newRole = await Roles.create({
                role_name: trimmedName,
                is_core: false,
                default_account_limit: 0,
                parent_id: parentRole?.id || null,
                created_by: created_by || null,
                permissions: [],
            });

            if (isAdmin && Array.isArray(permissions) && permissions.length > 0) {
                await newRole.$set('permissions', permissions);
            }

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Role created successfully", { id: Number(newRole.id), role_name: newRole.role_name, parent_id: newRole.parent_id !== null ? Number(newRole.parent_id) : null, });
        } catch (error: any) {
            console.error("Error in createOrUpdateRole:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getAllRoles(req: any) {
        try {

            const { page_no = 1, limit = 10 } = req?.query

            const roles = await Roles.findAndCountAll({
                where: {
                    id: {
                        [Op.notIn]: [1], //Exclude Admin
                    },
                },
                attributes: ['id', 'role_name', 'parent_id'],
                include: [
                    {
                        model: Roles,
                        as: 'parent',
                        attributes: ['id', 'role_name'],
                    },
                    {
                        model: Permissions,
                        attributes: ['id'],
                        through: { attributes: [] },
                    },
                ],
                distinct: true,
                order: [['role_name', 'ASC']],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            });

            const formattedRoles = roles?.rows.map(role => ({
                id: Number(role.id),
                role_name: role.role_name,
                parent_id: role.parent_id !== null ? Number(role.parent_id) : null,
                parent:
                    role.parent && ![1, 2].includes(Number(role.parent.id))
                        ? {
                            id: Number(role.parent.id),
                            role_name: role.parent.role_name,
                        }
                        : null,
                permissionsCount: role.permissions ? role.permissions.length : 0,
                hasPermissions: role.permissions ? role.permissions.length > 0 : false,
            }));

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Roles fetched', { count: roles?.count, rows: formattedRoles });
        } catch (error) {
            console.error('Error fetching roles:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }


    async getAllRoleNames() {
        try {
            const roles = await Roles.findAll({
                where: {
                    id: {
                        [Op.notIn]: [1],
                    },
                    parent_id: null,
                    is_core: true, // Exclude core roles
                },
                attributes: ['id', 'role_name'],
                order: [['role_name', 'ASC']],
            });

            const roleList = roles.map(role => ({
                id: Number(role.id),
                role_name: role.role_name
            }));

            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                'Role list fetched',
                roleList
            );
        } catch (error) {
            console.error('Error fetching roles:', error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }



    async getCoreRoles() {
        try {
            const roles = await Roles.findAll({
                where: {
                    is_core: true,
                    id: { [Op.notIn]: [1] }
                },
                attributes: ['id', 'role_name', 'parent_id', 'is_core'],
                include: [
                    {
                        model: Roles,
                        as: 'parent',
                        attributes: ['id', 'role_name'],
                        where: {
                            id: { [Op.notIn]: [1] }
                        },
                        required: false
                    }
                ],
                order: [['role_name', 'ASC']]
            });

            const formattedRoles = roles.map(role => ({
                id: Number(role.id),
                role_name: role.role_name,
                parent_id: role.parent_id !== null ? Number(role.parent_id) : null,
                is_core: role.is_core,
                parent: role.parent
                    ? {
                        id: Number(role.parent.id),
                        role_name: role.parent.role_name
                    }
                    : null
            }));

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Core roles fetched successfully", formattedRoles);
        } catch (error) {
            console.error("Error fetching core roles:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async updateRole(req: any) {
        const { id } = req.params;
        const { role_name, is_core } = req.body;

        const role = await Roles.findByPk(id);
        if (!role) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found.");

        role.role_name = role_name ?? role.role_name;
        role.is_core = is_core ?? role.is_core;
        await role.save();

        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Role updated", role);
    }

    async deleteRole(req: any) {
        const { id } = req.params;

        const role = await Roles.findByPk(id);
        if (!role) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found.");

        const assignedUsersCount = await Users.count({ where: { account_type_id: id } });
        if (assignedUsersCount > 0) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Role cannot be deleted because it is assigned to one or more users.");
        }

        await role.destroy();
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Role deleted successfully", null);
    }


    async assignPermissionsToRole(req: any) {
        try {
            const role_id = Number(req.params.id);
            const { permission_ids } = req.body;

            if (!role_id || isNaN(role_id)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid role ID.");
            }

            if (!Array.isArray(permission_ids) || permission_ids.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "'permission_ids' must be a non-empty array.");
            }

            const role = await Roles.findByPk(role_id);
            if (!role) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found.");
            }

            await RolePermissions.destroy({ where: { role_id } });

            const uniquePermissionIds = [...new Set(permission_ids)].filter(pid => typeof pid === 'number' && pid > 0);

            if (uniquePermissionIds.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "No valid permission IDs provided.");
            }

            const mappings = uniquePermissionIds.map((permission_id: number) => ({ role_id, permission_id }));

            await RolePermissions.bulkCreate(mappings);
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Permissions assigned to role successfully", null);

        } catch (error: any) {
            console.error("Error in assignPermissionsToRole:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Something went wrong !! Please try again later.");
        }
    }


    async getRolePermissions(req: any) {
        const { id } = req.params;

        const role = await Roles.findByPk(id, { include: [Permissions] });
        if (!role) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found.");
        }

        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Fetched role permissions", role.permissions);
    }

    async addPermissions(req: any) {
        const { role_id, permissions_id } = req.body;

        if (!role_id) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "role_id is required in body.");
        }

        if (!Array.isArray(permissions_id) || permissions_id.length === 0) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "permissions_id array is required in body.");
        }

        const role = await Roles.findByPk(role_id);
        if (!role) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found.");
        }

        const existingPermissions = await Permissions.findAll({ where: { id: { [Op.in]: permissions_id } } });

        if (existingPermissions.length !== permissions_id.length) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "One or more permissions_id are invalid.");
        }

        const existingMappings = await RolePermissions.findAll({
            where: { role_id: role_id }
        });
        const existingPermissionIds = new Set(existingMappings.map(m => m.permission_id));
        const newMappings = permissions_id.filter(pid => !existingPermissionIds.has(pid)).map(pid => ({ role_id: role_id, permission_id: pid }));

        if (newMappings.length > 0) {

            for (let index = 0; index < newMappings.length; index++) {
                const element = newMappings[index];
                const find_exist = await RolePermissions.findOne({ where: { ...element } })

                if (!find_exist) {
                    await RolePermissions.create(element);
                }
            }
        }

        return { success: { status: RES_STATUS.E1, statusCode: STATUS_CODE.EC201, message: "Permissions assigned successfully (without duplicates)" }, data: newMappings, error: null };
    }


    async assignPermissions(req: any, res: any): Promise<void> {
        try {
            const { role_id, permissions_id } = req.body;

            if (!role_id || !Array.isArray(permissions_id) || permissions_id.length === 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "role_id and permissions_id[] are required");
            }

            const role = await Roles.findByPk(role_id);
            if (!role) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Role not found");
            }

            const permissions = await Permissions.findAll({
                where: { id: permissions_id }
            });

            if (permissions.length !== permissions_id.length) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "One or more permissions not found");
            }

            await RolePermissions.destroy({ where: { role_id: role_id } });
            const mappings = permissions_id.map(pid => ({
                role_id: role_id,
                permission_id: pid
            }));
            await RolePermissions.bulkCreate(mappings);

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "Permissions assigned successfully", { role_id, permissions_id });

        } catch (error: any) {
            console.error(error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    // async getPermissionsModuleWise(req: any) {
    //     const moduleName = req.query.module_name;
    //     const userId = req.user?.id; // set in handleAuthorization()

    //     if (!userId) {
    //         return { success: null, error: { status: "E2", statusCode: 401, message: "User not authenticated" } };
    //     }

    //     const user = await Users.findByPk(userId, {
    //         attributes: ["id", "role_id", "account_type_id"],
    //     });

    //     if (!user) {
    //         return { success: null, error: { status: "E2", statusCode: 404, message: "User not found" } };
    //     }

    //     const roleWithPermissions = await Roles.findByPk(user.account_type_id, {
    //         include: [
    //             {
    //                 model: Permissions,
    //                 through: { attributes: [] },
    //                 include: [
    //                     {
    //                         model: SubPermission,
    //                         as: "sub_permissions",
    //                         attributes: ["id", "permission_name", "permission_value"]

    //                     }
    //                 ],
    //                 where: moduleName ? { module_name: { [Op.iLike]: `%${moduleName}%` } } : undefined,
    //             }
    //         ]
    //     });

    //     if (!roleWithPermissions) {
    //         return { success: null, error: { status: "E2", statusCode: 404, message: "Role not found" } };
    //     }

    //     // 3. Group permissions module-wise
    //     // const groupedModules = roleWithPermissions.permissions.reduce((acc: any, perm: Permission) => {
    //     //     const module = perm.module_name;
    //     //     if (!acc[module]) {
    //     //         acc[module] = {};
    //     //     }

    //     //     let key = perm.permition_name.toLowerCase();
    //     //     if (key.includes('_')) {
    //     //         key = key.split('_').slice(1).join('_');
    //     //     }

    //     //     acc[module][key] = {
    //     //         permition_id: Number(perm.id),
    //     //         permition_value: perm.permition_value
    //     //     };

    //     //     return acc;
    //     // }, {});

    //     const groupedModules = roleWithPermissions.permissions.reduce((acc: any, perm: Permission) => {
    //         const module = perm.module_name;
    //         if (!acc[module]) {
    //             acc[module] = {};
    //         }

    //         let key = perm.permition_name.toLowerCase();
    //         if (key.includes('_')) {
    //             key = key.split('_').slice(1).join('_');
    //         }

    //         acc[module][key] = {
    //             permition_id: Number(perm.id),
    //             permition_value: perm.permition_value,
    //             sub_permissions: perm.sub_permissions?.map(sp => ({
    //                 permission_id: Number(sp.id),
    //                 permission_name: sp.permission_name,
    //                 permission_value: sp.permission_value
    //             })) || []
    //         };

    //         return acc;
    //     }, {});


    //     const modules = Object.entries(groupedModules).map(([module_name, permissions]) => ({
    //         module_name,
    //         permissions
    //     }));

    //     return {
    //         success: {
    //             status: "E1",
    //             statusCode: 200,
    //             message: moduleName
    //                 ? `Permissions for your role filtered by module_name: ${moduleName}`
    //                 : "Permissions for your role fetched successfully"
    //         },
    //         data: {
    //             role_id: user.account_type_id,
    //             modules
    //         },
    //         error: null
    //     };
    // }

    async getPermissionsModuleWise(req: any) {
        const moduleName = req.query.module_name;
        const userId = req.user?.id;

        if (!userId) {
            return {
                success: null,
                error: { status: "E2", statusCode: 401, message: "User not authenticated" }
            };
        }

        const user = await Users.findByPk(userId, {
            attributes: ["id", "role_id", "account_type_id"],
        });

        if (!user) {
            return {
                success: null,
                error: { status: "E2", statusCode: 404, message: "User not found" }
            };
        }

        const roleWithPermissions: any = await Roles.findByPk(user.account_type_id, {
            include: [
                {
                    model: Permissions,
                    through: { attributes: [] },
                    include: [
                        {
                            model: SubPermission,
                            as: "sub_permissions",
                            attributes: ["id", "permission_name", "permission_value"]
                        }
                    ],
                    where: moduleName ? { module_name: { [Op.iLike]: `%${moduleName}%` } } : undefined,
                }
            ]
        });

        if (!roleWithPermissions) {
            return {
                success: null,
                error: { status: "E2", statusCode: 404, message: "Role not found" }
            };
        }

        // Group modules
        const modules: any[] = [];

        for (const perm of roleWithPermissions.permissions) {
            let module = modules.find(m => m.module_name === perm.module_name);
            if (!module) {
                module = { module_name: perm.module_name, permissions: [] };
                modules.push(module);
            }

            module.permissions.push({
                permission_id: Number(perm.id),
                permission_name: perm.permition_name,  // keep original DB column
                permission_value: perm.permition_value,
                sub_permissions: perm.sub_permissions?.map((sp: any) => ({
                    permission_id: Number(sp.id),
                    permission_name: sp.permission_name,
                    permission_value: sp.permission_value
                })) || []
            });
        }

        // If module_name was provided but no matches found
        if (moduleName && modules.length === 0) {
            return {
                success: null,
                error: {
                    status: "E2",
                    statusCode: 404,
                    message: `No permissions found for module: ${moduleName}`
                }
            };
        }

        return {
            success: {
                status: "E1",
                statusCode: 200,
                message: moduleName
                    ? `Permissions for your role filtered by module_name: ${moduleName}`
                    : "Permissions for your role fetched successfully"
            },
            data: {
                role_id: user.account_type_id,
                modules
            },
            error: null
        };
    }


    async getCreatableModules(req: any) {
        try {
            const role_id = req.user.role_id;

            const rolePerms = await RolePermissions.findAll({
                where: { role_id },
                attributes: ['permission_id']
            });

            const permission_ids = rolePerms.map((rp) => rp.permission_id);

            if (permission_ids.length === 0) {
                return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "No create permissions assigned to this role.", []);
            }

            // Fetch permissions that end in '_create'
            const createPermissions = await Permissions.findAll({
                where: {
                    id: permission_ids,
                    // permition_value: {
                    //     [Op.iLike]: '%_create'
                    // }
                },
                attributes: ['module_name']
            });

            const moduleSet = new Set(createPermissions.map((perm: any) => perm?.module_name));

            return Handler.Success(
                RES_STATUS.E1,
                STATUS_CODE.EC200,
                "Creatable modules fetched successfully",
                Array.from(moduleSet)
            );

        } catch (error) {
            console.error("Error in getCreatableModules:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new RoleService();
