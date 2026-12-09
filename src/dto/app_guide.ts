import { IsString, IsOptional, Length, IsInt, Min, MaxLength, IsNotEmpty } from 'class-validator';

export class CreateAppGuideDto {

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

    @IsNotEmpty()
    @IsString()
    url!: string;

}

export class UpdateAppGuideDto {

    @IsNotEmpty()
    @IsString({ message: 'ID must be a string' })
    id!: number;

    @IsOptional()
    @IsString({ message: 'Title must be a string' })
    @Length(3, 255, {
        message: (args) => {
            if (args.value && args.value.length < 3) return 'Title must be at least 3 characters';
            if (args.value && args.value.length > 255) return 'Title cannot exceed 255 characters';
            return 'Invalid title';
        }
    })
    title?: string;

    @IsOptional()
    @IsString()
    url!: string;

}