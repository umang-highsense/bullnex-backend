import { IsNotEmpty, IsNumber, IsOptional, IsString, Matches } from "class-validator";

export class createValanDto {

  @IsOptional()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  name?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'start_date must be in YYYY-MM-DD format', })
  start_date?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'end_date must be in YYYY-MM-DD format', })
  end_date?: string;

}

export class getUplineBillDto {

  @IsNotEmpty()
  @IsNumber()
  user_id?: number;

  @IsNotEmpty()
  @IsNumber()
  valan_id?: number;

}

export class getValanUserListDto {

  @IsNotEmpty()
  @IsNumber()
  valan_id?: number;

}
export class getUserReportDto {

  @IsNotEmpty()
  @IsNumber()
  user_id?: number;

  @IsNotEmpty()
  @IsNumber()
  valan_id?: number;

}

export class getScriptWiseBill {

  @IsNotEmpty()
  @IsNumber()
  valan_id?: number;

  @IsOptional()
  @IsNumber()
  user_id?: number;

}