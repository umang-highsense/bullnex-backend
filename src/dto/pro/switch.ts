import { IsEnum, IsNotEmpty, IsString } from "class-validator";

export class switchMode {

  @IsNotEmpty()
  @IsString()
  @IsEnum(['NORMAL', 'PRO'], { message: 'Invalid Value!' })
  switch_to?: string;

}