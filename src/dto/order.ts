import { IsBoolean, IsEnum, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class cancelOrder {

  @IsNotEmpty()
  @IsString()
  order_id?: string;

}

export class createOrder {

  @IsNotEmpty()
  @IsString()
  instrument_token?: string;

  @IsNotEmpty()
  @IsNumber()
  lot?: number;

  @IsNotEmpty()
  @IsString()
  order_type?: string;

  @IsNotEmpty()
  @IsString()
  order_mode?: string;

  @IsOptional()
  @IsNumber()
  limit_price?: number;

  @IsOptional()
  @IsNumber()
  client_id?: number;

  @IsOptional()
  @IsNumber()
  my_price?: number;

  @IsOptional()
  @IsNumber()
  quantity?: number;

  @IsOptional()
  @IsBoolean()
  brokerage?: boolean;

}

export class updateOrder {

  @IsNotEmpty()
  @IsNumber()
  id?: number;

  @IsNotEmpty()
  @IsNumber()
  lot?: number;

  @IsOptional()
  @IsNumber()
  limit_price?: number;

  @IsNotEmpty()
  @IsEnum(['MARKET', 'LIMIT'])
  order_mode?: string;

}