import { IsArray, IsNotEmpty, IsNumber } from "class-validator";

export class cancelPosition {

  @IsNotEmpty()
  @IsNumber({}, { each: true })
  position_id?: number[];

}

export class rollOverPosition {

  @IsNotEmpty()
  @IsArray()
  @IsNumber({}, { each: true })
  position_ids?: number[];

}