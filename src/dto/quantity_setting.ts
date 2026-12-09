import { IsString, Length, IsNotEmpty, IsInt, Min, IsNumber } from 'class-validator';

export class CreateQuantityDto {

    @IsNotEmpty({ message: 'market_id is required' })
    @IsInt({ message: 'market_id must be a number' })
    @Min(1, { message: 'market_id must be positive' })
    market_id!: number;

    @IsNotEmpty()
    @IsString()
    script_name!: string;

    @IsNotEmpty()
    @IsNumber()
    min_quantity!: number;

    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    max_quantity!: number;

    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    limit!: number;


}

export class UpdateQuantityDto {

    @IsNotEmpty({ message: 'id is required' })
    @IsInt({ message: 'id must be a number' })
    @Min(1, { message: 'id must be positive' })
    id!: number;

    @IsNotEmpty({ message: 'market_id is required' })
    @IsInt({ message: 'market_id must be a number' })
    @Min(1, { message: 'market_id must be positive' })
    market_id!: number;

    @IsNotEmpty()
    @IsString()
    script_name!: string;

    @IsNotEmpty()
    @IsNumber()
    min_quantity!: number;

    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    max_quantity!: number;

    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    limit!: number;


}