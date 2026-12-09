import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class createJv {

  @IsNotEmpty()
  @IsNumber()
  from_account_id?: number;

  @IsNotEmpty()
  @IsNumber()
  to_account_id?: number;

  @IsNotEmpty()
  @IsString()
  date?: string;

  @IsNotEmpty()
  @IsNumber()
  amount?: number;

  @IsNotEmpty()
  @IsString()
  remark?: string;

  @IsNotEmpty()
  @IsString()
  type?: string;

}

export class cashAndDeposite {

  @IsNotEmpty()
  @IsString()
  type?: string;

  @IsNotEmpty()
  @IsString()
  payment_mode?: string;

  @IsNotEmpty()
  @IsString()
  date?: string;

  @IsNotEmpty()
  @IsNumber()
  to_account_id?: number;

  @IsNotEmpty()
  @IsNumber()
  amount?: number;

  @IsNotEmpty()
  @IsString()
  remark?: string;

}

export class cashAndDepositeReplica {

  @IsNotEmpty()
  @IsString()
  type?: string;

  @IsNotEmpty()
  @IsString()
  payment_mode?: string;

  @IsOptional()
  @IsNumber()
  broker_id?: number;

  @IsOptional()
  @IsBoolean()
  replica?: boolean;

  @IsNotEmpty()
  @IsString()
  date?: string;

  @IsNotEmpty()
  @IsNumber()
  client_id?: number;

  @IsNotEmpty()
  @IsNumber()
  amount?: number;

  @IsNotEmpty()
  @IsString()
  remark?: string;

}

export class createJvBroker {

  @IsNotEmpty()
  @IsNumber()
  broker_id?: number;

  @IsNotEmpty()
  @IsArray()
  @IsNumber({}, { each: true })
  clients_ids?: number[];

}

export class getJvBrokerHistoryClients {

  @IsNotEmpty()
  @IsNumber()
  id?: number;

  @IsOptional()
  @IsNumber()
  page_no?: number;

  @IsOptional()
  @IsNumber()
  limit?: number;

}