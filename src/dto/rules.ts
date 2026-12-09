import { IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class createUpdateRules {

  @IsOptional()
  @IsNumber()
  id?: number;

  @IsNotEmpty()
  @IsString()
  description?: string;

}