import dotenv from "dotenv"
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Holiday } from "../../models/holiday";
import moment from 'moment'

class HolidayService {

    async createHolidayService(req: any) {
        try {

            const { market_id, holiday, session } = req.body

            let date = await moment().format('YYYY-MM-DD')
            let start_date = await Handler.dateFormate(req.body.start_date)
            let end_date = await Handler.dateFormate(req.body.end_date)

            let obj: any = { market_id, holiday, session, date, start_date, end_date, ip_address: req?.ip_address, created_by: req?.user?.id }
            const save = await Holiday.create(obj)
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Holiday Add Successfully!", null)

        } catch (error: any) {
            console.error("Destroy Token error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getAllHolidayService(req: any) {
        try {

            const { page_no = 1, limit = 10 } = req.query

            const data = await Holiday.findAndCountAll({
                offset: (Number(page_no) - 1) * Number(limit),
                limit: Number(limit),
                order: [['createdAt', 'ASC']]
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Holiday Data Fetch Successfully!", data)

        } catch (error: any) {
            console.error("Destroy Token error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteHolidayService(req: any) {
        try {

            const { id } = req.params

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const data = await Holiday.destroy({ where: { id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Holiday Delete Successfully!", null)

        } catch (error: any) {
            console.error("Destroy Token error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new HolidayService();
