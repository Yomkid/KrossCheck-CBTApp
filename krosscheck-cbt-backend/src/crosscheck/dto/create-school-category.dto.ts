// /src/crosscheck/dto/create-school-category.dto.ts
import { IsString, IsNotEmpty, MaxLength, Matches } from 'class-validator';

export class CreateSchoolCategoryDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    @Matches(/^[A-Z0-9_]+$/, {
        message: 'Code must contain only uppercase letters, numbers, and underscores',
    })
    code: string;
}