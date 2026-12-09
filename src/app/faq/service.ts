import dotenv from "dotenv";
dotenv.config();
import { RES_MESSAGE, RES_STATUS, STATUS_CODE } from "../../common/satusMessageCode";
import Handler from "../../common/handler";
import { Faq } from "../../models/faq";
import { FaqOption } from "../../models/faq_options";
import { Op } from 'sequelize';

class FaqService {

  // ========== FAQ CRUD ==========

  async createFaqService(req: any) {
    try {
      const { title } = req.body;
      const slug = await Handler.stringToSlug(title);

      // Check if slug already exists
      const existingFaq = await Faq.findOne({ where: { slug } });
      if (existingFaq) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "FAQ with this title already exists!");
      }

      let obj: any = { title, slug }
      const faq = await Faq.create(obj);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "FAQ created successfully!", faq);

    } catch (error: any) {
      console.error("Create FAQ error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllFaqsService(req: any) {
    try {
      const { page_no = 1, limit = 10, search = '' } = req.query;

      const whereClause: any = {};
      if (search) {
        whereClause[Op.or] = [
          { title: { [Op.like]: `%${search}%` } },
          { slug: { [Op.like]: `%${search}%` } }
        ];
      }

      const faqs = await Faq.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: FaqOption,
            as: 'options',
            attributes: ['id', 'option', 'slug']
          }
        ],
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQs retrieved successfully!", faqs);

    } catch (error: any) {
      console.error("Get all FAQs error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getFaqByIdService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      const faq = await Faq.findByPk(id, {
        include: [
          {
            model: FaqOption,
            as: 'options',
            attributes: ['id', 'option', 'slug']
          }
        ]
      });

      if (!faq) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ not found!");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ retrieved successfully!", faq);

    } catch (error: any) {
      console.error("Get FAQ by ID error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateFaqService(req: any) {
    try {
      const { id, title } = req.body;

      const faq = await Faq.findByPk(id);

      if (!faq) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ not found!");
      }

      const updateData: any = {};
      if (title) {
        const slug = await Handler.stringToSlug(title);

        // Check if new slug already exists (excluding current record)
        if (slug !== faq.slug) {
          const duplicateSlug = await Faq.findOne({
            where: {
              slug,
              id: { [Op.ne]: id }
            }
          });

          if (duplicateSlug) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "FAQ with this title already exists!");
          }
        }

        updateData.title = title;
        updateData.slug = slug;
      }

      await faq.update(updateData);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ updated successfully!", faq);

    } catch (error: any) {
      console.error("Update FAQ error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteFaqService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      const faq = await Faq.findByPk(id);

      if (!faq) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ not found!");
      }

      // Delete associated options first
      await FaqOption.destroy({ where: { faq_id: id } });

      // Delete FAQ
      await faq.destroy();

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ deleted successfully!", null);

    } catch (error: any) {
      console.error("Delete FAQ error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  // ========== FAQ Option CRUD ==========

  async createFaqOptionService(req: any) {
    try {
      const { faq_id, option } = req.body;
      const slug = await Handler.stringToSlug(option);

      // Check if FAQ exists
      const faq = await Faq.findByPk(faq_id);
      if (!faq) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ not found!");
      }

      // Check if slug already exists for this faq_id
      const existingOption = await FaqOption.findOne({
        where: { slug, faq_id }
      });

      if (existingOption) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "FAQ option with this content already exists for this FAQ!");
      }

      let obj: any = { faq_id, option, slug }
      const faqOption = await FaqOption.create(obj);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC201, "FAQ option created successfully!", faqOption);

    } catch (error: any) {
      console.error("Create FAQ option error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getAllFaqOptionsService(req: any) {
    try {
      const { page_no = 1, limit = 10, faq_id } = req.query;

      const whereClause: any = {};
      if (faq_id) {
        whereClause.faq_id = faq_id;
      }

      const options = await FaqOption.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Faq,
            as: 'faq',
            attributes: ['id', 'title', 'slug']
          }
        ],
        limit: parseInt(limit),
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        order: [['createdAt', 'DESC']]
      });

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ options retrieved successfully!", options);

    } catch (error: any) {
      console.error("Get all FAQ options error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async getFaqOptionByIdService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      const option = await FaqOption.findByPk(id, {
        include: [
          {
            model: Faq,
            as: 'faq',
            attributes: ['id', 'title', 'slug']
          }
        ]
      });

      if (!option) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ option not found!");
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ option retrieved successfully!", option);

    } catch (error: any) {
      console.error("Get FAQ option by ID error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async updateFaqOptionService(req: any) {
    try {
      const { id, option } = req.body;

      const faqOption = await FaqOption.findByPk(id);

      if (!faqOption) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ option not found!");
      }

      const updateData: any = {};
      if (option) {
        const slug = await Handler.stringToSlug(option);

        // Check if new slug already exists for this faq_id (excluding current record)
        if (slug !== faqOption.slug) {
          const duplicateSlug = await FaqOption.findOne({
            where: {
              slug,
              faq_id: faqOption.faq_id,
              id: { [Op.ne]: id }
            }
          });

          if (duplicateSlug) {
            return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "FAQ option with this content already exists for this FAQ!");
          }
        }

        updateData.option = option;
        updateData.slug = slug;
      }

      await faqOption.update(updateData);

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ option updated successfully!", faqOption);

    } catch (error: any) {
      console.error("Update FAQ option error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  async deleteFaqOptionService(req: any) {
    try {
      const { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Id required!')
      }

      const option = await FaqOption.findByPk(id);

      if (!option) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC404, "FAQ option not found!");
      }

      await option.destroy();

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, "FAQ option deleted successfully!", null);

    } catch (error: any) {
      console.error("Delete FAQ option error:", error);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default new FaqService();