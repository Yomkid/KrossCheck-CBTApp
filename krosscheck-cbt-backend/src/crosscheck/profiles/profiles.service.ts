// /src/crosscheck/profiles/profiles.service.ts
import { Injectable, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProfileDto } from '../dto/create-profile.dto';
import { UpdateProfileDto } from '../dto/update-profile.dto';

@Injectable()
export class ProfilesService {
  constructor(private prisma: PrismaService) {}

  async list(query: any, userId: string) {
    const { search, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      createdByUserId: userId,
    };

    if (search) {
      where.fullName = { contains: search, mode: 'insensitive' };
    }

    const [items, total] = await Promise.all([
      this.prisma.academicProfile.findMany({
        where,
        include: {
          olevelResults: {
            include: { subject: true },
          },
          jambSubjects: {
            include: { subject: true },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.academicProfile.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, userId: string) {
    const profile = await this.prisma.academicProfile.findFirst({
      where: {
        id,
        createdByUserId: userId,
      },
      include: {
        olevelResults: {
          include: { subject: true },
        },
        jambSubjects: {
          include: { subject: true },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Academic profile not found');
    }

    return profile;
  }

  async create(dto: CreateProfileDto, userId: string) {
    // Check if userId is provided
    if (!userId) {
      throw new UnauthorizedException('User ID is required');
    }

    // Validate JAMB score
    if (dto.jambScore && (dto.jambScore < 0 || dto.jambScore > 400)) {
      throw new BadRequestException('JAMB score must be between 0 and 400');
    }

    // Validate O'Level grades
    if (dto.olevelResults) {
      for (const result of dto.olevelResults) {
        if (result.grade < 1 || result.grade > 6) {
          throw new BadRequestException(`Invalid grade for subject: ${result.subjectId}. Grade must be between 1 (A1) and 6 (C6)`);
        }
      }
    }

    // First verify the user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Create the profile with relations
    return this.prisma.academicProfile.create({
      data: {
        fullName: dto.fullName,
        jambScore: dto.jambScore,
        jambYear: dto.jambYear,
        sittings: dto.sittings || 1,
        createdBy: {
          connect: { id: userId },
        },
        olevelResults: dto.olevelResults && dto.olevelResults.length > 0 ? {
          create: dto.olevelResults.map(result => ({
            subjectId: result.subjectId,
            grade: result.grade,
            sitting: result.sitting || 1,
          })),
        } : undefined,
        jambSubjects: dto.jambSubjects && dto.jambSubjects.length > 0 ? {
          create: dto.jambSubjects.map(subject => ({
            subjectId: subject.subjectId,
            score: subject.score,
          })),
        } : undefined,
      },
      include: {
        olevelResults: {
          include: { subject: true },
        },
        jambSubjects: {
          include: { subject: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdateProfileDto) {
    const profile = await this.prisma.academicProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Academic profile not found');
    }

    // Validate JAMB score if provided
    if (dto.jambScore !== undefined && (dto.jambScore < 0 || dto.jambScore > 400)) {
      throw new BadRequestException('JAMB score must be between 0 and 400');
    }

    return this.prisma.academicProfile.update({
      where: { id },
      data: {
        fullName: dto.fullName,
        jambScore: dto.jambScore,
        jambYear: dto.jambYear,
        sittings: dto.sittings,
      },
      include: {
        olevelResults: {
          include: { subject: true },
        },
        jambSubjects: {
          include: { subject: true },
        },
      },
    });
  }

  async updateOlevelResults(id: string, results: { subjectId: string; grade: number; sitting?: number }[]) {
    const profile = await this.prisma.academicProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Academic profile not found');
    }

    // Delete existing O'Level results
    await this.prisma.olevelResult.deleteMany({
      where: { profileId: id },
    });

    // Create new O'Level results
    if (results.length > 0) {
      return this.prisma.olevelResult.createMany({
        data: results.map(result => ({
          profileId: id,
          subjectId: result.subjectId,
          grade: result.grade,
          sitting: result.sitting || 1,
        })),
      });
    }
    
    return { count: 0 };
  }

  async updateJambSubjects(id: string, subjects: { subjectId: string; score?: number }[]) {
    const profile = await this.prisma.academicProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Academic profile not found');
    }

    // Delete existing JAMB subjects
    await this.prisma.jambSubject.deleteMany({
      where: { profileId: id },
    });

    // Create new JAMB subjects
    if (subjects.length > 0) {
      return this.prisma.jambSubject.createMany({
        data: subjects.map(subject => ({
          profileId: id,
          subjectId: subject.subjectId,
          score: subject.score,
        })),
      });
    }
    
    return { count: 0 };
  }

  async remove(id: string) {
    const profile = await this.prisma.academicProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Academic profile not found');
    }

    // Check if profile has any crosscheck requests
    const crosscheckCount = await this.prisma.crosscheckRequest.count({
      where: { profileId: id },
    });

    if (crosscheckCount > 0) {
      throw new BadRequestException('Cannot delete profile with existing crosscheck requests');
    }

    return this.prisma.academicProfile.delete({
      where: { id },
    });
  }
}