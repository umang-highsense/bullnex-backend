import { IsOptional, IsInt, Min, IsString, IsArray, ArrayMinSize, IsBoolean, IsNotEmpty, IsEnum, IsDateString } from "class-validator";
import { Type } from "class-transformer";
import Joi from "joi";

export class users_dto {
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
  @IsString()
  search?: string;
}

export class account_types_dto {
  @IsOptional()
  @IsString()
  status?: string;
}

export class market_access_dto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  accessIds!: number[];
}

export class system_settings_dto {
  // Can add any query params if needed
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  includePermissions?: boolean;
}

// For PUT /account-limit/:userId
export class account_limit_dto {
  @IsInt()
  @Min(0, { message: 'Limit must be a positive number or zero' })
  @Type(() => Number)
  newLimit!: number;
}

// For the userId param validation
export class user_id_param_dto {
  @IsInt()
  @Min(1, { message: 'User ID must be a positive integer' })
  @Type(() => Number)
  userId!: number;
}
export class createNotificationMarquee {
  @IsArray()
  @ArrayMinSize(1, { message: "At least one account_type is required" })
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  account_type!: number[];

  @IsEnum(['Notification', 'Marquee'], { message: "type must be either 'Notification' or 'Marquee'" })
  type!: 'Notification' | 'Marquee';

  @IsString()
  @IsNotEmpty({ message: "title is required" })
  title!: string;

  @IsString()
  @IsNotEmpty({ message: "message is required" })
  message!: string;

  @IsEnum(['Normal', 'Pro'], { message: "mode must be either 'Normal' or 'Pro'" })
  mode!: 'Normal' | 'Pro';

  @IsDateString({}, { message: "start_date must be a valid ISO date string" })
  start_date!: Date;

  @IsDateString({}, { message: "end_date must be a valid ISO date string" })
  end_date!: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  created_by?: number;

  @IsOptional()
  @IsString()
  ip_address?: string;

}


export const market_access_options_dto = Joi.object().unknown(false);
