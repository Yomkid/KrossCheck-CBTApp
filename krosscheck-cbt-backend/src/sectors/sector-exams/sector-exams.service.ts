import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSectorExamDto } from './dto/create-sector-exam.dto';
import { UpdateSectorExamDto } from './dto/update-sector-exam.dto';

@Injectable()
export class SectorExamsService {
  // getAvailableExams(sectorId: string) {
  //   throw new Error('Method not implemented.');
  // }
  constructor(private prisma: PrismaService) { }

  async create(dto: CreateSectorExamDto) {
    const { sectorId, examId } = dto;

    // Check sector
    const sector = await this.prisma.sector.findUnique({ where: { id: sectorId } });
    if (!sector) throw new BadRequestException('Invalid sector');

    // Check exam
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new BadRequestException('Invalid exam');

    // Prevent duplicates
    const exists = await this.prisma.sectorExam.findFirst({
      where: { sectorId, examId },
    });
    if (exists) throw new BadRequestException('This exam already exists in the sector');

    return this.prisma.sectorExam.create({ data: { sectorId, examId } });
  }

  async findAll() {
    return this.prisma.sectorExam.findMany({
      include: {
        sector: { select: { id: true, name: true } },
        exam: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBySector(sectorId: string) {
    return this.prisma.sectorExam.findMany({
      where: { sectorId },
      include: {
        exam: { select: { id: true, title: true } },
      },
    });
  }

  async remove(id: string) {
    const item = await this.prisma.sectorExam.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('SectorExam not found');
    return this.prisma.sectorExam.delete({ where: { id } });
  }
  // Add this method to your existing SectorExamsService
  async getAvailableExams(sectorId: string) {
    // Verify sector exists
    const sector = await this.prisma.sector.findUnique({
      where: { id: sectorId }
    });

    if (!sector) {
      throw new BadRequestException('Sector not found');
    }

    // Get all exams that are not already in this sector
    const availableExams = await this.prisma.exam.findMany({
      where: {
        NOT: {
          // sectors: {
          //     some: {
          //         sectorId: sectorId
          //     }
          // }
          sectorExams: {
            some: {
              sectorId: sectorId
            }
          }

        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return availableExams;
  }
}
