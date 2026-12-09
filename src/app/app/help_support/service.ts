import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../../common/satusMessageCode";
import Handler from "../../../common/handler";
import { HelpSupportFeedback, FeedbackStatus } from "../../../models/help_support_feedback";
import { FeedbackReason } from "../../../models/feedback_reason";
import { Users } from "../../../models/users";
import { Op } from 'sequelize';

class HelpSupportFeedbackService {

  // Get active feedback reasons for dropdown
  async getFeedbackReasonsDropdownService(req: any) {

    try {

      const reasons = await FeedbackReason.findAll({
        attributes: ['id', 'reason', 'slug'],
        order: [['reason', 'ASC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "Feedback reasons retrieved successfully!", reasons);

    } catch (error: any) {
      console.error("Get feedback reasons dropdown error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }

  }

  // Submit new feedback
  async submitFeedbackService(req: any) {

    try {
      const { reason_id, message } = req.body;
      const userId = req.user.id;

      // Check if reason exists
      const reason = await FeedbackReason.findByPk(reason_id);
      if (!reason) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "Feedback reason not found!");
      }

      const feedback = await HelpSupportFeedback.create({
        user_id: userId,
        reason_id,
        message,
        status: FeedbackStatus.PENDING
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "Feedback submitted successfully!", null);

    } catch (error: any) {
      console.error("Submit feedback error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // Get user's feedbacks
  async getUserFeedbacksService(req: any) {

    try {
      const userId = req.user.id;
      const { page_no = 1, limit = 10, status } = req.query;

      const whereClause: any = { user_id: userId };

      if (status) {
        whereClause.status = status;
      }

      const feedbacks = await HelpSupportFeedback.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: FeedbackReason,
            as: 'reason',
            attributes: ['id', 'reason', 'slug']
          }
        ],
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "User feedbacks retrieved successfully!", feedbacks);

    } catch (error: any) {
      console.error("Get user feedbacks error:", error);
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

}

export default new HelpSupportFeedbackService();