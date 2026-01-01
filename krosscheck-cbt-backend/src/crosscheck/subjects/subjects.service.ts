// /src/crosscheck/services/subjects.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSubjectDto } from '../dto/create-subject.dto';
import { UpdateSubjectDto } from '../dto/update-subject.dto';
import { QuerySubjectsDto } from '../dto/query-subjects.dto';

@Injectable()
export class SubjectsService {
  constructor(private prisma: PrismaService) {}

  async list(query: QuerySubjectsDto) {
    const { search, status, page = 1, limit = 20 } = query; // Default values
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status === 'active') {
      where.status = true;
    } else if (status === 'inactive') {
      where.status = false;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.olevelSubject.findMany({
        where,
        include: {
          _count: {
            select: {
              courseOlevelRequirements: true,
              courseJambSubjects: true,
              olevelResults: true,
            },
          },
        },
        orderBy: [
          { isGlobalCompulsory: 'desc' },
          { name: 'asc' },
        ],
        skip,
        take: limit,
      }),
      this.prisma.olevelSubject.count({ where }),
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

  async findOne(id: string) {
    const subject = await this.prisma.olevelSubject.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            courseOlevelRequirements: true,
            courseJambSubjects: true,
            olevelResults: true,
          },
        },
      },
    });

    if (!subject) {
      throw new NotFoundException('Subject not found');
    }

    return subject;
  }

  async create(dto: CreateSubjectDto) {
    const existingCode = await this.prisma.olevelSubject.findUnique({
      where: { code: dto.code },
    });

    if (existingCode) {
      throw new BadRequestException('Subject code already exists');
    }

    // If marking as global compulsory, check if English already exists
    if (dto.isGlobalCompulsory) {
      const existingEnglish = await this.prisma.olevelSubject.findFirst({
        where: { isGlobalCompulsory: true },
      });

      if (existingEnglish) {
        throw new BadRequestException('There is already a global compulsory subject');
      }
    }

    const subject = await this.prisma.olevelSubject.create({
      data: {
        name: dto.name,
        code: dto.code,
        isGlobalCompulsory: dto.isGlobalCompulsory || false,
        status: dto.status ?? true,
      },
    });

    return subject;
  }

  async update(id: string, dto: UpdateSubjectDto) {
    const subject = await this.prisma.olevelSubject.findUnique({
      where: { id },
    });

    if (!subject) {
      throw new NotFoundException('Subject not found');
    }

    // Check if updating to a code that already exists
    if (dto.code && dto.code !== subject.code) {
      const existingCode = await this.prisma.olevelSubject.findUnique({
        where: { code: dto.code },
      });

      if (existingCode) {
        throw new BadRequestException('Subject code already exists');
      }
    }

    // Prevent disabling English
    if (subject.isGlobalCompulsory && dto.status === false) {
      throw new BadRequestException('English subject cannot be disabled');
    }

    // Check if trying to change global compulsory status
    if (dto.isGlobalCompulsory !== undefined && dto.isGlobalCompulsory !== subject.isGlobalCompulsory) {
      if (subject.isGlobalCompulsory && !dto.isGlobalCompulsory) {
        // Removing global compulsory status
        const usage = await this.getSubjectUsage(id);
        if (usage > 0) {
          throw new BadRequestException('Cannot remove global compulsory status from subject in use');
        }
      } else if (!subject.isGlobalCompulsory && dto.isGlobalCompulsory) {
        // Setting as global compulsory
        const existingEnglish = await this.prisma.olevelSubject.findFirst({
          where: { isGlobalCompulsory: true },
        });
        
        if (existingEnglish) {
          throw new BadRequestException('There is already a global compulsory subject');
        }
      }
    }

    return this.prisma.olevelSubject.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const subject = await this.prisma.olevelSubject.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            courseOlevelRequirements: true,
            courseJambSubjects: true,
            olevelResults: true,
          },
        },
      },
    });

    if (!subject) {
      throw new NotFoundException('Subject not found');
    }

    // Check usage - use optional chaining and default values
    const totalUsage = 
      (subject._count?.courseOlevelRequirements || 0) + 
      (subject._count?.courseJambSubjects || 0) + 
      (subject._count?.olevelResults || 0);

    if (totalUsage > 0) {
      throw new BadRequestException('Cannot delete subject that is in use');
    }

    if (subject.isGlobalCompulsory) {
      throw new BadRequestException('English subject cannot be deleted');
    }

    return this.prisma.olevelSubject.delete({
      where: { id },
    });
  }

  private async getSubjectUsage(subjectId: string): Promise<number> {
    const counts = await this.prisma.olevelSubject.findUnique({
      where: { id: subjectId },
      include: {
        _count: {
          select: {
            courseOlevelRequirements: true,
            courseJambSubjects: true,
            olevelResults: true,
          },
        },
      },
    });

    // Use optional chaining and provide default values
    const olevelCount = counts?._count?.courseOlevelRequirements || 0;
    const jambCount = counts?._count?.courseJambSubjects || 0;
    const resultCount = counts?._count?.olevelResults || 0;

    return olevelCount + jambCount + resultCount;
  }
}