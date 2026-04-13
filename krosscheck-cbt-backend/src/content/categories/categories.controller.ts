// src/content/categories/categories.controller.ts
import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@ApiTags('content-categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/content/categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @Permissions('content:manage')
  createCategory(@Param('orgId') orgId: string, @Body() data: any, @Req() req: any) {
    return this.categoriesService.createCategory(data, orgId);
  }

  @Get()
  getCategories(@Param('orgId') orgId: string) {
    return this.categoriesService.getCategories(orgId);
  }

  @Get(':id')
  getCategoryById(@Param('orgId') orgId: string, @Param('id') id: string) {
    return this.categoriesService.getCategoryById(id, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @Permissions('content:manage')
  updateCategory(@Param('orgId') orgId: string, @Param('id') id: string, @Body() data: any) {
    return this.categoriesService.updateCategory(id, data, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @Permissions('content:manage')
  deleteCategory(@Param('orgId') orgId: string, @Param('id') id: string) {
    return this.categoriesService.deleteCategory(id, orgId);
  }
}