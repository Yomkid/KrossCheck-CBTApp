import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSectorDto } from './dto/create-sector.dto';
import { UpdateSectorDto } from './dto/update-sector.dto';
import { resolveFileUrl } from '../uploads/utils/file-utils'; // Or wherever your resolveFileUrl is

@Injectable()
export class SectorsService {
    constructor(private prisma: PrismaService) { }

    private async validateRequiredPlanId(requiredPlanId?: string | null) {
        if (requiredPlanId == null) return;

        const plan = await this.prisma.plan.findUnique({
            where: { id: requiredPlanId },
            select: { id: true },
        });

        if (!plan) {
            throw new BadRequestException('The selected required plan does not exist');
        }
    }

    async create(dto: CreateSectorDto) {
        await this.validateRequiredPlanId(dto.requiredPlanId);
        return this.prisma.sector.create({
            data: {
                ...dto,
                imageId: dto.imageId, // Store the upload ID
                subscriberCount: 0,
                examCount: 0,
                isActive: dto.isActive ?? true,
            },
            include: {
                image: true,

                requiredPlan: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        price: true,
                        billingCycle: true,
                        isActive: true,
                    },
                },

                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() },
                            },
                        },
                    },
                },
            },
        });
    }

    // Helper method to resolve image URLs
    private resolveImageUrl(imagePath: string | null): string {
        if (!imagePath) return '';
        return resolveFileUrl(imagePath);
    }

    async findAll() {
        const sectors = await this.prisma.sector.findMany({
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },

            include: {
                image: true,

                // ✅ IMPORTANT
                requiredPlan: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        price: true,
                        billingCycle: true,
                        isActive: true,
                    },
                },

                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() },
                            },
                        },
                    },
                },
            },
        });

        return sectors.map(sector => ({
            ...sector,
            imageUrl: sector.image
                ? this.resolveImageUrl(sector.image.url)
                : '',
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        }));
    }

    async findOne(id: string) {
        const sector = await this.prisma.sector.findUnique({
            where: { id },

            include: {
                image: true,

                // ✅ IMPORTANT
                requiredPlan: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        price: true,
                        billingCycle: true,
                        isActive: true,
                    },
                },

                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() },
                            },
                        },
                    },
                },
            },
        });

        if (!sector) {
            throw new NotFoundException('Sector not found');
        }

        return {
            ...sector,
            imageUrl: sector.image
                ? this.resolveImageUrl(sector.image.url)
                : '',
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        };
    }


    async update(id: string, dto: UpdateSectorDto) {
        await this.findOne(id);
        await this.validateRequiredPlanId(dto.requiredPlanId);

        return this.prisma.sector.update({
            where: { id },
            data: dto,
        });
    }

    async remove(id: string) {
        await this.findOne(id);
        return this.prisma.sector.update({
            where: { id },
            data: { isActive: false },
        });
    }

    // Get premium sectors
    async findPremiumSectors() {
        const sectors = await this.prisma.sector.findMany({
            where: {
                isActive: true,
                isPremium: true,
            },

            include: {
                image: true,

                requiredPlan: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        price: true,
                        billingCycle: true,
                        isActive: true,
                    },
                },

                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() },
                            },
                        },
                    },
                },
            },

            orderBy: {
                createdAt: 'desc',
            },
        });

        return sectors.map(sector => ({
            ...sector,
            imageUrl: sector.image
                ? this.resolveImageUrl(sector.image.url)
                : '',
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        }));
    }

    // Get free sectors
    async findFreeSectors() {
        const sectors = await this.prisma.sector.findMany({
            where: {
                isActive: true,
                isPremium: false
            },
            include: {
                image: true,

                requiredPlan: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        price: true,
                        billingCycle: true,
                        isActive: true,
                    },
                },

                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() },
                            },
                        },
                    },
                },
            },
        });

        return sectors.map(sector => ({
            ...sector,
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        }));
    }


    // Add this method to your SectorsService class

    // 🔹 Get sectors accessible to user based on their subscriptions
    async findAccessibleSectors(userId?: string, orgId?: string) {
        const allSectors = await this.findAll();

        // This would ideally check user's subscriptions, but for now return all
        // In a real implementation, you'd filter based on user's plan
        return allSectors;
    }

    // 🔹 Get sectors by access type
    async findByAccessType(
        accessType: 'free' | 'premium' | 'restricted'
    ) {
        const whereClause = {
            isActive: true,

            ...(accessType === 'free' && {
                isPremium: false,
                isRestricted: false,
            }),

            ...(accessType === 'premium' && {
                isPremium: true,
            }),

            ...(accessType === 'restricted' && {
                isRestricted: true,
                isPremium: false,
            }),
        };

        const sectors = await this.prisma.sector.findMany({
            where: whereClause,

            include: {
                image: true,

                requiredPlan: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        price: true,
                        billingCycle: true,
                        isActive: true,
                    },
                },

                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() },
                            },
                        },
                    },
                },
            },

            orderBy: {
                createdAt: 'desc',
            },
        });

        return sectors.map(sector => ({
            ...sector,
            imageUrl: sector.image
                ? this.resolveImageUrl(sector.image.url)
                : '',
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        }));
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