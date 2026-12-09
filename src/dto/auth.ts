import { IsIn, IsNotEmpty, IsString } from "class-validator";

export class login {

  @IsNotEmpty()
  @IsString()
  accountcode?: string;

  @IsNotEmpty()
  @IsString()
  password?: string;

}

export class logout {

  @IsNotEmpty({ message: 'Device type is required' })
  @IsString({ message: 'Device type must be a string' })
  @IsIn(['web', 'app'], { message: 'Device type must be either web or app' })
  devicetype!: string;

  @IsNotEmpty({ message: 'Session key is required' })
  @IsString({ message: 'Session key must be a string' })
  sessionkey!: string;

}

export class changePassword {

  @IsNotEmpty()
  @IsString()
  current_password?: string;

  @IsNotEmpty()
  @IsString()
  new_password?: string;

  @IsNotEmpty()
  @IsString()
  confirm_new_password?: string;

}