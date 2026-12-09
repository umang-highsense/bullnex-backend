import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Users } from "../../../models/users";
import { Rules } from "../../../models/rules";

class RulesService {

    async createUpdateRulesService(req: any) {
        try {

            const { description, id = null } = req.body

            if (id) {
                const find_rules = await Rules.findOne({ where: { id } })

                if (!find_rules) {
                    return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Rules Not Exists!")
                }

                await Rules.update({ description }, { where: { id } })
                return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Rules update successfully!", null)
            }

            const find_rules = await Rules.findAll()

            if (find_rules.length != 0) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Only one rule can be created!");
            }

            let obj: any = { description, created_by: req.user.id }
            await Rules.create(obj)
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Rules create successfully!", null)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getRulesService(req: any) {
        try {


            const find_rules = await Rules.findOne({
                include: [
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ]
            })


            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Rules get successfully!", find_rules)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new RulesService();