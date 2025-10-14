import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSectorDto } from './dto/create-sector.dto';
import { UpdateSectorDto } from './dto/update-sector.dto';

@Injectable()
export class SectorsService {
    constructor(private prisma: PrismaService) { }

    async create(dto: CreateSectorDto) {
        return this.prisma.sector.create({
            data: {
                ...dto,
                subscriberCount: 0,
                examCount: 0,
            }
        });
    }

    async findAll() {
        const sectors = await this.prisma.sector.findMany({
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() }
                            }
                        }
                    }
                }
            }
        });

        // Transform to include counts
        return sectors.map(sector => ({
            ...sector,
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        }));
    }

    async findOne(id: string) {
        const sector = await this.prisma.sector.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() }
                            }
                        }
                    }
                }
            }
        });

        if (!sector) throw new NotFoundException('Sector not found');

        // Transform to include counts
        return {
            ...sector,
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        };
    }

    async update(id: string, dto: UpdateSectorDto) {
        await this.findOne(id);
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
                isPremium: true
            },
            include: {
                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() }
                            }
                        }
                    }
                }
            }
        });

        return sectors.map(sector => ({
            ...sector,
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
                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() }
                            }
                        }
                    }
                }
            }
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
    async findByAccessType(accessType: 'free' | 'premium' | 'restricted') {
        const whereClause = {
            isActive: true,
            ...(accessType === 'free' && {
                isPremium: false,
                isRestricted: false
            }),
            ...(accessType === 'premium' && {
                isPremium: true
            }),
            ...(accessType === 'restricted' && {
                isRestricted: true,
                isPremium: false
            }),
        };

        const sectors = await this.prisma.sector.findMany({
            where: whereClause,
            include: {
                _count: {
                    select: {
                        sectorExams: true,
                        Subscription: {
                            where: {
                                status: 'ACTIVE',
                                endDate: { gt: new Date() }
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        return sectors.map(sector => ({
            ...sector,
            examCount: sector._count.sectorExams,
            subscriberCount: sector._count.Subscription,
        }));
    }
}