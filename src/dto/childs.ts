import { IsEnum, IsNotEmpty, IsNumber, IsString } from "class-validator";

export class getJvBrokerClient {

  @IsNotEmpty()
  @IsNumber()
  broker_id?: string;

}

export class getAllClients {

  @IsNotEmpty()
  @IsString()
  @IsEnum(['NORMAL', 'PRO'])
  mode?: string;

}

export class getClientBroker {

  @IsNotEmpty()
  @IsString()
  @IsEnum(['NORMAL', 'PRO'])
  mode?: string;

  @IsNotEmpty()
  @IsNumber()
  client_id?: number;

}