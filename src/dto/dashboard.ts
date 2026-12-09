import { IsArray, IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class createStockWatchListDto {

  @IsOptional()
  @IsNumber()
  id?: string;

  @IsNotEmpty()
  @IsNumber()
  instrument_token!: number;

}

export class createWatchListDto {

  @IsArray()
  @IsNotEmpty({ each: true })
  data!: createStockWatchListDto[];

}