// src/content/categories/categories.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async createCategory(data: CreateCategoryDto, orgId: string) {
    const existing = await this.prisma.contentCategory.findFirst({
      where: { orgId, slug: data.slug },
    });

    if (existing) {
      throw new BadRequestException(`Category with slug "${data.slug}" already exists`);
    }

    return this.prisma.contentCategory.create({
      data: {
        ...data,
        orgId,
      },
    });
  }

  async getCategories(orgId: string) {
    return this.prisma.contentCategory.findMany({
      where: { orgId },
      include: {
        _count: {
          select: { contents: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getCategoryById(id: string, orgId: string) {
    const category = await this.prisma.contentCategory.findFirst({
      where: { id, orgId },
      include: {
        contents: {
          where: { status: 'PUBLISHED' },
          take: 10,
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async updateCategory(id: string, data: UpdateCategoryDto, orgId: string) {
    const category = await this.prisma.contentCategory.findFirst({
      where: { id, orgId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (data.slug && data.slug !== category.slug) {
      const existing = await this.prisma.contentCategory.findFirst({
        where: { orgId, slug: data.slug, id: { not: id } },
      });

      if (existing) {
        throw new BadRequestException(`Category with slug "${data.slug}" already exists`);
      }
    }

    return this.prisma.contentCategory.update({
      where: { id },
      data,
    });
  }

  async deleteCategory(id: string, orgId: string) {
    const category = await this.prisma.contentCategory.findFirst({
      where: { id, orgId },
      include: { contents: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.contents.length > 0) {
      throw new BadRequestException('Cannot delete category with associated content');
    }

    return this.prisma.contentCategory.delete({ where: { id } });
  }
}

