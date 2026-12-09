import { 
  IsString, 
  IsNotEmpty, 
  MinLength, 
  MaxLength, 
  Matches, 
  IsOptional, 
  IsNumber, 
  IsInt, 
  IsPositive 
} from "class-validator";

export class CreateFeedbackReasonDto {

  @IsString({ message: 'Reason must be a string' })
  @IsNotEmpty({ message: 'Reason is required' })
  @MinLength(3, { message: 'Reason must be at least 3 characters' })
  reason!: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string | null;

}

export class UpdateFeedbackReasonDto {

  // @IsNumber({}, { message: 'ID must be a number' })
  // @IsInt({ message: 'ID must be an integer' })
  // @IsPositive({ message: 'ID must be positive' })
  // @IsNotEmpty({ message: 'ID is required' })
  // id!: number;

  @IsOptional()
  @IsString({ message: 'Reason must be a string' })
  @MinLength(3, { message: 'Reason must be at least 3 characters' })
  reason?: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string | null;

}

export class GetFeedbackReasonByIdDto {

  @IsNumber({}, { message: 'ID must be a number' })
  @IsInt({ message: 'ID must be an integer' })
  @IsPositive({ message: 'ID must be positive' })
  @IsNotEmpty({ message: 'ID is required' })
  id!: number;
  
}