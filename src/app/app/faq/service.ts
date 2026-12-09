import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { Faq } from "../../../models/faq";
import { FaqOption } from "../../../models/faq_options";
import { Op } from 'sequelize';

class FaqService {

  // Get all FAQs without options (only titles)
  async getFaqTitlesService(req: any) {
    try {

      const { page_no = 1, limit = 10 } = req?.query

      const faqs = await Faq.findAndCountAll({
        attributes: ['id', 'title', 'slug'],
        order: [['title', 'ASC']],
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit)
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ titles retrieved successfully!", faqs);

    } catch (error: any) {
      console.error("Get FAQ titles error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // Get options by faq_id
  async getOptionsByFaqIdService(req: any) {
    try {
      const { faq_id } = req.params;

      if (!faq_id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      // Check if FAQ exists
      const faq = await Faq.findByPk(faq_id);

      if (!faq) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ not found!");
      }

      const options = await FaqOption.findAll({
        where: { faq_id },
        attributes: ['id', 'option', 'slug'],
        order: [['createdAt', 'ASC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ options retrieved successfully!", options);

    } catch (error: any) {
      console.error("Get options by FAQ ID error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new FaqService();