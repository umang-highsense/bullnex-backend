import { IsNotEmpty, IsNumber, IsArray, ArrayNotEmpty, IsOptional } from "class-validator";

export class assignPermissionDto {

  @IsNotEmpty()
  @IsNumber()
  role_id?: number;

  // @IsArray()
  // @ArrayNotEmpty({ message: 'permission_ids must contain at least one item' })
  // @IsNumber({}, { each: true, message: 'Each permission_id must be a number' })
  // permission_ids!: number[];

  @IsOptional()
  @IsArray({ message: 'sub_permission_ids must be an array' })
  @IsNumber({}, { each: true, message: 'Each sub_permission_id must be a number' })
  sub_permission_ids?: number[];

}