// src/analytics/analytics.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SectorAnalyticsDto, ExamStatDto } from './dto/sector-analytics.dto';
import { ExamAnalyticsDto, QuestionStatDto } from './dto/exam-analytics.dto';
import { UserAnalyticsDto, ExamPerformanceDto, RecentAttemptDto } from './dto/user-analytics.dto';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getSectorAnalytics(sectorId: string): Promise<SectorAnalyticsDto> {
    const sector = await this.prisma.sector.findUnique({
      where: { id: sectorId },
      include: {
        sectorExams: {
          include: {
            exam: {
              include: {
                attempts: {
                  where: {
                    status: 'COMPLETED'
                  },
                  include: {
                    result: true,
                    user: {
                      select: {
                        id: true,
                        firstName: true,
                        lastName: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!sector) {
      throw new NotFoundException('Sector not found');
    }

    // Calculate sector analytics
    let totalExams = sector.sectorExams.length;
    let totalAttempts = 0;
    let totalPassed = 0;
    let totalScore = 0;
    const examStats: ExamStatDto[] = [];

    for (const se of sector.sectorExams) {
      const examAttempts = se.exam.attempts;
      const examPassed = examAttempts.filter(a => a.result?.passed).length;
      
      examStats.push({
        examId: se.exam.id,
        examTitle: se.exam.title,
        attempts: examAttempts.length,
        passed: examPassed,
        passRate: examAttempts.length > 0 ? (examPassed / examAttempts.length) * 100 : 0
      });

      totalAttempts += examAttempts.length;
      totalPassed += examPassed;
      
      examAttempts.forEach(attempt => {
        if (attempt.result?.percentage) {
          totalScore += attempt.result.percentage;
        }
      });
    }

    const averageScore = totalAttempts > 0 ? totalScore / totalAttempts : 0;
    const passRate = totalAttempts > 0 ? (totalPassed / totalAttempts) * 100 : 0;

    return {
      sectorId,
      sectorName: sector.name,
      totalExams,
      totalAttempts,
      totalPassed,
      averageScore: Math.round(averageScore * 100) / 100,
      passRate: Math.round(passRate * 100) / 100,
      examStats,
      lastUpdated: new Date()
    };
  }

  async getExamAnalytics(examId: string): Promise<ExamAnalyticsDto> {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        attempts: {
          where: {
            status: 'COMPLETED'
          },
          include: {
            result: true,
            answers: {
              include: {
                question: true
              }
            }
          }
        }
      }
    });

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    // Question-level analytics
    const questionStats: Record<string, QuestionStatDto> = {};
    let totalScore = 0;

    exam.attempts.forEach(attempt => {
      if (attempt.result?.score) {
        totalScore += attempt.result.score;
      }

      attempt.answers.forEach(answer => {
        const questionId = answer.questionId;
        if (!questionStats[questionId]) {
          questionStats[questionId] = {
            questionId,
            questionText: answer.question.text,
            totalAttempts: 0,
            correctAttempts: 0,
            correctPercentage: 0
          };
        }
        questionStats[questionId].totalAttempts++;
        if (answer.isCorrect) {
          questionStats[questionId].correctAttempts++;
        }
      });
    });

    const averageScore = exam.attempts.length > 0 
      ? totalScore / exam.attempts.length 
      : 0;

    // Calculate percentages
    const questionAnalytics = Object.values(questionStats).map(q => ({
      ...q,
      correctPercentage: q.totalAttempts > 0 
        ? (q.correctAttempts / q.totalAttempts) * 100 
        : 0
    }));

    return {
      examId,
      examTitle: exam.title,
      totalAttempts: exam.attempts.length,
      averageScore: Math.round(averageScore * 100) / 100,
      passRate: exam.attempts.length > 0 
        ? (exam.attempts.filter(a => a.result?.passed).length / exam.attempts.length) * 100 
        : 0,
      questionAnalytics
    };
  }

  async getUserAnalytics(userId: string): Promise<UserAnalyticsDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        examAttempts: {
          where: {
            status: 'COMPLETED'
          },
          include: {
            exam: true,
            result: true
          },
          orderBy: {
            completedAt: 'desc'
          }
        }
      }
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const attempts = user.examAttempts;
    const passedAttempts = attempts.filter(a => a.result?.passed);
    
    // Calculate per-exam stats
    const examStats: Record<string, ExamPerformanceDto> = {};
    
    attempts.forEach(attempt => {
      const examId = attempt.examId;
      if (!examStats[examId]) {
        examStats[examId] = {
          examId,
          examTitle: attempt.exam.title,
          attempts: 0,
          passed: 0,
          bestScore: 0
        };
      }
      examStats[examId].attempts++;
      if (attempt.result?.passed) {
        examStats[examId].passed++;
      }
      if (attempt.result?.percentage && attempt.result.percentage > examStats[examId].bestScore) {
        examStats[examId].bestScore = attempt.result.percentage;
      }
    });

    const recentAttempts: RecentAttemptDto[] = attempts.slice(0, 10).map(a => ({
      examId: a.examId,
      examTitle: a.exam.title,
      score: a.result?.score || 0,
      percentage: a.result?.percentage || 0,
      passed: a.result?.passed || false,
      completedAt: a.completedAt || new Date()
    }));

    return {
      userId,
      totalExamsTaken: attempts.length,
      totalExamsPassed: passedAttempts.length,
      passRate: attempts.length > 0 
        ? (passedAttempts.length / attempts.length) * 100 
        : 0,
      recentAttempts,
      examPerformance: Object.values(examStats)
    };
  }
}