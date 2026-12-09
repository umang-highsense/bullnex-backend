import { IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class updateStatusDto {

  @IsNotEmpty()
  @IsBoolean()
  status?: string;

}

export class updateScriptNameDto {

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  script_name?: string;

  @IsNotEmpty()
  @IsString()
  script_new_name?: string;

}

export class updateScriptDto {

  @IsNotEmpty()
  @IsNumber()
  market_access_id?: number;

  @IsNotEmpty()
  @IsNumber()
  lot_size?: number;

  @IsNotEmpty()
  @IsNumber()
  id?: number;

}

export class blockScriptUserWiseDto {

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  script_name?: string;

  @IsNotEmpty()
  @IsNumber()
  master_id?: number;

  @IsOptional()
  @IsNumber()
  client_id?: number;

}