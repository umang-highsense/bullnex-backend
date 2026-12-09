import { IsEmail, IsNotEmpty, IsIn, Min, IsDateString, ValidateNested, IsOptional, IsBoolean, IsInt, IsNumber, IsString, IsArray, Max, IsEnum, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { BrokerageType, ExchangeType, ScriptType } from '../models/brokeragedetails';
import { LQVType } from '../models/margindetails';

///mys

export class AccountSettingDTO {
  @IsNotEmpty()
  @IsString()
  accountname!: string;

  @IsNotEmpty()
  @IsString()
  accountcode!: string;

  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  password!: string;

  @IsOptional()
  @IsString()
  userNotes!: string;

  @IsNotEmpty()
  @IsNumber()
  accountType!: number;

  // @IsNotEmpty()
  @IsOptional()
  @IsNumber()
  show_weekly_bill?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  account_limit?: number;

  @IsIn(['CREDIT', 'DEBIT'])
  transaction_type!: 'CREDIT' | 'DEBIT';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  my_partnership?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  downline_partnership?: number;

  @IsOptional()
  @IsArray()
  @IsIn(["NSE", "MCX", "NOPT", "MOPT", "NCDS", "FOREX", "COMEX", "GLOBAL"], { each: true })
  market_access?: string[];


  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  openingBalance?: number;

  // @IsOptional()
  // @IsArray()
  // @ArrayNotEmpty()
  // @ArrayUnique()
  // @Type(() => Number)
  // @IsInt({ each: true })
  // role_permission?: number[];
}

export class UserSettingDTO {
  @IsOptional()
  @IsBoolean()
  order_between_high_low?: boolean;

  @IsOptional()
  @IsBoolean()
  intraday_auto_square_up?: boolean;

  @IsOptional()
  @IsBoolean()
  m2m_linked_with_ledger?: boolean;

  @IsOptional()
  @IsBoolean()
  only_position_squareoff?: boolean;

  @IsOptional()
  @IsBoolean()
  band_script_allow?: boolean;

  @IsOptional()
  @IsBoolean()
  new_expiry_not_work?: boolean;

  @IsOptional()
  @IsBoolean()
  rollover_when_account_stuere_mode?: boolean;

  @IsOptional()
  @IsBoolean()
  btst_stbt_enable?: boolean;

  @IsOptional()
  @IsBoolean()
  apply_auto_square?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  order_limit_min?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  order_limit_max?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  alert_percentage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  beep_on_alert_percentage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  m2m_loss?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  m2m_profit?: number;

  @IsOptional()
  @IsString()
  expiry_date_time?: string;

  @IsOptional()
  @IsString()
  today_square_time?: string;

  @IsOptional()
  @IsString()
  tomorrow_square_time?: string;

  @IsOptional()
  @IsString()
  trade_square_time?: string;


  @IsOptional()
  @IsArray()
  @IsIn(["NSE", "MCX", "NOPT", "MOPT", "NCDS", "FOREX", "COMEX", "GLOBAL"], { each: true })
  market_access?: string[];



  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  segment_main_margin?: number;
}

export class BasicBrokerDetailDto {
  @IsNumber()
  broker_partnership!: number;

  @IsNumber()
  broker_id!: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class MarginLimitDetailDto {
  @IsEnum(ExchangeType)
  exchange!: ExchangeType;

  @IsNumber()
  margin_value!: number;

  @IsNumber()
  free_space!: number;

  @IsOptional()
  lqv_type!: string;

  @IsString()
  margin_type!: string;

  @IsOptional()
  @IsNumber()
  margin_lot_value!: number;

  @IsOptional()
  @IsNumber()
  margin_amount_value!: number;

  @IsOptional()
  @IsNumber()
  down_line_client_limit!: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarginLimitDto)
  margin_limits!: MarginLimitDto[];
}

export class OtherDetailsDto {
  @IsEnum(ExchangeType)
  exchange!: ExchangeType;

  @IsOptional()
  @IsString()
  min_rate_script_block?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsBoolean()
  allow_nse_scripts!: boolean;

  @IsBoolean()
  allow_mcx_scripts!: boolean;

  @IsBoolean()
  allow_nopt_scripts!: boolean;

  @IsBoolean()
  allow_ncds_scripts!: boolean;

  @IsBoolean()
  allow_mopt_scripts!: boolean;

  @IsBoolean()
  fresh_limit_allowed!: boolean;

  @IsBoolean()
  short_sell_allowed!: boolean;

  @IsBoolean()
  limit_order_allowed!: boolean;

  @IsBoolean()
  @IsOptional()
  allowed_quantity_trading!: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scripts!: string[];

  @IsNumber()
  no_of_script!: number;
}

export class CreateUser {

  @ValidateNested()
  @Type(() => AccountSettingDTO)
  account_setting!: AccountSettingDTO;

  // @ValidateNested()
  // @Type(() => UserSettingDTO)
  // user_setting!: UserSettingDTO;
  // user_setting required only if accountType is not Broker(7) and not Client(8)
  @ValidateIf(o => {
    const t = o.account_setting?.accountType;
    return t !== 7 && t !== 8;
  })
  @ValidateNested()
  @Type(() => UserSettingDTO)
  user_setting?: UserSettingDTO;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BasicBrokerDetailDto)
  broker_details?: BasicBrokerDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrokerageDetailDto)
  brokerageDetails!: BrokerageDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarginLimitDetailDto)
  margin_limits_details!: MarginLimitDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OtherDetailsDto)
  other_details!: OtherDetailsDto[];

}

export class UpdateUserDto {
  @ValidateNested()
  @Type(() => AccountSettingDTO)
  account_setting!: AccountSettingDTO;

  @ValidateIf(o => {
    const t = o.account_setting?.accountType;
    return t !== 7 && t !== 8;
  })
  @ValidateNested()
  @Type(() => UserSettingDTO)
  user_setting?: UserSettingDTO;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BasicBrokerDetailDto)
  broker_details?: BasicBrokerDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrokerageDetailDto)
  brokerageDetails!: BrokerageDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarginLimitDetailDto)
  margin_limits_details!: MarginLimitDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OtherDetailsDto)
  other_details!: OtherDetailsDto[];
}

export class createAdmin {

  @IsNotEmpty()
  @IsString()
  @IsEmail()
  email?: string;

  @IsNotEmpty()
  @IsString()
  username?: string;

  @IsNotEmpty()
  @IsString()
  password?: string;

}

export class logs {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;

  @IsOptional()
  @IsDateString()
  fromdate?: string;

  @IsOptional()
  @IsDateString()
  todate?: string;
}

export class updateSingleUser {

  @IsString()
  username?: string;

  @IsString()
  password?: string;

  @IsNotEmpty()
  @IsString()
  accountcode?: string;

}

export class getChildUserSettiing {

  @IsNotEmpty()
  @IsString()
  market_name!: string

  @IsNotEmpty()
  @IsNumber()
  user_id!: number

  @IsNotEmpty()
  @IsString()
  section!: string

}


//old
export class BrokerageScriptDto {

  @IsOptional()
  @IsNumber()
  id!: number;

  @IsEnum(ScriptType)
  selected_script!: ScriptType;

  @IsOptional()
  @IsString()
  specific_script_name!: string

  @IsNumber()
  delivery_comm!: number;

  @IsNumber()
  intraday_comm!: number;
}

export class BrokerDto {

  @IsOptional()
  @IsNumber()
  id!: number;

  @IsNumber()
  broker_id!: number;

  @IsNumber()
  delivery_comm!: number;

  @IsNumber()
  intraday_comm!: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrokerageScriptDto)
  script!: BrokerageScriptDto[];
}

export class BrokerageDetailDto {
  @IsEnum(ExchangeType)
  exchange!: ExchangeType;

  @IsOptional()
  @IsEnum(BrokerageType)
  brokerage_type!: BrokerageType;

  @IsNumber()
  delivery_comm!: number;

  @IsNumber()
  intraday_comm!: number;

  // @IsEnum(ScriptType)
  @IsOptional()
  @IsString()
  specific_script_name!: string;

  @IsOptional()
  @IsNumber()
  min_percentage_wise_brokerage!: number;

  @IsOptional()
  @IsNumber()
  min_lot_wise_brokerage!: number;

  @IsOptional()
  @IsNumber()
  min_fix_wise_brokerage!: number;

  @IsOptional()
  @IsNumber()
  min_brokrage_type_percentage_wise!: number;


  @IsOptional()
  @IsNumber()
  min_mcx_lot_wise_brokerage!: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrokerageScriptDto)
  global_script!: BrokerageScriptDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrokerDto)
  brokers!: BrokerDto[];
}

export class MarginLimitDto {
  @IsEnum(ScriptType)
  select_script!: ScriptType;

  @IsOptional()
  @IsString()
  specific_script_name?: string;

  @IsNumber()
  min_order!: number;

  @IsOptional()
  @IsString()
  lqv_type?: string;

  @IsOptional()
  @IsString()
  strike?: string;

  @IsNumber()
  max_order!: number;

  @IsNumber()
  position_limit!: number;
}





export class SaveBrokerageAndMarginDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrokerageDetailDto)
  brokerageDetails!: BrokerageDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarginLimitDetailDto)
  margin_limits_details!: MarginLimitDetailDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OtherDetailsDto)
  other_details!: OtherDetailsDto[];
}







export class AddUserRoleWiseDTO {
  @ValidateNested()
  @Type(() => AccountSettingDTO)
  account_setting!: AccountSettingDTO;

  // @ValidateNested()
  // @Type(() => UserSettingDTO)
  // user_setting!: UserSettingDTO;
  // user_setting required only if accountType is not Broker(7) and not Client(8)
  @ValidateIf(o => {
    const t = o.account_setting?.accountType;
    return t !== 7 && t !== 8;
  })
  @ValidateNested()
  @Type(() => UserSettingDTO)
  user_setting?: UserSettingDTO;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BasicBrokerDetailDto)
  broker_details?: BasicBrokerDetailDto[];

}




export class UpdateUserRoleWiseDTO {
  @IsOptional()
  @IsString()
  accountcode?: string;

  @IsOptional()
  @IsNumber()
  accountType?: number;

  @IsOptional()
  account_setting?: any;

  @IsOptional()
  user_setting?: any;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarginLimitDetailDto)
  margin_details?: MarginLimitDetailDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BasicBrokerDetailDto)
  broker_details?: BasicBrokerDetailDto[];
}



export class createSuperAdmin {

  @IsNotEmpty()
  @IsString()
  @IsEmail()
  email?: string;

  @IsNotEmpty()
  @IsString()
  username?: string;

  @IsNotEmpty()
  @IsString()
  password?: string;

}

export class updateUser {

  @IsString()
  username?: string;

  @IsString()
  password?: string;

  @IsNotEmpty()
  @IsString()
  accountcode?: string;

}

export class login {

  @IsNotEmpty()
  @IsString()
  accountcode?: string;

  @IsNotEmpty()
  @IsString()
  password?: string;

}

export class logout {
  @IsNotEmpty({ message: 'Device type is required' })
  @IsString({ message: 'Device type must be a string' })
  @IsIn(['web', 'app'], { message: 'Device type must be either web or app' })
  devicetype!: string;

  @IsNotEmpty({ message: 'Session key is required' })
  @IsString({ message: 'Session key must be a string' })
  sessionkey!: string;
}

export class getsameIpUsersAndOrders {

  @IsNotEmpty()
  @IsString()
  ip_address?: string;

  @IsOptional()
  @IsNumber()
  page_no?: number;

  @IsOptional()
  @IsNumber()
  limit?: number;

}