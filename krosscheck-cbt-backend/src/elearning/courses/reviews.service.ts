import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReviewDto, UpdateReviewDto, ReviewFilterDto } from './dto/review.dto';

@Injectable()
export class CourseReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async createReview(
    courseId: string,
    userId: string,
    orgId: string,
    data: CreateReviewDto,
  ) {
    // Check if course exists in this org
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    // Check if user is enrolled
    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: { courseId, userId, status: 'ACTIVE' },
    });
    if (!enrollment) {
      throw new BadRequestException('You must be enrolled to review this course');
    }

    // Check if user already reviewed
    const existing = await this.prisma.courseReview.findFirst({
      where: { courseId, userId },
    });
    if (existing) {
      throw new BadRequestException('You have already reviewed this course');
    }

    // Create review
    const review = await this.prisma.courseReview.create({
      data: {
        courseId,
        userId,
        rating: data.rating,
        comment: data.comment,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    // Update course average rating
    await this.updateCourseRating(courseId);

    return review;
  }

  async updateReview(
    courseId: string,
    userId: string,
    orgId: string,
    data: UpdateReviewDto,
  ) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    const review = await this.prisma.courseReview.findFirst({
      where: { courseId, userId },
    });
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    const updated = await this.prisma.courseReview.update({
      where: { id: review.id },
      data: {
        rating: data.rating,
        comment: data.comment,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    await this.updateCourseRating(courseId);

    return updated;
  }

  async deleteReview(courseId: string, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    const review = await this.prisma.courseReview.findFirst({
      where: { courseId, userId },
    });
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    await this.prisma.courseReview.delete({
      where: { id: review.id },
    });

    await this.updateCourseRating(courseId);

    return { message: 'Review deleted successfully' };
  }

  async getCourseReviews(courseId: string, orgId: string, filter: ReviewFilterDto) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    const { page = 1, limit = 10, rating, sort = 'recent' } = filter;
    const skip = (page - 1) * limit;

    const where: any = { courseId };
    if (rating) {
      where.rating = rating;
    }

    let orderBy: any = {};
    switch (sort) {
      case 'recent':
        orderBy = { createdAt: 'desc' };
        break;
      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;
      case 'highest':
        orderBy = { rating: 'desc' };
        break;
      case 'lowest':
        orderBy = { rating: 'asc' };
        break;
    }

    const [reviews, total] = await Promise.all([
      this.prisma.courseReview.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.courseReview.count({ where }),
    ]);

    return {
      data: reviews,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getReviewStatistics(courseId: string, orgId: string, userId?: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    const reviews = await this.prisma.courseReview.findMany({
      where: { courseId },
      select: { rating: true, userId: true },
    });

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : null;

    const ratingDistribution = {
      1: reviews.filter(r => r.rating === 1).length,
      2: reviews.filter(r => r.rating === 2).length,
      3: reviews.filter(r => r.rating === 3).length,
      4: reviews.filter(r => r.rating === 4).length,
      5: reviews.filter(r => r.rating === 5).length,
    };

    let userReviewed = false;
    let userRating: number | null = null;
    if (userId) {
      const userReview = reviews.find(r => r.userId === userId);
      userReviewed = !!userReview;
      userRating = userReview?.rating || null;
    }

    return {
      averageRating,
      totalReviews,
      ratingDistribution,
      userReviewed,
      userRating,
    };
  }

  private async updateCourseRating(courseId: string) {
    const reviews = await this.prisma.courseReview.findMany({
      where: { courseId },
      select: { rating: true },
    });

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : null;

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        averageRating,
        totalReviews,
      },
    });
  }
}