import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { AllToken } from "../../models/AllToken";
import { Sequelize } from "sequelize-typescript";
import { MarketAccess } from "../../models/marketaccess";
import { Op } from "sequelize";
import { ScriptList } from "../../models/ScriptList";
import moment from "moment";
import { Users } from "../../models/users";
import { TokenToUse } from "../../models/TokenToUse";
import { AllScripts, ScriptStatus } from "../../models/AllScripts";
import { ScriptExpiries } from "../../models/ScriptExpiries";
import { ScriptUpdateHistory } from "../../models/script_update_history";
import { BlockScriptUserWise } from "../../models/block_script_user_wise";
import db_config from "../../config";

class ScriptService {

    async getApprovedRemovedScriptsService(req: any, reply: any) {
        try {
            const { market_access_id, page_no = 1, limit = 10 } = req.query;
            const whereCondition: any = {};
            if (market_access_id) {

                const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(market_access_id) }, raw: true })

                if (!find_market_access) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Id Not Exists!")
                }

                whereCondition.market_access_id = market_access_id

            }
            const { count, rows } = await AllScripts.findAndCountAll({
                attributes: [
                    "id",
                    'script_name',
                    'expiry',
                    'tradingsymbol',
                    'lot_size',
                    'script_status',
                    [Sequelize.fn('DATE', Sequelize.col('createdAt')), 'createdAt']
                ],
                include: [
                    {
                        model: MarketAccess,
                        as: 'market_access',
                        attributes: ['id', 'name']
                    },
                ],
                where: { ...whereCondition, script_status: { [Op.in]: [ScriptStatus.DISAPPROVED] } },
                order: [['id', 'ASC']],
                offset: (Number(page_no) - 1) * Number(limit),
                limit: Number(limit),
            });
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Global Script Fetched Successfully!", { count: count, rows });

        } catch (error: any) {
            console.error("Error - Upcoming Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }
    async getRemovedScriptsService(req: any, reply: any) {
        try {
            const { market_access_id = null, page_no = 1, limit = 10, status = null } = req.query;
            const whereCondition: any = {};


            if (market_access_id) {

                const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(market_access_id) }, raw: true })

                if (!find_market_access) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Id Not Exists!")
                }

                whereCondition.market_access_id = market_access_id

            }

            const { count, rows } = await AllScripts.findAndCountAll({
                attributes: [
                    'script_name',
                    'expiry',
                    'tradingsymbol',
                    'lot_size',
                    'script_status',
                    [Sequelize.fn('DATE', Sequelize.col('updatedAt')), 'removed_date']
                ],
                include: [
                    {
                        model: MarketAccess,
                        as: 'market_access',
                        attributes: ['id', 'name']
                    },
                ],
                where: { ...whereCondition, script_status: ScriptStatus.REMOVED },
                offset: (Number(page_no) - 1) * Number(limit),
                limit: Number(limit),
            });
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Global Script Fetched Successfully!", { count: count, rows });

        } catch (error: any) {
            console.error("Error - Upcoming Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async getGlobalScriptService(req: any, reply: any) {
        try {
            const { market_access_id = null, start_date = null, end_date = null, page_no = 1, limit = 10, status = null } = req.query;
            const whereCondition: any = {};

            if (start_date && end_date && start_date !== end_date) {
                if (!moment(start_date).isBefore(moment(end_date))) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
                }
            }

            if (market_access_id) {

                const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(market_access_id) }, raw: true })

                if (!find_market_access) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Id Not Exists!")
                }

                whereCondition.market_access_id = market_access_id

            }

            if (start_date) {
                whereCondition.createdAt = { [Op.gte]: `${start_date}T00:00:00.000Z` };
            }

            if (end_date) {
                whereCondition.createdAt = { [Op.lte]: `${end_date}T23:59:59.000Z` };
            }

            if (start_date && end_date) {
                whereCondition.createdAt = {
                    [Op.between]: [`${start_date}T00:00:00.000Z`, `${end_date}T23:59:59.000Z`]
                };
            }

            if (status && parseInt(status) == 0 || parseInt(status) == 1) {
                whereCondition.is_approved = parseInt(status) == 1 ? true : false
            }

            const { count, rows } = await AllToken.findAndCountAll({
                attributes: [
                    'name',
                    'market_access_id',
                    'expiry',
                    [Sequelize.fn('MIN', Sequelize.col('AllToken.id')), 'id'],
                    [Sequelize.fn('MIN', Sequelize.col('AllToken.lot_size')), 'lot_size'],
                    [Sequelize.fn('MIN', Sequelize.col('AllToken.tradingsymbol')), 'tradingsymbol'],
                    [Sequelize.fn('MIN', Sequelize.col('AllToken.createdAt')), 'createdAt'],
                    [Sequelize.fn('BOOL_OR', Sequelize.col('AllToken.is_approved')), 'is_approved'],
                ],
                include: [
                    {
                        model: MarketAccess,
                        as: 'market_access',
                        attributes: ['id', 'name']
                    },
                ],
                where: whereCondition,
                group: ['AllToken.name', 'AllToken.market_access_id', 'AllToken.expiry', 'market_access.id', 'market_access.name'],
                order: [[Sequelize.col('AllToken.name'), 'ASC'], [Sequelize.col('AllToken.market_access_id'), 'ASC'], [Sequelize.col('AllToken.expiry'), 'ASC']],
                subQuery: false,
                offset: (Number(page_no) - 1) * Number(limit),
                limit: Number(limit),
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Global Script Fetched Successfully!", { count: count?.length, rows });

        } catch (error: any) {
            console.error("Error - Upcoming Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async updateStatusService(req: any, reply: any) {
        try {

            const { id } = req.params;
            const { status = false } = req.body;

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Id Require!");
            }
            const script: any = await AllScripts.findOne({ where: { id } });
            if (!script) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Script not found!");
            }
            if (status == true) {
                // let ip_address = req.ip_address;
                await AllScripts.update({ ip_address: req.ip_address, created_by: req?.user?.id, script_status: ScriptStatus.APPROVED }, { where: { id } })
            } else {
                //@ts-ignore
                await AllScripts.update({ ip_address: null, created_by: null, script_status: ScriptStatus.DISAPPROVED }, { where: { id } })
            }
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script Status Update Successfully!", null);

        } catch (error: any) {
            console.error("Error - Update Script Status :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async updateScriptNameService(req: any, reply: any) {
        try {

            const { market_id, script_name, script_new_name } = req.body;

            const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Market Id!')
            }

            const find_script = await TokenToUse.findOne({ where: { name: script_name, market_access_id: market_id }, raw: true })

            if (!find_script) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Invalid Script Name!')
            }

            let history: any = { market_id, script_name, update_script_name: script_new_name, updated_by: req.user.id }
            await ScriptUpdateHistory.create(history)

            await TokenToUse.update({ name: script_new_name }, { where: { market_access_id: market_id, name: script_name } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script Name Update Successfully!", null);

        } catch (error: any) {
            console.error("Error - Update Script Name :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async updateScriptNameHistoryService(req: any, reply: any) {
        try {

            const { page_no = 1, limit = 10 } = req?.query

            const history = await ScriptUpdateHistory.findAndCountAll({
                include: [
                    {
                        model: Users,
                        as: 'updator',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    }
                ],
                order: [['createdAt', 'ASC']],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script History Fetch Successfully!", history);

        } catch (error: any) {
            console.error("Error - Get Script Update History :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getScriptTradingSymbolByMarketService(req: any, reply: any) {
        try {
            const { id = null } = req.params;

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(id) }, raw: true })

            if (!find_market_access) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Found!")
            }

            const scripts = await TokenToUse.findAll({
                attributes: ['tradingsymbol', 'expiry', 'id'],
                where: { market_access_id: id },
                order: [['id', 'ASC']]
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Trading Symbol Fetch Successfully!", scripts);

        } catch (error: any) {
            console.error("Error - Get Symbol :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async getScriptService(req: any, reply: any) {
        try {
            const { market_access_id = null, page_no = 1, limit = 10 } = req.query;
            const whereCondition: any = {};
            if (market_access_id) {
                const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(market_access_id) }, raw: true })
                if (!find_market_access) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Id Not Exists!")
                }
                whereCondition.market_access_id = market_access_id
            }

            const { count, rows } = await AllScripts.findAndCountAll({
                attributes: [
                    "id",
                    'script_name',
                    'expiry',
                    'lot_size',
                    'ip_address',
                    'created_by',
                ],
                include: [
                    {
                        model: MarketAccess,
                        as: 'market_access',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username']
                    }
                ],
                where: { ...whereCondition, script_status: ScriptStatus.APPROVED },
                offset: (Number(page_no) - 1) * Number(limit),
                limit: Number(limit),
            });
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script Fetch Successfully!", { count: count, rows });

        } catch (error: any) {
            console.error("Error - Get Scripts :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }
    async getExpiryScriptsService(req: any, reply: any) {
        try {
            const { market_access_id = null, page_no = 1, limit = 10 } = req.query;
            const whereCondition: any = {};
            if (market_access_id) {
                const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(market_access_id) }, raw: true })
                if (!find_market_access) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Id Not Exists!")
                }
                whereCondition.market_access_id = market_access_id
            }

            const { count, rows } = await ScriptExpiries.findAndCountAll({
                attributes: [
                    "id",
                    'script_name',
                    'expiry',
                    'start_date',
                    'end_date',
                    'ip_address',
                    'created_by',
                ],
                include: [
                    {
                        model: MarketAccess,
                        as: 'market_access',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username']
                    }
                ],
                where: { ...whereCondition, created_by: { [Op.ne]: null } },
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            });
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script Fetch Successfully!", { count: count, rows });

        } catch (error: any) {
            console.error("Error - Get Scripts :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async getScriptsByMarketService(req: any, reply: any) {
        try {
            const { market_access_id = null } = req.params;

            if (!market_access_id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const find_market_access = await MarketAccess.findOne({ where: { id: parseInt(market_access_id) }, raw: true })

            if (!find_market_access) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Found!")
            }

            const scripts = await AllScripts.findAll({
                attributes: [
                    ['script_name', 'name'],
                    'expiry',
                    'id'
                ],
                where: { market_access_id, script_status: ScriptStatus.APPROVED },
                order: [['id', 'ASC']]
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script Fetch Successfully!", scripts);

        } catch (error: any) {
            console.error("Error - Get Scripts :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async updateScripts(req: any) {
        try {
            const { market_access_id, lot_size, id } = req.body;
            const find_market = await MarketAccess.findOne({ where: { id: market_access_id } })

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Exists!")
            }
            const find_exisintg_script_name = await AllScripts.findOne({ where: { market_access_id, id, script_status: ScriptStatus.APPROVED } })
            if (!find_exisintg_script_name) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Script Not Exists!")
            }
            await AllScripts.update({ lot_size, ip_address: req.ip_address, created_by: req?.user?.id }, { where: { id } });
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Scripts Update Successfully!", find_exisintg_script_name)

        } catch (error: any) {
            console.error("Error - Update Lot Size Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async blockScriptUserWise(req: any) {
        try {
            const { market_id, script_name, master_id, client_id = null } = req.body;

            const find_market = await MarketAccess.findOne({ where: { id: market_id } })

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Exists!")
            }

            const find_script = await TokenToUse.findOne({ where: { market_access_id: market_id, name: script_name } })

            if (!find_script) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Script Not Exists!")
            }

            const find_master = await Users.findOne({ where: { id: master_id, account_type_id: { [Op.notIn]: [db_config.ROLE.ADMIN, db_config.ROLE.CLIENT, db_config.ROLE.BROKER,] } } })

            if (!find_master) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Master Not Exists!")
            }

            if (client_id) {
                let childs = await Handler.getAllDownlineUsersIds(master_id)

                if (!childs.includes(client_id)) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Client not assigned to this master!")
                }

            }

            let obj: any = { market_id, script_name, master_id, client_id }

            const find_exists = await BlockScriptUserWise.findOne({ where: { ...obj } })

            if (find_exists) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record already exists!!")
            }

            await BlockScriptUserWise.create({ ...obj, created_by: req.user.id })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Record Add Successfully!", null)

        } catch (error: any) {
            console.error("Error - Block Script User Wise :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async getBlockScriptUserWise(req: any) {
        try {

            const { page_no = 1, limit = 10 } = req.query

            const scripts = await BlockScriptUserWise.findAndCountAll({
                include: [
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'master',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'client',
                        attributes: ['id', 'username', 'accountcode']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit),
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script data fetch successfully!", scripts)

        } catch (error: any) {
            console.error("Error - Get Block Script User Wise :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async deleteBlockScriptUserWise(req: any) {
        try {

            const { id } = req.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const scripts = await BlockScriptUserWise.findOne({ where: { id } })

            if (!scripts) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record Not Found!")
            }

            await BlockScriptUserWise.destroy({ where: { id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "record delete successfully!", null)

        } catch (error: any) {
            console.error("Error - Delete Block Script User Wise :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async addExpiryScriptsScripts(req: any, reply: any) {
        try {
            const { market_access_id, id, expiry, start_date, end_date } = req.body;
            const find_market = await MarketAccess.findOne({ where: { id: market_access_id } })
            let script_name = id;
            let segment = null;
            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Exists!")
            }
            if (script_name != "All") {
                const find_exisintg_script_name = await AllScripts.findOne({
                    //@ts-ignore
                    where: {
                        market_access_id,
                        expiry, id,
                        script_status: ScriptStatus.APPROVED,
                        created_by: {
                            [Op.ne]: null
                        }
                    }
                }) 
                if (!find_exisintg_script_name) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Script Not Exists!")
                }
                script_name = find_exisintg_script_name?.script_name
                segment = find_exisintg_script_name?.segment
            }

            const find_expiry_script = await ScriptExpiries.findOne({ where: { market_access_id, expiry, script_name }, raw: true })
            if (find_expiry_script) {
                //@ts-ignore
                await ScriptExpiries.update({ ip_address: req.ip_address, created_by: req?.user?.id, segment }, { where: { id: find_expiry_script?.id } });
            } else {
                const saveobj: any = {
                    market_access_id,
                    script_name: script_name,
                    expiry,
                    segment,
                    start_date,
                    end_date,
                    ip_address: req.ip_address,
                    created_by: req?.user?.id
                }
                await ScriptExpiries.create(saveobj);
            }
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Scripts Added Successfully!", null)

        } catch (error: any) {
            console.error("Error - Update Lot Size Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async getSelectScriptService(req: any, reply: any) {
        try {
            const { market_id } = req.params;

            const find_market = await MarketAccess.findOne({ where: { id: market_id } });

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Exists!")
            }

            const scripts = await AllScripts.findAll({
                attributes: ['id', 'script_name', 'expiry'],
                //@ts-ignore
                where: { market_access_id: market_id, script_status: 2, created_by: { [Op.ne]: null } }
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script Fetch Successfully!", scripts)

        } catch (error: any) {
            console.error("Error - Get Select Script :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    // async createScriptsOld(req: any, reply: any) {
    //     try {

    //         const { id } = req?.user;
    //         const { market_access_id, name, lot_size, expiry } = req.body;

    //         const find_market = await MarketAccess.findOne({ where: { id: market_access_id } })

    //         if (!find_market) {
    //             return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Market Not Exists!")
    //         }

    //         const find_script = await ScriptList.findOne({ where: { name, market_access_id: market_access_id }, raw: true })

    //         const find_all_script = await AllToken.findAll({ attributes: ['id', 'market_access_id', 'name', 'segment'], where: { name, market_access_id: market_access_id }, raw: true })
    //         const find_scripts = await ScriptList.findAll({ where: { name, market_access_id: market_access_id }, raw: true })

    //         if (find_script) {

    //             if (find_all_script.length == find_scripts.length) {

    //                 await ScriptList.update({ lot_size, expiry }, { where: { name, market_access_id: market_access_id } })
    //                 return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Scripts Update Successfully!", null)

    //             }

    //         }

    //         let ip_address = req.ip_address || req.headers["x-forwarded-for"] || req.connection?.remoteAddress;
    //         const scripts = find_all_script.map((el: any) => ({ ...el, lot_size, expiry, end_date: el.expiry, ip_address, created_by: id }));
    //         await ScriptList.destroy({ where: { name, market_access_id: market_access_id } })
    //         await ScriptList.bulkCreate(scripts)

    //         return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Scripts Create Successfully!", null)

    //     } catch (error: any) {
    //         console.error("Error - Create Script Failed :- ", error);
    //         return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
    //     }
    // }

    async deleteScripts(req: any, reply: any) {
        try {
            const { id } = req.params;

            const script: any = await AllScripts.findOne({ where: { id } });

            if (!script) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Script not found!");
            }
            //@ts-ignore
            await AllScripts.update({ created_by: null }, { where: { id } })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script deleted successfully!", { id });

        } catch (error: any) {
            console.error("Error - Delete Master Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async deleteExpiryScriptService(req: any, reply: any) {
        try {
            const { id } = req.params;

            const script: any = await ScriptExpiries.findOne({ where: { id } });

            if (!script) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Script not found!");
            }
            //@ts-ignore
            await ScriptExpiries.destroy({ where: { id } })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Script expiry deleted successfully!", { id });

        } catch (error: any) {
            console.error("Error - Delete Master Script Failed :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

    async getStrikeListService(req: any) {
        try {

            const script: any = await TokenToUse.findAll({
                attributes: [[TokenToUse.sequelize!.fn('DISTINCT', TokenToUse.sequelize!.col('strike')), 'strike'], 'id'],
                raw: true
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "data fetch successfully!", script);

        } catch (error: any) {
            console.error("Error :- ", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, error?.message || "Internal Server Error");
        }
    }

}

export default new ScriptService();