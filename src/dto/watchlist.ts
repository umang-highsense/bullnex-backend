import { IsArray, IsNumber, IsNotEmpty } from "class-validator";

export class updateMarketStatus {

  @IsNotEmpty()
  @IsArray()
  @IsNumber({}, { each: true })
  market_ids?: number[];

}
