import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { FeedbackReason } from "../../models/feedback_reason";
import { Op } from 'sequelize';

class FeedbackReasonService {

  async createReasonService(req: any) {
    try {
      const { reason, description } = req.body;

      const slug = await Handler.stringToSlug(reason)
      // Check if slug already exists
      const existingReason = await FeedbackReason.findOne({ where: { slug } });
      if (existingReason) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Feedback reason already exists!");
      }

      let obj: any = { reason, slug, description: description || null }
      const newReason = await FeedbackReason.create(obj);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "Feedback reason created successfully!", newReason);

    } catch (error: any) {
      console.error("Create reason error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllReasonsService(req: any) {
    try {
      const { page_no = 1, limit = 10, search = '' } = req.query;

      const whereClause: any = {};
      if (search) {
        whereClause[Op.or] = [
          { reason: { [Op.like]: `%${search}%` } },
          { slug: { [Op.like]: `%${search}%` } }
        ];
      }

      const reasons = await FeedbackReason.findAndCountAll({
        where: whereClause,
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback reasons retrieved successfully!", reasons);

    } catch (error: any) {
      console.error("Get all reasons error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getReasonByIdService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Require!')
      }

      const reason = await FeedbackReason.findByPk(id);

      if (!reason) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback reason not found!");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback reason retrieved successfully!", reason);

    } catch (error: any) {
      console.error("Get reason by ID error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateReasonService(req: any) {
    try {

      const { id } = req.params;
      const { reason, description } = req.body;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Require!')
      }

      const slug = await Handler.stringToSlug(reason)
      const existingReason = await FeedbackReason.findByPk(id);

      if (!existingReason) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback reason not found!");
      }

      // Check if new slug already exists (excluding current record)
      if (slug && slug !== existingReason.slug) {
        const duplicateSlug = await FeedbackReason.findOne({
          where: {
            slug,
            id: { [Op.ne]: id }
          }
        });

        if (duplicateSlug) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Feedback reason already exists!");
        }
      }

      const updateData: any = {};
      if (reason) updateData.reason = reason;
      if (slug) updateData.slug = slug;
      if (description !== undefined) updateData.description = description || null;

      await existingReason.update(updateData);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback reason updated successfully!", existingReason);

    } catch (error: any) {
      console.error("Update reason error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteReasonService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Require!')
      }

      const reason = await FeedbackReason.findByPk(id);

      if (!reason) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback reason not found!");
      }

      await reason.destroy();
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback reason deleted successfully!", null);

    } catch (error: any) {
      console.error("Delete reason error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getDropdownReasonsService(req: any) {
    try {

      const reasons = await FeedbackReason.findAll({
        attributes: ['id', 'reason', 'slug'],
        order: [['reason', 'ASC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Dropdown reasons retrieved successfully!", reasons);

    } catch (error: any) {
      console.error("Get dropdown reasons error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new FeedbackReasonService();