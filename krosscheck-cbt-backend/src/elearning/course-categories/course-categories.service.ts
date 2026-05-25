import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCourseCategoryDto,
  UpdateCourseCategoryDto,
  CategoryFilterDto,
} from './dto/category.dto';
import { slugify, generateUniqueSlug } from '../shared/utils';

// ── Include for Prisma queries ────────────────────────────────────────────

const CATEGORY_INCLUDE = {
  _count: {
    select: { courses: true },
  },
  children: {
    include: {
      _count: {
        select: { courses: true },
      },
    },
    orderBy: { order: 'asc' as const },
  },
} as const;

// ── Enrich helper ──────────────────────────────────────────────────────────

function enrichCategory(category: any) {
  return {
    ...category,
    courseCount: category._count?.courses ?? 0,
    children: category.children?.map((child: any) => ({
      ...child,
      courseCount: child._count?.courses ?? 0,
      _count: undefined,
    })),
    _count: undefined,
  };
}

@Injectable()
export class CourseCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Create ───────────────────────────────────────────────────────────────

  async create(data: CreateCourseCategoryDto, orgId: string) {
    // Check slug uniqueness within org
    const existing = await this.prisma.courseCategory.findFirst({
      where: { orgId, slug: data.slug },
    });
    if (existing) {
      throw new BadRequestException('A category with this slug already exists');
    }

    // Validate parent if provided
    if (data.parentId) {
      const parent = await this.prisma.courseCategory.findFirst({
        where: { id: data.parentId, orgId },
      });
      if (!parent) {
        throw new BadRequestException('Parent category not found');
      }
    }

    const category = await this.prisma.courseCategory.create({
      data: {
        ...data,
        orgId,
      },
      include: CATEGORY_INCLUDE,
    });

    return enrichCategory(category);
  }

  // ── Find All ─────────────────────────────────────────────────────────────

  async findAll(orgId: string, filter: CategoryFilterDto) {
    const where: any = { orgId };

    if (filter.isActive !== undefined) where.isActive = filter.isActive;
    if (filter.rootOnly) where.parentId = null;
    if (filter.parentId !== undefined) where.parentId = filter.parentId;

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 50;
    const skip = (page - 1) * limit;

    const [categories, total] = await Promise.all([
      this.prisma.courseCategory.findMany({
        where,
        include: CATEGORY_INCLUDE,
        skip,
        take: limit,
        orderBy: { order: 'asc' },
      }),
      this.prisma.courseCategory.count({ where }),
    ]);

    return {
      data: categories.map(enrichCategory),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Find One ─────────────────────────────────────────────────────────────

  async findOne(id: string, orgId: string) {
    const category = await this.prisma.courseCategory.findFirst({
      where: { id, orgId },
      include: {
        ...CATEGORY_INCLUDE,
        parent: true,
        courses: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
                thumbnail: true,
                price: true,
                status: true,
                averageRating: true,
                totalStudents: true,
              },
            },
          },
          take: 10,
          orderBy: { createdAt: 'desc' as const },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }

    return {
      ...enrichCategory(category),
      courses: category.courses.map((c: any) => c.course),
    };
  }

  // ── Find by Slug ─────────────────────────────────────────────────────────

  async findBySlug(slug: string, orgId?: string) {
    const where: any = { slug };
    if (orgId) where.orgId = orgId;

    const category = await this.prisma.courseCategory.findFirst({
      where,
      include: {
        ...CATEGORY_INCLUDE,
        parent: true,
        courses: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
                thumbnail: true,
                price: true,
                status: true,
                averageRating: true,
                totalStudents: true,
                level: true,
                duration: true,
              },
            },
          },
          where: {
            course: { status: 'PUBLISHED' },
          },
          take: 20,
          orderBy: { createdAt: 'desc' as const },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with slug "${slug}" not found`);
    }

    return {
      ...enrichCategory(category),
      courses: category.courses.map((c: any) => c.course),
    };
  }

  // ── Update ───────────────────────────────────────────────────────────────

  async update(id: string, data: UpdateCourseCategoryDto, orgId: string) {
    const category = await this.prisma.courseCategory.findFirst({
      where: { id, orgId },
    });
    if (!category) throw new NotFoundException(`Category ${id} not found`);

    // Check slug uniqueness if changing
    if (data.slug && data.slug !== category.slug) {
      const existing = await this.prisma.courseCategory.findFirst({
        where: { orgId, slug: data.slug, id: { not: id } },
      });
      if (existing) {
        throw new BadRequestException('A category with this slug already exists');
      }
    }

    // Prevent circular parent reference
    if (data.parentId) {
      if (data.parentId === id) {
        throw new BadRequestException('A category cannot be its own parent');
      }
      // Check if new parent exists
      const parent = await this.prisma.courseCategory.findFirst({
        where: { id: data.parentId, orgId },
      });
      if (!parent) {
        throw new BadRequestException('Parent category not found');
      }
    }

    const updated = await this.prisma.courseCategory.update({
      where: { id },
      data,
      include: CATEGORY_INCLUDE,
    });

    return enrichCategory(updated);
  }

  // ── Delete ───────────────────────────────────────────────────────────────

  async delete(id: string, orgId: string) {
    const category = await this.prisma.courseCategory.findFirst({
      where: { id, orgId },
      include: {
        _count: {
          select: {
            children: true,
            courses: true,
          },
        },
      },
    });

    if (!category) throw new NotFoundException(`Category ${id} not found`);

    // Check for children
    if (category._count.children > 0) {
      throw new BadRequestException(
        'Cannot delete a category that has subcategories. Remove or reassign them first.',
      );
    }

    // Check for courses
    if (category._count.courses > 0) {
      throw new BadRequestException(
        'Cannot delete a category that has courses assigned. Remove courses first.',
      );
    }

    await this.prisma.courseCategory.delete({ where: { id } });
    return { message: 'Category deleted successfully' };
  }

  // ── Reorder ──────────────────────────────────────────────────────────────

  async reorder(items: { id: string; order: number }[], orgId: string) {
    const operations = items.map((item) =>
      this.prisma.courseCategory.updateMany({
        where: { id: item.id, orgId },
        data: { order: item.order },
      }),
    );

    await this.prisma.$transaction(operations);
    return { message: 'Categories reordered successfully' };
  }

  // ── Assign Courses ───────────────────────────────────────────────────────

  async assignCourses(categoryId: string, courseIds: string[], orgId: string) {
    const category = await this.prisma.courseCategory.findFirst({
      where: { id: categoryId, orgId },
    });
    if (!category) throw new NotFoundException(`Category ${categoryId} not found`);

    // Verify all courses exist and belong to the same org
    const courses = await this.prisma.course.findMany({
      where: { id: { in: courseIds }, orgId },
      select: { id: true },
    });

    if (courses.length !== courseIds.length) {
      throw new BadRequestException('One or more courses not found');
    }

    // Remove existing assignments for these courses
    await this.prisma.courseCategoryAssignment.deleteMany({
      where: {
        courseId: { in: courseIds },
        categoryId,
      },
    });

    // Create new assignments
    await this.prisma.courseCategoryAssignment.createMany({
      data: courseIds.map((courseId) => ({
        courseId,
        categoryId,
      })),
      skipDuplicates: true,
    });

    return { message: `${courseIds.length} courses assigned to category` };
  }

  // ── Remove Course from Category ──────────────────────────────────────────

  async removeCourse(categoryId: string, courseId: string, orgId: string) {
    const category = await this.prisma.courseCategory.findFirst({
      where: { id: categoryId, orgId },
    });
    if (!category) throw new NotFoundException(`Category ${categoryId} not found`);

    await this.prisma.courseCategoryAssignment.deleteMany({
      where: { categoryId, courseId },
    });

    return { message: 'Course removed from category' };
  }

  // ── Get Category Tree (Public) ───────────────────────────────────────────

  async getTree(orgId?: string) {
    const where: any = { parentId: null, isActive: true };
    if (orgId) where.orgId = orgId;

    const categories = await this.prisma.courseCategory.findMany({
      where,
      include: {
        children: {
          where: { isActive: true },
          include: {
            _count: { select: { courses: true } },
            children: {
              where: { isActive: true },
              include: {
                _count: { select: { courses: true } },
              },
              orderBy: { order: 'asc' as const },
            },
          },
          orderBy: { order: 'asc' as const },
        },
        _count: { select: { courses: true } },
      },
      orderBy: { order: 'asc' },
    });

    // Recursively enrich with courseCounts
    const enrichTree = (cats: any[]): any[] =>
      cats.map((cat) => ({
        ...cat,
        courseCount: cat._count?.courses ?? 0,
        children: cat.children ? enrichTree(cat.children) : [],
        _count: undefined,
      }));

    return enrichTree(categories);
  }
}