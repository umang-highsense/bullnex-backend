import { IsString, IsOptional, Length, IsNotEmpty, IsInt, Min, Max, ValidateIf } from 'class-validator';

// ========== FAQ DTOs ==========

export class CreateFaqDto {

    @IsString({ message: 'Title is required' })
    @Length(3, 255, {
        message: (args) => {
            if (args.value === undefined || args.value === null || args.value === '') return 'Title is required';
            if (args.value.length < 3) return 'Title must be at least 3 characters';
            if (args.value.length > 255) return 'Title cannot exceed 255 characters';
            return 'Invalid title';
        }
    })
    title!: string;

}

export class UpdateFaqDto {

    @IsNotEmpty({ message: 'ID is required' })
    @IsInt({ message: 'ID must be a number' })
    @Min(1, { message: 'ID must be positive' })
    id!: number;

    @IsNotEmpty()
    @IsString({ message: 'Title must be a string' })
    @Length(3, 255, {
        message: (args) => {
            if (args.value && args.value.length < 3) return 'Title must be at least 3 characters';
            if (args.value && args.value.length > 255) return 'Title cannot exceed 255 characters';
            return 'Invalid title';
        }
    })
    title?: string;

}

// ========== FAQ Option DTOs ==========

export class CreateFaqOptionDto {

    @IsNotEmpty({ message: 'FAQ ID is required' })
    @IsInt({ message: 'FAQ ID must be a number' })
    @Min(1, { message: 'FAQ ID must be positive' })
    faq_id!: number;

    @IsString({ message: 'Option is required' })
    @Length(3, 10000, { // no max defined, so arbitrarily large
        message: (args) => {
            if (args.value === undefined || args.value === null || args.value === '') return 'Option is required';
            if (args.value.length < 3) return 'Option must be at least 3 characters';
            return 'Invalid option';
        }
    })
    option!: string;

}

export class UpdateFaqOptionDto {

    @IsNotEmpty({ message: 'ID is required' })
    @IsInt({ message: 'ID must be a number' })
    @Min(1, { message: 'ID must be positive' })
    id!: number;

    @IsOptional()
    @IsString({ message: 'Option must be a string' })
    @Length(3, 10000, {
        message: (args) => {
            if (args.value && args.value.length < 3) return 'Option must be at least 3 characters';
            return 'Invalid option';
        }
    })
    option?: string;

}