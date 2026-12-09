import { IsBoolean, IsDate, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsTimeZone, Matches } from "class-validator";

export class createManualTradesDto {

  @IsNotEmpty()
  @IsString()
  @IsEnum(['BUY', 'SELL', 'BF', 'CF'], { message: 'Invalid trade_type!' })
  trade_type?: string;

  @IsNotEmpty()
  @IsString()
  @IsEnum(['NORMAL', 'PRO'], { message: 'Invalid mode!' })
  mode?: string;

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  trading_symbol?: string;

  // @IsNotEmpty()
  // @IsNumber()
  // lot_size?: number;

  @IsNotEmpty()
  @IsNumber()
  lot_size?: number;

  @IsNotEmpty()
  @IsNumber()
  price?: number;

  @IsNotEmpty()
  @IsNumber()
  client_id?: number;

  @IsNotEmpty()
  @IsBoolean()
  brokerage?: boolean;

  @IsNotEmpty()
  @IsBoolean()
  price_between_high_low?: boolean;

  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'start_date must be in YYYY-MM-DD format', })
  start_date?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'trade_time must be in HH:mm 24-hour format', })
  trade_time?: string;

}