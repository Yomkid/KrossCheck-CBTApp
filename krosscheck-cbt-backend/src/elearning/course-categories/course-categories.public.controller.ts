import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CourseCategoriesService } from './course-categories.service';
import { CategoryFilterDto } from './dto/category.dto';

@ApiTags('public-course-categories')
@Controller('categories')
export class PublicCourseCategoriesController {
  constructor(private readonly categoriesService: CourseCategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all active public categories' })
  @ApiResponse({ status: 200 })
  async findAll(@Query() filter: CategoryFilterDto) {
    // Force active only for public endpoint
    return this.categoriesService.getTree();
  }

  @Get('tree')
  @ApiOperation({ summary: 'Get full category tree' })
  @ApiResponse({ status: 200 })
  async getTree() {
    return this.categoriesService.getTree();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get category by slug with published courses' })
  @ApiResponse({ status: 200 })
  async findBySlug(@Param('slug') slug: string) {
    return this.categoriesService.findBySlug(slug);
  }
}