import { IsDecimal, IsEnum, IsNotEmpty, IsNumber, IsString } from "class-validator";

export class setMasterWiseQty {

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  script_name?: string;

  @IsNotEmpty()
  @IsNumber()
  master_id?: number;

  @IsNotEmpty()
  @IsNumber()
  client_id?: number;

  @IsNotEmpty()
  @IsString()
  @IsEnum(['VALUE', 'LOT', 'QTY'])
  selected_type?: string;

  @IsNotEmpty()
  @IsNumber()
  max_order?: number;

  @IsNotEmpty()
  @IsNumber()
  position_limit?: number;

}

export class updateMasterWiseQty {

  @IsNotEmpty()
  @IsNumber()
  id?: number;

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  script_name?: string;

  @IsNotEmpty()
  @IsNumber()
  master_id?: number;

  @IsNotEmpty()
  @IsNumber()
  client_id?: number;

  @IsNotEmpty()
  @IsString()
  @IsEnum(['VALUE', 'LOT', 'QTY'])
  selected_type?: string;

  @IsNotEmpty()
  @IsNumber()
  max_order?: number;

  @IsNotEmpty()
  @IsNumber()
  position_limit?: number;

}