import { RES_STATUS, RES_MESSAGE, STATUS_CODE } from '../../common/satusMessageCode';
import Handler from '../../common/handler';
import db_config from '../../config';
import { UserWallet } from '../../models/user_wallet';
import { GlobalUpis } from '../../models/global_upis';
import { Users } from '../../models/users';
import { UserBankDetails } from '../../models/user_bank_details';
import moment from 'moment'
import { FundRequests } from '../../models/fund_requests';
import { Op, Sequelize } from 'sequelize'
import { UserLedger } from '../../models/user_ledger';
import { UserWalletHistory } from '../../models/user_wallet_history';
import { UserLedgerHistory } from '../../models/user_ledger_history';
import { WithdrawRequests } from '../../models/withdraw_requests';
import { CashDepositeEntry } from '../../models/cash_deposite_entry';

class PaymentDetailsService {

  static async createGlobalUpisService(req: any) {
    try {
      const { upi } = req.body;
      const { key = null } = req?.file || {}

      if (!key) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'file require!')
      }

      const find_exists = await GlobalUpis.findOne({ where: { upi }, raw: true })

      if (find_exists) {

        if (!find_exists.is_active) {
          await GlobalUpis.update({ is_active: true, file: key }, { where: { upi } })
          return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Upi add successfully!', null);
        }

        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Upi Aleready Exists!')
      }

      let obj: any = { user_id: req?.user?.id, upi, file: key }
      const save = await GlobalUpis.create(obj)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Upi add successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getAllGlobalUpiService(req: any) {
    try {

      let { page_no = 1, limit = 10 } = req.query;

      const upis = await GlobalUpis.findAndCountAll({
        attributes: ['id', 'upi', 'is_active', await Handler.concateFilePath('file')],
        include: [
          {
            model: Users,
            as: 'creator',
            attributes: ['id', 'username', 'accountcode']
          }
        ],
        order: [['id', 'ASC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', upis);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getGlobalUpiByIdService(req: any) {
    try {

      let { id } = req.params;

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'id require!')
      }

      const upis = await GlobalUpis.findOne({
        where: { id },
        attributes: ['id', 'upi', 'is_active', [Sequelize.literal(`CONCAT('${db_config.IMAGE_BASE_URL}', file)`), 'file']],
        include: [
          {
            model: Users,
            as: 'creator',
            attributes: ['id', 'username', 'accountcode']
          }
        ]
      })

      if (!upis) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'record not found!')
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', upis);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async updateGlobalUpiService(req: any) {
    try {

      let { id, upi } = req.body;
      let { key = null } = req?.file || {}

      const find_record = await GlobalUpis.findOne({ where: { id }, raw: true })

      if (!find_record) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'record not found!')
      }

      const find_exists = await GlobalUpis.findOne({ where: { upi }, raw: true })

      if (!find_exists) {
        await GlobalUpis.update({ upi, ...(key && { file: key }) }, { where: { id } })
        return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'record update successfully!', null);
      }

      if (find_exists) {

        if (find_exists.id != id) {
          if (!find_exists.is_active) {
            await GlobalUpis.update({ is_active: true, ...(key && { file: key }) }, { where: { upi } })
            return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'record update successfully!', null);
          }

          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "record alerady exists!")
        }

        await GlobalUpis.update({ upi, ...(key && { file: key }) }, { where: { id } })

      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'record update successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async updateGlobalUpiStatusService(req: any) {
    try {

      let { id, status } = req.body;

      const find_exists = await GlobalUpis.findOne({ where: { id }, raw: true })

      if (!find_exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'record not found!')
      }

      await GlobalUpis.update({ is_active: status }, { where: { id } })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'record update successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getGlobalUpiRandomService(req: any) {
    try {

      let { next = null } = req.query;
      next = next ? parseInt(next) : null

      const { count, rows } = await GlobalUpis.findAndCountAll({ attributes: ['id', 'upi', [Sequelize.literal(`CONCAT('${db_config.IMAGE_BASE_URL}', file)`), 'file']], where: { is_active: true }, order: [['createdAt', 'ASC']], raw: true })
      let first_id = rows[0].id
      let last_id = rows[rows.length - 1].id
      let next_id = first_id;

      if (next == null) {
        next = first_id
      }

      if (next == last_id || next == null) {
        next_id = first_id
      }

      const currentIndex = rows.findIndex(el => el.id == next);

      if (currentIndex !== -1 && currentIndex < rows.length - 1) {
        next_id = rows[currentIndex + 1].id;
      }

      const find_one = await rows.find((el) => el.id == next)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', { ...find_one, next_id });

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async createUserBankDetailsService(req: any) {
    try {
      const { bank_name, acount_number, ifsc_code, account_holder_name, is_default_account } = req.body;

      const find_exists = await UserBankDetails.findOne({ where: { user_id: req.user?.id, acount_number, ifsc_code }, raw: true })

      if (find_exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Account alerady exists!')
      }

      if (is_default_account) {
        await UserBankDetails.update({ is_default_account: false }, { where: { user_id: req?.user?.id } })
      }

      let obj: any = { bank_name, user_id: req?.user?.id, acount_number, ifsc_code, account_holder_name, is_default_account }
      const save = await UserBankDetails.create(obj)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Account add successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getAllUserBankDetailsService(req: any) {
    try {

      const accounts = await UserBankDetails.findAll({ where: { user_id: req?.user?.id }, order: [['createdAt', 'ASC']], raw: true })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Account get successfully!', accounts);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async updateDefaultUserBankDetailsService(req: any) {
    try {

      const { id, is_default_account } = req.body

      const find_exists = await UserBankDetails.findOne({ where: { id, user_id: req?.user?.id }, raw: true })

      if (!find_exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Account not exists!")
      }

      if (is_default_account) {
        await UserBankDetails.update({ is_default_account: false }, { where: { is_default_account: true, user_id: req.user?.id } })
      }

      await UserBankDetails.update({ is_default_account }, { where: { id } })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Default status update successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async deleteUserBankDetailsService(req: any) {
    try {

      const { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'id require!')
      }

      const find_exists = await UserBankDetails.findOne({ where: { id, user_id: req?.user?.id }, raw: true })

      if (!find_exists) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Account not found!")
      }

      await UserBankDetails.destroy({ where: { id } })
      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Account delete successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async addFundsService(req: any) {
    try {

      const { amount, req_ref_no = null, upi_id } = req.body
      const { key = null } = req?.file || {}
      const date = moment().format('YYYY-MM-DD')

      if (!key) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'screenshort require!')
      }

      const find_upi = await GlobalUpis.findOne({ where: { id: upi_id } })

      if (!find_upi) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "upi not found!")
      }

      let obj: any = { user_id: req?.user?.id, upi_id, amount, req_ref_no, file: key, date }
      await FundRequests.create(obj)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Request sent successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getUserRequestsService(req: any) {
    try {

      let { status = null, start_date = null, end_date = null } = req.query
      status = status ? await Handler.capitalizeFirstLetter(status) : null

      let where: any = {}

      if (status) {
        if (!['Pending', 'Success', 'Failed'].includes(status)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid status!")
        }
        where.status = status
      }

      if (start_date && end_date && start_date !== end_date) {
        if (!moment(start_date).isBefore(moment(end_date))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
        }
      }

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      const history = await FundRequests.findAndCountAll({
        where: { user_id: req.user?.id, ...where },
        order: [['createdAt', 'ASC']],
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Request fetch successfully!', history);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getRequestsService(req: any) {
    try {

      let { status = null, start_date = null, end_date = null, page_no = 1, limit = 10 } = req.query
      status = status ? await Handler.capitalizeFirstLetter(status) : null

      let where: any = {}

      if (status) {
        if (!['Pending', 'Success', 'Failed'].includes(status)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid status!")
        }
        where.status = status
      }

      if (start_date && end_date && start_date !== end_date) {
        if (!moment(start_date).isBefore(moment(end_date))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
        }
      }

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      const history = await FundRequests.findAndCountAll({
        where: { ...where },
        attributes: ['id', 'user_id', 'upi_id', 'amount', 'approved_amount', 'req_ref_no', 'date', 'comment', 'status', [Sequelize.literal(`CONCAT('${db_config.IMAGE_BASE_URL}', file)`), 'file']],
        include: [
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'accountcode', 'username']
          }
        ],
        order: [['createdAt', 'ASC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Request fetch successfully!', history);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async processRequestsService(req: any) {
    try {

      let { id, type, comment = null, approved_amount = null } = req.body

      const find_request = await FundRequests.findOne({ where: { id, status: 'Pending' }, raw: true })

      if (!find_request) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Request not found!')
      }

      const find_user = await Users.findOne({ where: { id: find_request?.user_id }, raw: true })

      if (!find_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
      }

      if (type == 1) {

        if (!approved_amount) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Approved amount require!")
        }

        await FundRequests.update({ status: 'Success', approved_amount }, { where: { id } })

        const find_wallet: any = await UserWallet.findOne({ where: { user_id: find_request.user_id }, raw: true })
        const find_ledger: any = await UserLedger.findOne({ where: { user_id: find_request.user_id }, raw: true })

        let wallet_balance = parseFloat(find_wallet?.balance) + parseFloat(approved_amount)
        let ledger_balance = parseFloat(find_ledger?.balance) + parseFloat(approved_amount)
        let wallet_history = { user_id: find_request.user_id, amount: approved_amount, transaction_type: 'CREDIT', description: `Payment Request Accepted!`, mode: find_user.mode }
        let ledger_history = { user_id: find_request.user_id, amount: approved_amount, transaction_type: 'CREDIT', description: `Payment Request Accepted!`, mode: find_user.mode }

        await UserWalletHistory.create(wallet_history)
        await UserLedgerHistory.create(ledger_history)
        await UserWallet.update({ balance: wallet_balance }, { where: { user_id: find_request.user_id } })
        await UserLedger.update({ balance: ledger_balance }, { where: { user_id: find_request.user_id } })

        let date = await moment().format('YYYY-MM-DD')
        let cash_deposite_entry: any = { to_account_id: find_request?.user_id, date, payment_mode: 'cash', amount: approved_amount, remark: `Deposite Request Accepted!`, type: 'receive', ip_address: req?.ip_address, created_by: req.user?.id }
        await CashDepositeEntry.create(cash_deposite_entry)

      } else {
        await FundRequests.update({ status: 'Failed', comment }, { where: { id } })
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Operation create successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async withdrawFundService(req: any) {
    try {

      let { amount, payment_method, upi = null, bank_id = null } = req.body

      if (bank_id) {
        const find_bank = await UserBankDetails.findOne({ where: { id: bank_id, user_id: req?.user?.id } })

        if (!find_bank) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "bank details not found!")
        }
      }

      if (payment_method === 'UPI') {
        bank_id = null
        if (!upi) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "upi details require!")
        }
      } else {
        upi = null
        if (!bank_id) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "bank details require!")
        }
      }

      const find_wallet: any = await UserWallet.findOne({ where: { user_id: req?.user?.id }, raw: true })

      if (parseFloat(amount) > parseFloat(find_wallet.balance)) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'You do not have enough balance in your account')
      }

      let obj: any = { user_id: req?.user?.id, bank_id, upi, payment_method, amount, date: await moment().format('YYYY-MM-DD') }
      await WithdrawRequests.create(obj)

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Request sent successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getWithdrawUserRequestsService(req: any) {
    try {

      let { status = null, start_date = null, end_date = null } = req.query
      status = status ? await Handler.capitalizeFirstLetter(status) : null

      let where: any = {}

      if (status) {
        if (!['Pending', 'Success', 'Failed'].includes(status)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid status!")
        }
        where.status = status
      }

      if (start_date && end_date && start_date !== end_date) {
        if (!moment(start_date).isBefore(moment(end_date))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
        }
      }

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      const history = await WithdrawRequests.findAndCountAll({
        where: { user_id: req.user?.id, ...where },
        order: [['createdAt', 'ASC']],
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Request fetch successfully!', history);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getWithdrawUserRequestsByIdService(req: any) {
    try {

      let { id } = req.params

      if (!id) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "id require!")
      }

      const request = await WithdrawRequests.findOne({
        where: { id },
        include: [
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'username', 'accountcode']
          },
          {
            model: UserBankDetails,
            as: 'bank_detail',
          }
        ]
      })

      if (!request) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "requests not found!")
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'data fetch successfully!', request);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async getWithdrawRequestsService(req: any) {
    try {

      let { status = null, start_date = null, end_date = null, page_no = 1, limit = 10 } = req.query
      status = status ? await Handler.capitalizeFirstLetter(status) : null

      let where: any = {}

      if (status) {
        if (!['Pending', 'Success', 'Failed'].includes(status)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Invalid status!")
        }
        where.status = status
      }

      if (start_date && end_date && start_date !== end_date) {
        if (!moment(start_date).isBefore(moment(end_date))) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, "Start Date Always Less Than By End Date!")
        }
      }

      if (start_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();

        where.createdAt = {
          [Op.gte]: startOfDay,
        };
      }

      if (end_date) {
        const startOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.lte]: startOfDay,
        };
      }

      if (start_date && end_date) {
        const startOfDay = moment(start_date).startOf("day").toDate();
        const endOfDay = moment(end_date).endOf("day").toDate();

        where.createdAt = {
          [Op.between]: [startOfDay, endOfDay],
        };
      }

      const history = await WithdrawRequests.findAndCountAll({
        include: [
          {
            model: Users,
            as: 'user',
            attributes: ['id', 'accountcode', 'username']
          },
          {
            model: UserBankDetails,
            as: 'bank_detail',
          }
        ],
        where: { ...where },
        order: [['createdAt', 'ASC']],
        offset: (parseInt(page_no) - 1) * parseInt(limit),
        limit: parseInt(limit)
      })

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Request fetch successfully!', history);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

  static async processWithdrawRequestsService(req: any) {
    try {

      let { id, type, comment = null } = req.body

      const find_request: any = await WithdrawRequests.findOne({ where: { id, status: 'Pending' }, raw: true })

      if (!find_request) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'Request not found!')
      }

      const find_user = await Users.findOne({ where: { id: find_request?.user_id }, raw: true })

      if (!find_user) {
        return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not found!')
      }

      if (type == 1) {

        await WithdrawRequests.update({ status: 'Success' }, { where: { id } })

        const find_wallet: any = await UserWallet.findOne({ where: { user_id: find_request.user_id }, raw: true })
        const find_ledger: any = await UserLedger.findOne({ where: { user_id: find_request.user_id }, raw: true })

        if (parseFloat(find_request.amount) > parseFloat(find_wallet.balance)) {
          return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, 'User not have enough balance in your account')
        }

        let wallet_balance = parseFloat(find_wallet?.balance) - parseFloat(find_request.amount)
        let ledger_balance = parseFloat(find_ledger?.balance) - parseFloat(find_request.amount)
        let wallet_history = { user_id: find_request.user_id, amount: find_request.amount, transaction_type: 'DEBIT', description: `Withdraw Request Accepted!`, mode: find_user.mode }
        let ledger_history = { user_id: find_request.user_id, amount: find_request.amount, transaction_type: 'DEBIT', description: `Withdraw Request Accepted!`, mode: find_user.mode }

        await UserWalletHistory.create(wallet_history)
        await UserLedgerHistory.create(ledger_history)
        await UserWallet.update({ balance: wallet_balance }, { where: { user_id: find_request.user_id } })
        await UserLedger.update({ balance: ledger_balance }, { where: { user_id: find_request.user_id } })

        let date = await moment().format('YYYY-MM-DD')
        let cash_deposite_entry: any = { to_account_id: find_request?.user_id, date, payment_mode: 'cash', amount: find_request.amount, remark: `Withdraw Request Accepted!`, type: 'payment', ip_address: req?.ip_address, created_by: req.user?.id }
        await CashDepositeEntry.create(cash_deposite_entry)

      } else {
        await WithdrawRequests.update({ status: 'Failed', comment }, { where: { id } })
      }

      return Handler.Success(RES_STATUS.E1, STATUS_CODE.EC200, 'Operation create successfully!', null);

    } catch (err: any) {
      console.error('Error:', err);
      return Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, RES_MESSAGE.EM500);
    }
  }

}

export default PaymentDetailsService;
