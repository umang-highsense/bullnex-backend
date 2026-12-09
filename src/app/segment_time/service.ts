import dotenv from "dotenv"
dotenv.config();
import Handler from "../../common/handler";
import moment from 'moment'
import { MarketAccess } from "../../models/marketaccess";
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import { SegmentTiming } from "../../models/segment_timing";
import { Users } from "../../models/users";

class SegmentTimeService {

    async createSegmentTimeService(req: any) {
        try {

            const { market_id, start_time, end_time } = req.body

            const isValidTime = (time: string) => moment(time, 'HH:mm', true).isValid();

            if (!isValidTime(start_time) || !isValidTime(end_time)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "start_time and end_time must be in 24-hour format (HH:mm)!");
            }

            const startMoment = moment(start_time, 'HH:mm');
            const endMoment = moment(end_time, 'HH:mm');

            if (endMoment.isBefore(startMoment)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_time cannot be less than start_time!");
            }

            if (start_time == end_time) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "start_time and end_time cannot be the same!");
            }

            const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Market Id!")
            }

            const find_exist = await SegmentTiming.findOne({ where: { market_id, start_time, end_time } })

            if (find_exist) {
                return Handler.Error(RES_STATUS.E1, STATUS_CODE.EC200, "Timing already exists for this market!")
            }

            let obj: any = { market_id, start_time, end_time, created_by: req.user.id }
            const time = await SegmentTiming.create(obj)

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM201, null)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getSegmentTimeService(req: any) {
        try {

            const { page_no = 1, limit = 10 } = req.query

            const timing = await SegmentTiming.findAndCountAll({
                include: [
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['id', 'username', 'accountcode']
                    }
                ],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, timing)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getSegmentTimeByIdService(req: any) {
        try {

            const { id } = req.params;

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const timing = await SegmentTiming.findOne({
                where: { id },
                include: [
                    {
                        model: MarketAccess,
                        as: 'market',
                        attributes: ['id', 'name']
                    }
                ]
            })

            if (!timing) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record not exists!")
            }

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM200, timing)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async updateSegmentTimeService(req: any) {
        try {

            const { id, market_id, start_time, end_time } = req.body

            const isValidTime = (time: string) => moment(time, 'HH:mm', true).isValid();

            if (!isValidTime(start_time) || !isValidTime(end_time)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "start_time and end_time must be in 24-hour format (HH:mm)!");
            }

            const startMoment = moment(start_time, 'HH:mm');
            const endMoment = moment(end_time, 'HH:mm');

            if (endMoment.isBefore(startMoment)) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "end_time cannot be less than start_time!");
            }

            if (start_time == end_time) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "start_time and end_time cannot be the same!");
            }

            const find_record = await SegmentTiming.findOne({ where: { id } })

            if (!find_record) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record not exists!")
            }

            const find_market = await MarketAccess.findOne({ where: { id: market_id }, raw: true })

            if (!find_market) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid Market Id!")
            }

            const find_exist = await SegmentTiming.findOne({ where: { market_id, start_time, end_time }, raw: true })

            if (find_exist && find_exist.id != id) {
                return Handler.Error(RES_STATUS.E1, STATUS_CODE.EC200, "Timing already exists for this market!")
            }

            let obj: any = { market_id, start_time, end_time }
            const time = await SegmentTiming.update(obj, { where: { id } })

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM208, null)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async deleteSegmentTimeService(req: any) {
        try {

            const { id } = req.params;

            if (!id) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Id Require!")
            }

            const timing = await SegmentTiming.findOne({ where: { id } })

            if (!timing) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Record not found!")
            }

            await SegmentTiming.destroy({ where: { id } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, RES_MESSAGE.EM210, null)

        } catch (error: any) {
            console.error("Error:", error);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

}

export default new SegmentTimeService();