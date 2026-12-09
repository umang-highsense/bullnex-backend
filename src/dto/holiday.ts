import { IsNotEmpty, IsNumber, IsString } from "class-validator";

export class createHoliday {

  @IsNotEmpty()
  @IsString()
  holiday?: string;

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  session?: string;

  // @IsNotEmpty()
  // @IsString()
  // date?: string;

  @IsNotEmpty()
  @IsString()
  start_date?: string;

  @IsNotEmpty()
  @IsString()
  end_date?: string;

}