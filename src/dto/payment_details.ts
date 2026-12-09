import { IsEnum, IsNotEmpty, IsOptional, IsString, IsInt, Min, IsNumberString, IsBoolean, IsNumber } from 'class-validator';
import { Column } from 'sequelize-typescript';

export class createGlobalUpiDto {

  @IsNotEmpty()
  @IsString()
  upi!: string;

}

export class updateGlobalUpiDto {

  @IsNotEmpty()
  @IsString()
  id!: number;

  @IsNotEmpty()
  @IsString()
  upi!: string;

}

export class updateGlobalUpiStatusDto {

  @IsNotEmpty()
  @IsNumber()
  id!: number;

  @IsNotEmpty()
  @IsBoolean()
  status!: boolean;

}

export class CreatePaymentDetailsDto {

  @Column
  @IsString()
  @IsNotEmpty()
  payment_mode!: string;

  @Column
  @IsString()
  @IsNotEmpty()
  upi!: string;

  @Column({ allowNull: true })
  @IsEnum(['active', 'inactive'])
  @IsOptional()
  status?: 'active' | 'inactive';

  @Column({ allowNull: true })
  @IsString()
  @IsOptional()
  image_path?: string;

  @Column({ allowNull: true })
  @IsInt()
  @IsOptional()
  created_by?: number;
}

export class createUserBankDetailsDto {

  @IsString()
  @IsNotEmpty()
  bank_name!: string;

  @IsNotEmpty()
  acount_number!: number;

  @IsString()
  @IsNotEmpty()
  ifsc_code!: string;

  @IsString()
  @IsNotEmpty()
  account_holder_name!: string;

  @IsBoolean()
  @IsOptional()
  is_default_account?: boolean;

}

export class addFundsDto {

  @IsNotEmpty()
  @IsString()
  amount!: number;

  @IsNotEmpty()
  @IsString()
  upi_id!: string;

  @IsOptional()
  @IsString()
  req_ref_no!: string;

}

export class updateUserBankDefaultStatusDto {

  @IsNotEmpty()
  @IsNumber()
  id!: number;

  @IsNotEmpty()
  @IsBoolean()
  is_default_account?: boolean;

}

export class processFundRequestDto {

  @IsNotEmpty()
  @IsNumber()
  id!: number;

  @IsOptional()
  @IsNumber()
  approved_amount!: number;

  @IsOptional()
  @IsString()
  comment?: string;

  @IsNotEmpty()
  @IsNumber()
  @IsEnum([1, 2], { message: 'Invalid type!' })
  type?: number;
  
}

export class withdrawFundsDto {

  @IsNotEmpty()
  @IsNumber()
  amount!: number;

  @IsNotEmpty()
  @IsString()
  @IsEnum(['BANK', 'UPI'], { message: 'Invalid payment method!' })
  payment_method!: string;

  @IsOptional()
  @IsString()
  upi!: string;

  @IsOptional()
  @IsNumber()
  bank_id!: number;

}

export class processWithdrawFundRequestDto {

  @IsNotEmpty()
  @IsNumber()
  id!: number;

  @IsOptional()
  @IsString()
  comment?: string;

  @IsNotEmpty()
  @IsNumber()
  @IsEnum([1, 2], { message: 'Invalid type!' })
  type?: number;
}