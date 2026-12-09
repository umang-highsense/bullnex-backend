import Handler from "../../common/handler";
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import { BannedAndBlockedScript } from "../../models/BannedAndBlockedScript";
import fs from 'fs';
import xlsx from 'xlsx';

class BlockedScriptService {

    async convertExcelToJson(filepath: string) {
        try {
            const filePath = `${process.cwd()}/uploads/${filepath}`;

            if (!fs.existsSync(filePath)) {
                return { status: false, message: 'File not found' }
            }

            const workbook = xlsx.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            let jsonData: any[] = xlsx.utils.sheet_to_json(worksheet);

            jsonData = jsonData.filter(
                (row) =>
                    row.script_name &&
                    typeof row.script_name === 'string' &&
                    row.script_name.trim() !== '' &&
                    row.block_by &&
                    typeof row.block_by === 'string' &&
                    row.block_by.trim() !== ''
            );

            return { status: true, data: jsonData };

        } catch (error: any) {
            console.log('Excel to json error :- ', error)
            return { status: false, message: error }
        }
    }

    async removeDuplicates(data: any[]) {
        const uniqueData: any[] = [];

        for (const row of data) {
            const exists = uniqueData.find(
                (uniqueRow) =>
                    uniqueRow.script_name === row.script_name &&
                    uniqueRow.block_by === row.block_by
            );

            if (!exists) {
                uniqueData.push(row);
            }
        }

        return uniqueData;
    }


    async uploadBlockScriptService(req: any, reply: any) {
        try {

            const userId = req.user?.id;
            const uploadedFile = (req as any).uploadedFile;

            if (!uploadedFile) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "File is required");
            }

            const json_data: any = await this.convertExcelToJson(uploadedFile.filepath)

            if (!json_data.status) {
                return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, json_data.message)
            }

            const remove_duplicate_data: any = await this.removeDuplicates(json_data.data)
            // const bulk_data: any = await remove_duplicate_data.map((el: any) => { return { ...el} })

            await BannedAndBlockedScript.destroy({ where: {} });
            const newRecord = await BannedAndBlockedScript.bulkCreate(remove_duplicate_data);

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Blocked Script Uploaded Successfully!", null);

        } catch (err: any) {
            console.error("Error uploading blocked script:", err);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }

    async getBlockedScriptsService(req: any, reply: any) {
        try {

            const { page_no = 1, limit = 10 } = req?.query

            const userId = req.user?.id;

            if (!userId) return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC401, "Unauthorized: User not found in request");

            const scripts = await BannedAndBlockedScript.findAndCountAll({
                order: [["createdAt", "DESC"]],
                offset: (parseInt(page_no) - 1) * parseInt(limit),
                limit: parseInt(limit)
            });

            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Blocked scripts fetched successfully", scripts);

        } catch (err: any) {
            console.error("Error fetching blocked scripts:", err);
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
        }
    }
}

export default new BlockedScriptService();