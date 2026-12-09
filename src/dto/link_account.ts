import { IsEnum, IsIn, IsNotEmpty, IsString } from "class-validator";

export class createLinkAccountDto {

  @IsNotEmpty()
  @IsString()
  accountcode?: string;

  @IsNotEmpty()
  @IsString()
  password?: string;

  @IsNotEmpty()
  @IsString()
  @IsEnum(['web', 'mobile'])
  platform?: string;

}