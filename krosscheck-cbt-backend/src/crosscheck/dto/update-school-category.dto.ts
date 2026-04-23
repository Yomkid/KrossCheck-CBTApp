// /src/crosscheck/dto/update-school-category.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateSchoolCategoryDto } from './create-school-category.dto';

export class UpdateSchoolCategoryDto extends PartialType(CreateSchoolCategoryDto) {}