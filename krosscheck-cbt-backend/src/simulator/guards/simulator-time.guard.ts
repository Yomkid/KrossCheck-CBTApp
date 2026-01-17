// src/simulator/guards/simulator-time.guard.ts
import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class SimulatorTimeGuard implements CanActivate {
    constructor(private prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const simulatorId = request.params.id;
        const userId = request.user.id;

        const simulator = await this.prisma.simulatorSession.findUnique({
            where: { 
                id: simulatorId,
                userId 
            },
        });

        if (!simulator) {
            throw new ForbiddenException('Simulator not found');
        }

        if (!simulator.examAttemptId) {
            throw new ForbiddenException('Invalid simulator state');
        }

        // Check if exam attempt exists
        const attempt = await this.prisma.examAttempt.findUnique({
            where: { id: simulator.examAttemptId }, // FIXED: Changed from simulator.attemptId
        });

        if (!attempt) {
            throw new ForbiddenException('Exam attempt not found');
        }

        // Check if simulator has a time limit
        if (!simulator.duration) {
            return true; // No time limit, allow access
        }

        // Calculate time elapsed
        const timeElapsed = Math.floor(
            (Date.now() - simulator.startedAt.getTime()) / 1000
        );

        // Check if time expired
        if (timeElapsed > simulator.duration) {
            // Auto-submit if not already completed
            if (simulator.status === 'IN_PROGRESS') {
                await this.prisma.simulatorSession.update({
                    where: { id: simulatorId },
                    data: {
                        status: 'COMPLETED',
                        completedAt: new Date(),
                    },
                });

                await this.prisma.examAttempt.update({
                    where: { id: simulator.examAttemptId },
                    data: {
                        status: 'COMPLETED',
                        completedAt: new Date(),
                    },
                });
            }

            throw new ForbiddenException('Time limit exceeded - simulator auto-submitted');
        }

        return true;
    }
}