import { IsString, IsNotEmpty, MinLength, MaxLength, IsOptional, IsIn, IsNumber, IsInt, IsPositive } from "class-validator";

export class SubmitFeedbackDto {

  @IsNumber({ allowNaN: false }, { message: 'Reason ID must be a number' })
  @IsInt({ message: 'Reason ID must be an integer' })
  @IsPositive({ message: 'Reason ID must be positive' })
  @IsNotEmpty({ message: 'Reason is required' })
  reason_id!: number;

  @IsString({ message: 'Message must be a string' })
  @IsNotEmpty({ message: 'Message is required' })
  @MinLength(5, { message: 'Message must be at least 10 characters' })
  message!: string;

}

export class UpdateFeedbackStatusDto {

  @IsNumber({ allowNaN: false }, { message: 'ID must be a number' })
  @IsInt({ message: 'ID must be an integer' })
  @IsPositive({ message: 'ID must be positive' })
  @IsNotEmpty({ message: 'ID is required' })
  id!: number;

  @IsString({ message: 'Status must be a string' })
  @IsIn(['pending', 'in_progress', 'resolved', 'closed'], { message: 'Status must be one of: pending, in_progress, resolved, closed' })
  @IsNotEmpty({ message: 'Status is required' })
  status!: string;

  @IsOptional()
  @IsString({ message: 'Admin response must be a string' })
  admin_response?: string | null;

}

export class GetFeedbackByIdDto {

  @IsNumber({ allowNaN: false }, { message: 'ID must be a number' })
  @IsInt({ message: 'ID must be an integer' })
  @IsPositive({ message: 'ID must be positive' })
  @IsNotEmpty({ message: 'ID is required' })
  id!: number;
  
}