import { IsString, IsNotEmpty, IsInt, IsEnum, Min } from 'class-validator';

export class CreateBrokerRefreshDto {

  @IsNotEmpty({ message: 'Client ID is required' })
  @IsInt({ message: 'Client ID must be an integer' })
  @Min(1, { message: 'Client ID must be greater than 0' })
  client_id!: number;

  @IsNotEmpty({ message: 'Broker ID is required' })
  @IsInt({ message: 'Broker ID must be an integer' })
  @Min(1, { message: 'Broker ID must be greater than 0' })
  broker_id!: number;

  @IsNotEmpty({ message: 'Market ID is required' })
  @IsInt({ message: 'Market ID must be an integer' })
  @Min(1, { message: 'Market ID must be greater than 0' })
  market_id!: number;

  @IsNotEmpty({ message: 'Valan ID is required' })
  @IsInt({ message: 'Valan ID must be an integer' })
  @Min(1, { message: 'Valan ID must be greater than 0' })
  valan_id!: number;

  @IsNotEmpty({ message: 'Mode is required' })
  @IsEnum(['NORMAL', 'PRO'], { message: 'Mode must be either NORMAL or PRO' })
  mode!: string;

}

export class UpdateBrokerageDto {

    @IsNotEmpty({ message: 'broker_refresh_id is required' })
    @IsInt({ message: 'broker_refresh_id must be an integer' })
    @Min(1, { message: 'broker_refresh_id must be greater than 0' })
    broker_refresh_id!: number;
  
  }