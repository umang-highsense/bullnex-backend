import { IsNotEmpty, IsNumber, IsOptional, IsString, Matches } from "class-validator";

export class createSegmentTime {

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'start_time must be in 24-hour format (HH:mm)' })
  start_time?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'end_time must be in 24-hour format (HH:mm)' })
  end_time?: string;

}

export class updateSegmentTime {

  @IsNotEmpty()
  @IsNumber()
  id?: number;

  @IsNotEmpty()
  @IsNumber()
  market_id?: number;

  @IsNotEmpty()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'start_time must be in 24-hour format (HH:mm)' })
  start_time?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'end_time must be in 24-hour format (HH:mm)' })
  end_time?: string;

}