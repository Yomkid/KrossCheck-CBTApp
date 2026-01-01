// src/feedback/feedback.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';

@Injectable()
export class FeedbackService {
  constructor(private prisma: PrismaService) { }

  /**
   * Create new feedback (public endpoint)
   */
  async create(dto: CreateFeedbackDto, userId?: string) {
    // Validate rating
    if (dto.rating < 1 || dto.rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    // Validate category
    const validCategories = ['bug', 'feature', 'improvement', 'general', 'ui_ux', 'performance'];
    if (!validCategories.includes(dto.category)) {
      throw new BadRequestException(`Invalid category. Must be one of: ${validCategories.join(', ')}`);
    }

    return this.prisma.feedback.create({
      data: {
        rating: dto.rating,
        category: dto.category,
        message: dto.message.trim(),
        userEmail: dto.userEmail?.trim(),
        appVersion: dto.appVersion || '1.0.0',
        userAgent: dto.userAgent,
        pageUrl: dto.pageUrl,
        metadata: dto.metadata || {},
        userId: userId,
        status: 'new',
      },
    });
  }

  /**
   * Get all feedback with pagination and filters
   */
  async findAll(query: QueryFeedbackDto) {
    // MANUAL TYPE CONVERSION - FIX THE ISSUE
    const page = parseInt(String(query.page || 1), 10);
    const limit = parseInt(String(query.limit || 20), 10);
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';

    // Ensure valid numbers
    const validPage = isNaN(page) || page < 1 ? 1 : page;
    const validLimit = isNaN(limit) || limit < 1 ? 20 : limit > 100 ? 100 : limit;

    const skip = (validPage - 1) * validLimit;

    const where: any = {};

    if (query.category && query.category !== 'all') {
      where.category = query.category;
    }

    if (query.status && query.status !== 'all') {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { message: { contains: query.search, mode: 'insensitive' } },
        { userEmail: { contains: query.search, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ]
          }
        },
      ];
    }

    // Handle sorting
    let orderBy: any = {};
    if (sortBy === 'rating' || sortBy === 'createdAt' || sortBy === 'status') {
      orderBy[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [items, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy,
        skip,
        take: validLimit, // ← Now a number, not a string!
      }),
      this.prisma.feedback.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: validPage,
        limit: validLimit,
        total,
        pages: Math.ceil(total / validLimit),
      },
    };
  }

  /**
   * Get single feedback by ID
   */
  async findOne(id: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!feedback) {
      throw new NotFoundException(`Feedback with ID "${id}" not found`);
    }

    return feedback;
  }

  /**
   * Update feedback
   */
  async update(id: string, dto: UpdateFeedbackDto) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
    });

    if (!feedback) {
      throw new NotFoundException(`Feedback with ID "${id}" not found`);
    }

    // Validate status if provided
    if (dto.status) {
      const validStatuses = ['new', 'reviewed', 'in_progress', 'resolved', 'closed'];
      if (!validStatuses.includes(dto.status)) {
        throw new BadRequestException(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
      }
    }

    const updateData: any = { ...dto };

    // Update timestamps based on status changes
    if (dto.status === 'reviewed' && feedback.status !== 'reviewed') {
      updateData.reviewedAt = new Date();
    } else if (dto.status === 'resolved' && feedback.status !== 'resolved') {
      updateData.resolvedAt = new Date();
    } else if (dto.status === 'closed' && feedback.status !== 'closed') {
      updateData.resolvedAt = updateData.resolvedAt || new Date();
    }

    return this.prisma.feedback.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Delete feedback
   */
  async remove(id: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
    });

    if (!feedback) {
      throw new NotFoundException(`Feedback with ID "${id}" not found`);
    }

    return this.prisma.feedback.delete({
      where: { id },
    });
  }

  /**
   * Get feedback statistics
   */
  async getFeedbackStats() {
    // Get basic counts
    const [total, newCount, avgRatingResult] = await Promise.all([
      this.prisma.feedback.count(),
      this.prisma.feedback.count({ where: { status: 'new' } }),
      this.prisma.feedback.aggregate({
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    // Get category statistics using raw query if groupBy doesn't work
    const categoryStats = await this.getCategoryStatistics();
    const ratingStats = await this.getRatingStatistics();
    const statusStats = await this.getStatusStatistics();

    // Calculate percentages safely
    const categories = categoryStats.reduce((acc, curr) => {
      const categoryCount = curr.count || 0;
      acc[curr.category] = {
        count: categoryCount,
        percentage: total > 0 ? ((categoryCount / total) * 100).toFixed(1) : '0.0',
      };
      return acc;
    }, {});

    const ratings = ratingStats.reduce((acc, curr) => {
      const ratingCount = curr.count || 0;
      acc[curr.rating] = {
        count: ratingCount,
        percentage: total > 0 ? ((ratingCount / total) * 100).toFixed(1) : '0.0',
      };
      return acc;
    }, {});

    const statuses = statusStats.reduce((acc, curr) => {
      const statusCount = curr.count || 0;
      acc[curr.status] = {
        count: statusCount,
        percentage: total > 0 ? ((statusCount / total) * 100).toFixed(1) : '0.0',
      };
      return acc;
    }, {});

    return {
      total,
      new: newCount,
      avgRating: avgRatingResult._avg.rating?.toFixed(1) || '0.0',
      totalRatings: avgRatingResult._count.rating || 0,
      categories,
      ratings,
      statuses,
    };
  }

  /**
   * Get category statistics using raw SQL if needed
   */
  private async getCategoryStatistics(): Promise<Array<{ category: string; count: number }>> {
    try {
      // Try using groupBy first
      const result = await this.prisma.feedback.groupBy({
        by: ['category'],
        _count: {
          category: true,
        },
        orderBy: {
          _count: {
            category: 'desc',
          },
        },
      });

      return result.map(item => ({
        category: item.category,
        count: item._count.category || 0,
      }));
    } catch (error) {
      // Fallback to manual aggregation
      const allFeedback = await this.prisma.feedback.findMany({
        select: { category: true },
      });

      const categoryMap = new Map<string, number>();
      allFeedback.forEach(feedback => {
        const count = categoryMap.get(feedback.category) || 0;
        categoryMap.set(feedback.category, count + 1);
      });

      return Array.from(categoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      }));
    }
  }

  /**
   * Get rating statistics
   */
  private async getRatingStatistics(): Promise<Array<{ rating: number; count: number }>> {
    try {
      const result = await this.prisma.feedback.groupBy({
        by: ['rating'],
        _count: {
          rating: true,
        },
        orderBy: {
          rating: 'desc',
        },
      });

      return result.map(item => ({
        rating: item.rating,
        count: item._count.rating || 0,
      }));
    } catch (error) {
      // Fallback
      const allFeedback = await this.prisma.feedback.findMany({
        select: { rating: true },
      });

      const ratingMap = new Map<number, number>();
      allFeedback.forEach(feedback => {
        const count = ratingMap.get(feedback.rating) || 0;
        ratingMap.set(feedback.rating, count + 1);
      });

      return Array.from(ratingMap.entries()).map(([rating, count]) => ({
        rating,
        count,
      }));
    }
  }

  /**
   * Get status statistics
   */
  private async getStatusStatistics(): Promise<Array<{ status: string; count: number }>> {
    try {
      const result = await this.prisma.feedback.groupBy({
        by: ['status'],
        _count: {
          status: true,
        },
      });

      return result.map(item => ({
        status: item.status,
        count: item._count.status || 0,
      }));
    } catch (error) {
      // Fallback
      const allFeedback = await this.prisma.feedback.findMany({
        select: { status: true },
      });

      const statusMap = new Map<string, number>();
      allFeedback.forEach(feedback => {
        const count = statusMap.get(feedback.status) || 0;
        statusMap.set(feedback.status, count + 1);
      });

      return Array.from(statusMap.entries()).map(([status, count]) => ({
        status,
        count,
      }));
    }
  }

  /**
   * Get recent feedback
   */
  async getRecentFeedback(limit: number = 10) {
    return this.prisma.feedback.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Bulk update feedback status
   */
  async bulkUpdateStatus(ids: string[], status: string, adminNotes?: string) {
    // Validate status
    const validStatuses = ['new', 'reviewed', 'in_progress', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) {
      throw new BadRequestException(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    const updateData: any = { status };

    if (adminNotes) {
      updateData.adminNotes = adminNotes;
    }

    // Add timestamps for certain status changes
    if (status === 'reviewed') {
      updateData.reviewedAt = new Date();
    } else if (status === 'resolved') {
      updateData.resolvedAt = new Date();
    } else if (status === 'closed') {
      updateData.resolvedAt = new Date();
    }

    const result = await this.prisma.feedback.updateMany({
      where: { id: { in: ids } },
      data: updateData,
    });

    return {
      message: `Updated ${result.count} feedback items`,
      updatedCount: result.count,
    };
  }

  /**
   * Export feedback data
   */
  async exportFeedback(query: QueryFeedbackDto) {
    const { items } = await this.findAll({ ...query, limit: 1000 }); // Get up to 1000 for export

    // Format data for export
    return items.map(item => ({
      id: item.id,
      rating: item.rating,
      category: item.category,
      status: item.status,
      message: item.message,
      userEmail: item.userEmail || '',
      userName: item.user ? `${item.user.firstName || ''} ${item.user.lastName || ''}`.trim() : '',
      userId: item.userId || '',
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      reviewedAt: item.reviewedAt?.toISOString() || '',
      resolvedAt: item.resolvedAt?.toISOString() || '',
      appVersion: item.appVersion || '',
      pageUrl: item.pageUrl || '',
      adminNotes: item.adminNotes || '',
    }));
  }
}