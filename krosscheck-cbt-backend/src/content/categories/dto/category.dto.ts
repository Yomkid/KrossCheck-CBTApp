// src/content/categories/dto/category.dto.ts
export class CreateCategoryDto {
  name: string;
  slug: string;
  description?: string;
}

export class UpdateCategoryDto {
  name?: string;
  slug?: string;
  description?: string;
}

