import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { HelpSupportFeedback, FeedbackStatus } from "../../models/help_support_feedback";
import { FeedbackReason } from "../../models/feedback_reason";
import { Users } from "../../models/users";
import { Op } from 'sequelize';

class HelpSupportFeedbackService {

  // Get all feedbacks (Admin)
  async getAllFeedbacksService(req: any) {
    try {
      const { page_no = 1, limit = 10, status, search } = req.query;

      const whereClause: any = {};
      if (status) {
        whereClause.status = status;
      }

      const feedbacks = await HelpSupportFeedback.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: FeedbackReason,
            as: 'reason',
            attributes: ['id', 'reason', 'slug'],
            ...(search && {
              where: {
                reason: { [Op.like]: `%${search}%` }
              }
            })
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode'],
            ...(search && {
              where: {
                [Op.or]: [
                  { name: { [Op.like]: `%${search}%` } },
                  { email: { [Op.like]: `%${search}%` } },
                  { mobile: { [Op.like]: `%${search}%` } }
                ]
              }
            })
          }
        ],
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "All feedbacks retrieved successfully!", feedbacks);

    } catch (error: any) {
      console.error("Get all feedbacks error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // Get feedback by ID
  async getFeedbackByIdService(req: any) {
    try {
      const { id } = req.params;

      if(!id){
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Require!')
      }

      const feedback = await HelpSupportFeedback.findByPk(id, {
        include: [
          {
            model: FeedbackReason,
            as: 'reason',
            attributes: ['id', 'reason', 'slug', 'description']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          }
        ]
      });

      if (!feedback) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback not found!");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback retrieved successfully!", feedback);

    } catch (error: any) {
      console.error("Get feedback by ID error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // Update feedback status (Admin)
  async updateFeedbackStatusService(req: any) {
    try {
      const { id, status, admin_response } = req.body;

      const feedback = await HelpSupportFeedback.findByPk(id);

      if (!feedback) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback not found!");
      }

      const updateData: any = { status };
      if (admin_response !== undefined) {
        updateData.admin_response = admin_response || null;
      }

      await feedback.update(updateData);

      // Fetch updated feedback with relations
      const updatedFeedback = await HelpSupportFeedback.findByPk(id, {
        include: [
          {
            model: FeedbackReason,
            as: 'reason',
            attributes: ['id', 'reason', 'slug']
          },
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          }
        ]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback status updated successfully!", updatedFeedback);

    } catch (error: any) {
      console.error("Update feedback status error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // Delete feedback (Admin)
  async deleteFeedbackService(req: any) {
    try {
      const { id } = req.params;

      if(!id){
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id Require!')
      }

      const feedback = await HelpSupportFeedback.findByPk(id);

      if (!feedback) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback not found!");
      }

      await feedback.destroy();
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback deleted successfully!", null);

    } catch (error: any) {
      console.error("Delete feedback error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new HelpSupportFeedbackService();