import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
    ConflictException,
    Logger,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { PaystackService } from '../wallet/payment-gateways/paystack.service';
import { MailService } from '../mail/mail.service';
import { AuditLogsService } from 'src/audit-logs/audit-logs.service';
import { AdminWalletService } from './admin-wallet/admin-wallet.service';
import { TransactionCategory } from '@prisma/client';
import {
    ProjectType,
    ProjectHubStatus,
    RequestStatus,
    BidStatus,
    OrderStatus,
    EscrowStatus,
    DeliverableType,
    PLATFORM_FEE_PERCENT,
    CREATOR_SHARE_PERCENT,
    AUTO_RELEASE_DAYS,
    MAX_REVISIONS_DEFAULT,
    MAX_BIDS_PER_REQUEST,
    REQUEST_EXPIRY_DAYS,
    VERIFICATION_FEE_NGN,
    CONTACT_PATTERNS,
} from '../types/projecthub.types';
import {
    CreateCreatorProfileDto,
    UpdateCreatorProfileDto,
    SubmitVerificationDto,
    ReviewVerificationDto,
} from './dto/creator.dto';
import {
    CreateProjectDto,
    UpdateProjectDto,
    ProjectQueryDto,
} from './dto/project.dto';
import {
    CreateTopicDto,
    TopicQueryDto,
    CreateRequestDto,
    RequestQueryDto,
    CreateBidDto,
    AcceptBidDto,
    BuyProjectDto,
    RequestRevisionDto,
    ApproveDeliveryDto,
    OrderQueryDto,
    SubmitDeliverableDto,
    CreateMilestoneDto,
    CompleteMilestoneDto,
    CreateDisputeDto,
    ResolveDisputeDto,
    CreateReviewDto,
    InitiatePaymentDto,
    VerifyPaymentDto,
} from './dto/request-bid-order.dto';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Decimal } from '@prisma/client/runtime/library';
import { UpdateHubSettingsDto } from './dto/settings.dto';
import { EntitlementsService } from 'src/entitlements/entitlements.service';

@Injectable()
export class ProjecthubService {
    private readonly logger = new Logger(ProjecthubService.name);

    constructor(
        private prisma: PrismaService,
        private audit: AuditLogsService,
        private walletService: WalletService,      // ✅ Add wallet service
        private paystackService: PaystackService,  // ✅ Add paystack service
        private adminWalletService: AdminWalletService,
        private mailService: MailService,          // ✅ Add mail service
        private entitlementsService: EntitlementsService, // NEW
    ) { }

    // ─────────────────────────────────────────────────────────────
    // HELPERS
    // ─────────────────────────────────────────────────────────────

    private slugify(text: string): string {
        return text
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim();
    }

    private paginationMeta(total: number, page: number, limit: number) {
        return { page, limit, total, pages: Math.ceil(total / limit) };
    }

    // after:
    private async calculateFees(agreedPrice: number, creatorUserId: string): Promise<{ platformFee: number; creatorShare: number }> {
        const benefits = await this.getCreatorBenefits(creatorUserId);
        const platformFee = parseFloat(((agreedPrice * benefits.commissionRate) / 100).toFixed(2));
        const creatorShare = parseFloat((agreedPrice - platformFee).toFixed(2));
        return { platformFee, creatorShare };
    }

    /** Detect if message content contains external contact info */
    private containsContactInfo(text: string): boolean {
        return CONTACT_PATTERNS.some((pattern) => pattern.test(text));
    }

    /** Ensure user has a verified creator profile */
    private async requireVerifiedCreator(userId: string) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!creator) {
            throw new ForbiddenException(
                'You must create a creator profile first.',
            );
        }
        if (!creator.isVerified) {
            throw new ForbiddenException(
                'Your creator profile must be verified before you can perform this action.',
            );
        }
        return creator;
    }

    /** Ensure user owns an order as buyer */
    private async requireOrderBuyer(orderId: string, userId: string) {
        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
            include: { payment: true, dispute: true },
        });
        if (!order) throw new NotFoundException('Order not found.');
        if (order.buyerId !== userId)
            throw new ForbiddenException('Not your order.');
        return order;
    }

    /** Ensure user owns an order as creator */
    private async requireOrderCreator(orderId: string, userId: string) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!creator) throw new ForbiddenException('Creator profile not found.');

        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
            include: { payment: true, dispute: true },
        });
        if (!order) throw new NotFoundException('Order not found.');
        if (order.creatorId !== creator.id)
            throw new ForbiddenException('Not your order.');
        return { order, creator };
    }

    // ─────────────────────────────────────────────────────────────
    // 1. CREATOR PROFILE
    // ─────────────────────────────────────────────────────────────

    async createCreatorProfile(
        userId: string,
        dto: CreateCreatorProfileDto,
        req?: any,
    ) {
        const existing = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (existing) {
            throw new ConflictException('You already have a creator profile.');
        }

        const profile = await this.prisma.hubCreatorProfile.create({
            data: {
                userId,
                bio: dto.bio,
                skills: dto.skills ?? [],
                tracks: dto.tracks,
                portfolioLinks: dto.portfolioLinks ?? [],
                socialLinks: dto.socialLinks ?? {},
            },
        });

        await this.audit.log({
            userId,
            action: 'HUB_CREATOR_PROFILE_CREATED',
            entityType: 'HubCreatorProfile',
            entityId: profile.id,
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return profile;
    }

    async getCreatorProfile(userId: string) {
        const profile = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
            include: {
                verification: {
                    include: { submittedSamples: true },
                },
            },
        });
        if (!profile) throw new NotFoundException('Creator profile not found.');
        return profile;
    }

    async getCreatorProfileById(creatorId: string) {
        const profile = await this.prisma.hubCreatorProfile.findUnique({
            where: { id: creatorId },
            include: {
                listings: {
                    where: { status: ProjectHubStatus.PUBLISHED },
                    take: 6,
                    orderBy: { totalSales: 'desc' },
                },
            },
        });
        if (!profile) throw new NotFoundException('Creator not found.');
        return profile;
    }

    async updateCreatorProfile(
        userId: string,
        dto: UpdateCreatorProfileDto,
        req?: any,
    ) {
        const profile = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!profile) throw new NotFoundException('Creator profile not found.');

        return this.prisma.hubCreatorProfile.update({
            where: { userId },
            data: {
                bio: dto.bio ?? profile.bio,
                skills: dto.skills ?? profile.skills,
                tracks: dto.tracks ?? profile.tracks,
                portfolioLinks: dto.portfolioLinks ?? profile.portfolioLinks,
                socialLinks: (dto.socialLinks as any) ?? profile.socialLinks,
                availableForHire:
                    dto.availableForHire ?? profile.availableForHire,
            },
        });
    }

    async listCreators(query: {
        search?: string;
        track?: string;
        isVerified?: boolean;
        page?: number;
        limit?: number;
    }) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        const skip = (page - 1) * limit;

        const where: any = { isVerified: true, availableForHire: true };

        if (query.isVerified !== undefined)
            where.isVerified = query.isVerified;
        if (query.track) where.tracks = { in: [query.track, 'BOTH'] };
        if (query.search) {
            where.OR = [
                { bio: { contains: query.search, mode: 'insensitive' } },
                { skills: { has: query.search } },
            ];
        }

        const [items, total] = await Promise.all([
            this.prisma.hubCreatorProfile.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ averageRating: 'desc' }, { completedOrders: 'desc' }],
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
            }),
            this.prisma.hubCreatorProfile.count({ where }),
        ]);

        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    // ─────────────────────────────────────────────────────────────
    // 2. VERIFICATION
    // ─────────────────────────────────────────────────────────────

    async submitVerification(
        userId: string,
        dto: SubmitVerificationDto,
        req?: any,
    ) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
            include: { verification: true },
        });
        if (!creator) throw new NotFoundException('Creator profile not found.');

        if (
            creator.verification?.status === 'APPROVED'
        ) {
            throw new ConflictException('Already verified.');
        }

        // Upsert verification record
        const verification = await this.prisma.$transaction(async (tx) => {
            // Delete old samples if resubmitting
            if (creator.verification) {
                await tx.hubVerificationSample.deleteMany({
                    where: { verificationId: creator.verification.id },
                });
                await tx.hubCreatorVerification.update({
                    where: { creatorId: creator.id },
                    data: {
                        status: 'PENDING',
                        resubmittedAt: new Date(),
                        rejectionReason: null,
                    },
                });
            }

            const verif = creator.verification
                ? await tx.hubCreatorVerification.findUnique({
                    where: { creatorId: creator.id },
                })
                : await tx.hubCreatorVerification.create({
                    data: { creatorId: creator.id },
                });

            // Create samples
            await tx.hubVerificationSample.createMany({
                data: dto.samples.map((s) => ({
                    verificationId: verif!.id,
                    fileUrl: s.fileUrl,
                    type: s.type as any,
                    description: s.description,
                })),
            });

            return tx.hubCreatorVerification.findUnique({
                where: { creatorId: creator.id },
                include: { submittedSamples: true },
            });
        });

        await this.audit.log({
            userId,
            action: 'HUB_VERIFICATION_SUBMITTED',
            entityType: 'HubCreatorVerification',
            entityId: verification!.id,
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return verification;
    }

    async reviewVerification(
        adminUserId: string,
        creatorId: string, // HubCreatorProfile.id
        dto: ReviewVerificationDto,
        req?: any,
    ) {
        const verification = await this.prisma.hubCreatorVerification.findUnique(
            {
                where: { creatorId },
            },
        );
        if (!verification) throw new NotFoundException('Verification not found.');

        await this.prisma.$transaction(async (tx) => {
            await tx.hubCreatorVerification.update({
                where: { creatorId },
                data: {
                    status: dto.status,
                    reviewerNotes: dto.reviewerNotes,
                    rejectionReason: dto.rejectionReason,
                    reviewedBy: adminUserId,
                    reviewedAt: new Date(),
                    plagiarismScore: dto.plagiarismScore,
                },
            });

            if (dto.status === 'APPROVED') {
                await tx.hubCreatorProfile.update({
                    where: { id: creatorId },
                    data: {
                        isVerified: true,
                        verifiedAt: new Date(),
                        verificationFee: new Decimal(VERIFICATION_FEE_NGN),
                    },
                });
            }
        });

        await this.audit.log({
            userId: adminUserId,
            action: `HUB_VERIFICATION_${dto.status}`,
            entityType: 'HubCreatorVerification',
            entityId: verification.id,
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return { success: true, status: dto.status };
    }

    async getPendingVerifications(page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
            this.prisma.hubCreatorVerification.findMany({
                where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } },
                skip,
                take: limit,
                orderBy: { createdAt: 'asc' },
                include: {
                    creator: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true,
                                    email: true,
                                },
                            },
                        },
                    },
                    submittedSamples: true,
                },
            }),
            this.prisma.hubCreatorVerification.count({
                where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } },
            }),
        ]);
        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    // ─────────────────────────────────────────────────────────────
    // 3. PROJECTS (MARKETPLACE STORE)
    // ─────────────────────────────────────────────────────────────

    async createProject(
        userId: string,
        dto: CreateProjectDto,
        req?: any,
    ) {
        const creator = await this.requireVerifiedCreator(userId);

        const activeListingCount = await this.prisma.hubProject.count({
            where: { creatorId: creator.id, status: { in: [ProjectHubStatus.DRAFT, ProjectHubStatus.PUBLISHED] } },
        });
        await this.entitlementsService.assertWithinLimit(
            { userId, productKey: 'PROJECTHUB_CREATOR' },
            'maxActiveListings',
            activeListingCount,
        );

        const slug = await this.generateUniqueProjectSlug(dto.title);

        const project = await this.prisma.$transaction(async (tx) => {
            const proj = await tx.hubProject.create({
                data: {
                    creatorId: creator.id,
                    title: dto.title,
                    slug,
                    description: dto.description,
                    shortDescription: dto.shortDescription,
                    category: dto.category,
                    tags: dto.tags ?? [],
                    price: new Decimal(dto.price),
                    originalPrice: dto.originalPrice
                        ? new Decimal(dto.originalPrice)
                        : null,
                    licenseType: dto.licenseType,
                    institutionLevel: dto.institutionLevel,
                    techStack: dto.techStack ?? [],
                    chapters: dto.chapters,
                    pageCount: dto.pageCount,
                    language: dto.language ?? 'en',
                    previewFileUrl: dto.previewFileUrl,
                    thumbnailUrl: dto.thumbnailUrl,
                    status: ProjectHubStatus.DRAFT,
                },
            });

            // Create project files
            if (dto.files?.length) {
                await tx.hubProjectFile.createMany({
                    data: dto.files.map((f) => ({
                        projectId: proj.id,
                        label: f.label,
                        fileUrl: f.fileUrl,
                        type: f.type,
                        sizeBytes: f.sizeBytes,
                        isPreview: f.isPreview ?? false,
                    })),
                });
            }

            // Link to topics
            if (dto.topicIds?.length) {
                await tx.hubProjectTopic.createMany({
                    data: dto.topicIds.map((topicId) => ({
                        projectId: proj.id,
                        topicId,
                    })),
                    skipDuplicates: true,
                });
            }

            return proj;
        });

        await this.audit.log({
            userId,
            action: 'HUB_PROJECT_CREATED',
            entityType: 'HubProject',
            entityId: project.id,
            metadata: { title: dto.title, category: dto.category },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return project;
    }

    async getProjects(query: ProjectQueryDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        const skip = (page - 1) * limit;

        const where: any = { status: ProjectHubStatus.PUBLISHED };

        if (query.category) where.category = query.category;
        if (query.institutionLevel)
            where.institutionLevel = query.institutionLevel;
        if (query.isFeatured !== undefined) where.isFeatured = query.isFeatured;
        if (query.tag) where.tags = { has: query.tag };
        if (query.creatorId) where.creatorId = query.creatorId;
        if (query.minPrice || query.maxPrice) {
            where.price = {};
            if (query.minPrice)
                where.price.gte = new Decimal(query.minPrice);
            if (query.maxPrice)
                where.price.lte = new Decimal(query.maxPrice);
        }
        if (query.search) {
            where.OR = [
                { title: { contains: query.search, mode: 'insensitive' } },
                {
                    description: {
                        contains: query.search,
                        mode: 'insensitive',
                    },
                },
                { tags: { has: query.search } },
            ];
        }

        const orderBy: any = {};
        if (query.sortBy) {
            orderBy[query.sortBy] = query.sortOrder ?? 'desc';
        } else {
            orderBy.createdAt = 'desc';
        }

        const [items, total] = await Promise.all([
            this.prisma.hubProject.findMany({
                where,
                skip,
                take: limit,
                orderBy,
                include: {
                    creator: {
                        select: {
                            id: true,
                            isVerified: true,
                            averageRating: true,
                            user: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    avatar: true,
                                },
                            },
                        },
                    },
                    deliverables: {
                        where: { isPreview: true },
                    },
                },
            }),
            this.prisma.hubProject.count({ where }),
        ]);

        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    async getProjectById(id: string) {
        const project = await this.prisma.hubProject.findUnique({
            where: { id, status: ProjectHubStatus.PUBLISHED },
            include: {
                creator: {
                    include: {
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                                avatar: true,
                            },
                        },
                    },
                },
                deliverables: { where: { isPreview: true } },
                reviews: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                },
                topics: { include: { topic: true } },
            },
        });

        if (!project) throw new NotFoundException('Project not found.');

        // Increment view count (fire-and-forget)
        this.prisma.hubProject
            .update({
                where: { id },
                data: { viewCount: { increment: 1 } },
            })
            .catch(() => { });

        return project;
    }

    async getMyProjects(userId: string, status?: ProjectHubStatus) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!creator) throw new NotFoundException('Creator profile not found.');

        const where: any = { creatorId: creator.id };
        if (status) where.status = status;

        return this.prisma.hubProject.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                deliverables: true,
                reviews: { take: 3, orderBy: { createdAt: 'desc' } },
            },
        });
    }

    async updateProject(
        userId: string,
        projectId: string,
        dto: UpdateProjectDto,
        req?: any,
    ) {
        const creator = await this.requireVerifiedCreator(userId);
        const project = await this.prisma.hubProject.findUnique({
            where: { id: projectId },
        });
        if (!project) throw new NotFoundException('Project not found.');
        if (project.creatorId !== creator.id)
            throw new ForbiddenException('Not your project.');

        return this.prisma.hubProject.update({
            where: { id: projectId },
            data: {
                ...(dto.title && { title: dto.title }),
                ...(dto.description && { description: dto.description }),
                ...(dto.shortDescription !== undefined && {
                    shortDescription: dto.shortDescription,
                }),
                ...(dto.price !== undefined && {
                    price: new Decimal(dto.price),
                }),
                ...(dto.originalPrice !== undefined && {
                    originalPrice: new Decimal(dto.originalPrice),
                }),
                ...(dto.licenseType && { licenseType: dto.licenseType }),
                ...(dto.institutionLevel && {
                    institutionLevel: dto.institutionLevel,
                }),
                ...(dto.techStack && { techStack: dto.techStack }),
                ...(dto.tags && { tags: dto.tags }),
                ...(dto.chapters !== undefined && { chapters: dto.chapters }),
                ...(dto.pageCount !== undefined && { pageCount: dto.pageCount }),
                ...(dto.previewFileUrl && {
                    previewFileUrl: dto.previewFileUrl,
                }),
                ...(dto.thumbnailUrl && { thumbnailUrl: dto.thumbnailUrl }),
            },
        });
    }

    async publishProject(
        userId: string,
        projectId: string,
        publish: boolean,
        req?: any,
    ) {
        const creator = await this.requireVerifiedCreator(userId);
        const project = await this.prisma.hubProject.findUnique({
            where: { id: projectId },
            include: { deliverables: true },
        });
        if (!project) throw new NotFoundException('Project not found.');
        if (project.creatorId !== creator.id)
            throw new ForbiddenException('Not your project.');

        if (publish) {
            // Validate project has files before publishing
            const nonPreviewFiles = project.deliverables.filter(
                (d) => !d.isPreview,
            );
            if (nonPreviewFiles.length === 0) {
                throw new BadRequestException(
                    'Add at least one deliverable file before publishing.',
                );
            }
        }

        const updated = await this.prisma.hubProject.update({
            where: { id: projectId },
            data: {
                status: publish
                    ? ProjectHubStatus.PUBLISHED
                    : ProjectHubStatus.DRAFT,
                publishedAt: publish ? new Date() : null,
            },
        });

        await this.audit.log({
            userId,
            action: publish ? 'HUB_PROJECT_PUBLISHED' : 'HUB_PROJECT_UNPUBLISHED',
            entityType: 'HubProject',
            entityId: projectId,
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return updated;
    }

    private async generateUniqueProjectSlug(title: string): Promise<string> {
        let slug = this.slugify(title);
        let count = 0;
        let uniqueSlug = slug;

        while (true) {
            const existing = await this.prisma.hubProject.findFirst({
                where: { slug: uniqueSlug },
            });
            if (!existing) break;
            count++;
            uniqueSlug = `${slug}-${count}`;
        }

        return uniqueSlug;
    }

    // ─────────────────────────────────────────────────────────────
    // 4. TOPICS HUB
    // ─────────────────────────────────────────────────────────────

    async createTopic(userId: string, dto: CreateTopicDto, req?: any) {
        // System org members (isSystem role in isSystem org) bypass — they
        // already have access to everything on the platform.
        const isSystemAdmin = await this.prisma.membership.findFirst({
            where: {
                userId,
                org: { isSystem: true },
                role: { isSystem: true },
            },
        });

        if (!isSystemAdmin) {
            // Not platform admin — must be a verified creator.
            // requireVerifiedCreator throws ForbiddenException otherwise.
            await this.requireVerifiedCreator(userId);
        }

        const slug = await this.generateUniqueTopicSlug(dto.title);

        const topic = await this.prisma.hubTopic.create({
            data: {
                title: dto.title,
                slug,
                description: dto.description,
                category: dto.category,
                tags: dto.tags ?? [],
                institutionLevel: dto.institutionLevel,
                techStack: dto.techStack ?? [],
                difficulty: dto.difficulty,
                createdBy: userId,
            },
        });

        await this.audit.log({
            userId,
            action: 'HUB_TOPIC_CREATED',
            entityType: 'HubTopic',
            entityId: topic.id,
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return topic;
    }

    async getTopics(query: TopicQueryDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        const skip = (page - 1) * limit;

        const where: any = {};
        if (query.category) where.category = query.category;
        if (query.institutionLevel)
            where.institutionLevel = query.institutionLevel;
        if (query.isTrending) where.isTrending = true;
        if (query.search) {
            where.OR = [
                { title: { contains: query.search, mode: 'insensitive' } },
                { tags: { has: query.search } },
            ];
        }

        const [items, total] = await Promise.all([
            this.prisma.hubTopic.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ isTrending: 'desc' }, { viewCount: 'desc' }],
                include: {
                    _count: {
                        select: { projects: true, requests: true },
                    },
                },
            }),
            this.prisma.hubTopic.count({ where }),
        ]);

        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    async getTopicById(id: string) {
        const topic = await this.prisma.hubTopic.findUnique({
            where: { id },
            include: {
                projects: {
                    include: {
                        project: {
                            include: {
                                creator: {
                                    select: {
                                        id: true,
                                        isVerified: true,
                                        averageRating: true,
                                        user: {
                                            select: {
                                                firstName: true,
                                                lastName: true,
                                                avatar: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                _count: { select: { requests: true } },
            },
        });

        if (!topic) throw new NotFoundException('Topic not found.');

        // Increment view count
        this.prisma.hubTopic
            .update({
                where: { id },
                data: { viewCount: { increment: 1 } },
            })
            .catch(() => { });

        return topic;
    }

    private async generateUniqueTopicSlug(title: string): Promise<string> {
        let slug = this.slugify(title);
        let count = 0;
        let uniqueSlug = slug;

        while (true) {
            const existing = await this.prisma.hubTopic.findFirst({
                where: { slug: uniqueSlug },
            });
            if (!existing) break;
            count++;
            uniqueSlug = `${slug}-${count}`;
        }

        return uniqueSlug;
    }

    // ─────────────────────────────────────────────────────────────
    // 5. PROJECT REQUESTS (JOB BOARD)
    // ─────────────────────────────────────────────────────────────

    async createRequest(
        userId: string,
        dto: CreateRequestDto,
        req?: any,
    ) {
        // Validate deadline is in the future
        const deadline = new Date(dto.deadline);
        if (deadline <= new Date()) {
            throw new BadRequestException('Deadline must be in the future.');
        }

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + REQUEST_EXPIRY_DAYS);

        const request = await this.prisma.hubRequest.create({
            data: {
                userId,
                title: dto.title,
                description: dto.description,
                requirements: dto.requirements,
                budget: new Decimal(dto.budget),
                deadline,
                category: dto.category,
                institutionLevel: dto.institutionLevel,
                techStack: dto.techStack ?? [],
                deliverableTypes: dto.deliverableTypes ?? [],
                isPrivate: dto.isPrivate ?? false,
                topicId: dto.topicId,
                expiresAt,
                status: RequestStatus.OPEN,
            },
        });

        // Increment topic request count
        if (dto.topicId) {
            await this.prisma.hubTopic
                .update({
                    where: { id: dto.topicId },
                    data: { requestCount: { increment: 1 } },
                })
                .catch(() => { });
        }

        await this.audit.log({
            userId,
            action: 'HUB_REQUEST_CREATED',
            entityType: 'HubRequest',
            entityId: request.id,
            metadata: { title: dto.title, budget: dto.budget },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return request;
    }


    async getOpenRequests(userId: string | null, query: RequestQueryDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        const skip = (page - 1) * limit;

        const where: any = { status: RequestStatus.OPEN, isPrivate: false };

        if (query.category) where.category = query.category;
        if (query.institutionLevel) where.institutionLevel = query.institutionLevel;
        if (query.topicId) where.topicId = query.topicId;

        if (query.search) {
            where.OR = [
                { title: { contains: query.search, mode: 'insensitive' } },
                { description: { contains: query.search, mode: 'insensitive' } },
            ];
        }

        if (query.minBudget || query.maxBudget) {
            where.budget = {};
            if (query.minBudget) where.budget.gte = new Decimal(query.minBudget);
            if (query.maxBudget) where.budget.lte = new Decimal(query.maxBudget);
        }

        // ✅ If userId is provided, check if user is a verified creator
        let includeBidInfo = false;
        if (userId) {
            try {
                await this.requireVerifiedCreator(userId);
                includeBidInfo = true;
            } catch (error) {
                // User is not a verified creator, show only public info
                includeBidInfo = false;
            }
        }

        const [items, total] = await Promise.all([
            this.prisma.hubRequest.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    topic: { select: { id: true, title: true } },
                    // ✅ Only include bid count, not actual bids for non-creators
                    _count: { select: { bids: true } },
                    // If user is a verified creator, include bids
                    ...(includeBidInfo && userId ? {
                        bids: {
                            where: { creatorId: userId },
                            include: {
                                creator: {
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
                                },
                            },
                        },
                    } : {}),
                },
            }),
            this.prisma.hubRequest.count({ where }),
        ]);

        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    async getMyRequests(userId: string, status?: string) {
        const where: any = { userId };
        if (status) where.status = status;

        return this.prisma.hubRequest.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                bids: {
                    include: {
                        creator: {
                            include: {
                                user: {
                                    select: {
                                        firstName: true,
                                        lastName: true,
                                        avatar: true,
                                    },
                                },
                            },
                        },
                    },
                },
                topic: true,
                _count: { select: { bids: true } },
            },
        });
    }

    async getRequestById(id: string, userId: string) {
        const request = await this.prisma.hubRequest.findUnique({
            where: { id },
            include: {
                topic: true,
                bids: {
                    orderBy: { createdAt: 'asc' },
                    include: {
                        creator: {
                            include: {
                                user: {
                                    select: {
                                        firstName: true,
                                        lastName: true,
                                        avatar: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!request) throw new NotFoundException('Request not found.');

        // Only owner can see private requests or all bids
        const isOwner = request.userId === userId;

        // Creators only see bid count unless it's their own bid
        if (!isOwner) {
            const creator = await this.prisma.hubCreatorProfile.findUnique({
                where: { userId },
            });
            return {
                ...request,
                bids: request.bids.filter(
                    (b) => b.creatorId === creator?.id,
                ),
            };
        }

        return request;
    }

    async cancelRequest(userId: string, requestId: string, req?: any) {
        const request = await this.prisma.hubRequest.findUnique({
            where: { id: requestId },
        });
        if (!request) throw new NotFoundException('Request not found.');
        if (request.userId !== userId)
            throw new ForbiddenException('Not your request.');
        if (request.status !== RequestStatus.OPEN) {
            throw new BadRequestException(
                'Only open requests can be cancelled.',
            );
        }

        return this.prisma.hubRequest.update({
            where: { id: requestId },
            data: { status: RequestStatus.CANCELLED },
        });
    }

    // ─────────────────────────────────────────────────────────────
    // 6. BIDS
    // ─────────────────────────────────────────────────────────────

    async submitBid(userId: string, dto: CreateBidDto, req?: any) {
        const creator = await this.requireVerifiedCreator(userId);

        const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const bidsThisMonth = await this.prisma.hubBid.count({
            where: { creatorId: creator.id, createdAt: { gte: startOfMonth } },
        });
        await this.entitlementsService.assertWithinLimit(
            { userId, productKey: 'PROJECTHUB_CREATOR' },
            'bidsPerMonth',
            bidsThisMonth,
        );

        const request = await this.prisma.hubRequest.findUnique({
            where: { id: dto.requestId },
            include: { _count: { select: { bids: true } } },
        });
        if (!request) throw new NotFoundException('Request not found.');
        if (request.status !== RequestStatus.OPEN) {
            throw new BadRequestException('Request is no longer accepting bids.');
        }

        // Cannot bid on own request (if creator is also buyer)
        if (request.userId === userId) {
            throw new ForbiddenException('Cannot bid on your own request.');
        }

        // Max bids check
        if (request._count.bids >= MAX_BIDS_PER_REQUEST) {
            throw new BadRequestException('This request has reached its maximum bids.');
        }

        // One bid per creator per request
        const existingBid = await this.prisma.hubBid.findUnique({
            where: {
                requestId_creatorId: {
                    requestId: dto.requestId,
                    creatorId: creator.id,
                },
            },
        });
        if (existingBid) {
            throw new ConflictException(
                'You have already submitted a bid for this request.',
            );
        }

        const bid = await this.prisma.hubBid.create({
            data: {
                requestId: dto.requestId,
                creatorId: creator.id,
                price: new Decimal(dto.price),
                deliveryDays: dto.deliveryDays,
                proposal: dto.proposal,
                sampleUrl: dto.sampleUrl,
                status: BidStatus.PENDING,
            },
        });

        await this.audit.log({
            userId,
            action: 'HUB_BID_SUBMITTED',
            entityType: 'HubBid',
            entityId: bid.id,
            metadata: { requestId: dto.requestId, price: dto.price },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return bid;
    }

    async updateBid(userId: string, bidId: string, dto: any, req?: any) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!creator) throw new NotFoundException('Creator profile not found.');

        const bid = await this.prisma.hubBid.findUnique({
            where: { id: bidId },
            include: { request: true },
        });
        if (!bid) throw new NotFoundException('Bid not found.');
        if (bid.creatorId !== creator.id)
            throw new ForbiddenException('Not your bid.');
        if (bid.status !== BidStatus.PENDING) {
            throw new BadRequestException('Can only update pending bids.');
        }

        return this.prisma.hubBid.update({
            where: { id: bidId },
            data: {
                ...(dto.price && { price: new Decimal(dto.price) }),
                ...(dto.deliveryDays && { deliveryDays: dto.deliveryDays }),
                ...(dto.proposal && { proposal: dto.proposal }),
                ...(dto.sampleUrl !== undefined && {
                    sampleUrl: dto.sampleUrl,
                }),
            },
        });
    }

    async withdrawBid(userId: string, bidId: string, req?: any) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!creator) throw new NotFoundException('Creator profile not found.');

        const bid = await this.prisma.hubBid.findUnique({
            where: { id: bidId },
        });
        if (!bid) throw new NotFoundException('Bid not found.');
        if (bid.creatorId !== creator.id)
            throw new ForbiddenException('Not your bid.');
        if (bid.status !== BidStatus.PENDING) {
            throw new BadRequestException('Can only withdraw pending bids.');
        }

        return this.prisma.hubBid.update({
            where: { id: bidId },
            data: { status: BidStatus.WITHDRAWN },
        });
    }

    /** Buyer accepts a bid — this creates the order */
    async acceptBid(
        userId: string,
        dto: AcceptBidDto,
        req?: any,
    ) {
        const bid = await this.prisma.hubBid.findUnique({
            where: { id: dto.bidId },
            include: {
                request: true,
                creator: true,
            },
        });
        if (!bid) throw new NotFoundException('Bid not found.');
        if (bid.request.userId !== userId)
            throw new ForbiddenException('Not your request.');
        if (bid.request.status !== RequestStatus.OPEN) {
            throw new BadRequestException('Request is no longer open.');
        }
        if (bid.status !== BidStatus.PENDING) {
            throw new BadRequestException('Bid is not available.');
        }

        const deadline = new Date();
        deadline.setDate(deadline.getDate() + bid.deliveryDays);

        const { platformFee, creatorShare } = await this.calculateFees(
            parseFloat(bid.price.toString()),
            bid.creator.userId,
        );

        const result = await this.prisma.$transaction(async (tx) => {
            // Create order
            const order = await tx.hubOrder.create({
                data: {
                    buyerId: userId,
                    creatorId: bid.creatorId,
                    requestId: bid.requestId,
                    agreedPrice: bid.price,
                    platformFee: new Decimal(platformFee),
                    creatorShare: new Decimal(creatorShare),
                    deadline,
                    status: OrderStatus.PENDING,
                    maxRevisions: MAX_REVISIONS_DEFAULT,
                },
            });

            // Accept winning bid
            await tx.hubBid.update({
                where: { id: dto.bidId },
                data: { status: BidStatus.ACCEPTED },
            });

            // Reject all other bids on this request
            await tx.hubBid.updateMany({
                where: {
                    requestId: bid.requestId,
                    id: { not: dto.bidId },
                    status: BidStatus.PENDING,
                },
                data: { status: BidStatus.REJECTED },
            });

            // Update request status
            await tx.hubRequest.update({
                where: { id: bid.requestId },
                data: {
                    status: RequestStatus.ASSIGNED,
                    selectedBidId: dto.bidId,
                    assignedAt: new Date(),
                },
            });

            return order;
        });

        await this.audit.log({
            userId,
            action: 'HUB_BID_ACCEPTED',
            entityType: 'HubOrder',
            entityId: result.id,
            metadata: {
                bidId: dto.bidId,
                price: bid.price.toString(),
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return result;
    }

    // ─────────────────────────────────────────────────────────────
    // 7. BUY READY-MADE PROJECT (DIRECT PURCHASE)
    // ─────────────────────────────────────────────────────────────

    async buyProject(userId: string, dto: BuyProjectDto, req?: any) {
        const project = await this.prisma.hubProject.findUnique({
            where: { id: dto.projectId, status: ProjectHubStatus.PUBLISHED },
            include: { creator: true, deliverables: true },
        });
        if (!project) throw new NotFoundException('Project not found.');

        // Cannot buy your own project
        if (project.creator.userId === userId) {
            throw new ForbiddenException('Cannot purchase your own project.');
        }

        // Check if already purchased
        const existingOrder = await this.prisma.hubOrder.findFirst({
            where: {
                buyerId: userId,
                projectId: dto.projectId,
                status: {
                    in: [OrderStatus.COMPLETED, OrderStatus.IN_PROGRESS, OrderStatus.PENDING],
                },
            },
        });
        if (existingOrder) {
            throw new ConflictException('You have already purchased this project.');
        }

        const price = parseFloat(project.price.toString());
        const { platformFee, creatorShare } = await this.calculateFees(price, project.creator.userId);

        const deadline = new Date();
        deadline.setDate(deadline.getDate() + 1); // Immediate download

        const order = await this.prisma.hubOrder.create({
            data: {
                buyerId: userId,
                creatorId: project.creatorId,
                projectId: dto.projectId,
                agreedPrice: project.price,
                platformFee: new Decimal(platformFee),
                creatorShare: new Decimal(creatorShare),
                deadline,
                status: OrderStatus.PENDING,
                maxRevisions: 0, // No revisions for store purchases
            },
        });

        await this.audit.log({
            userId,
            action: 'HUB_PROJECT_PURCHASED',
            entityType: 'HubOrder',
            entityId: order.id,
            metadata: {
                projectId: dto.projectId,
                price: price,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return {
            orderId: order.id,
            amount: price,
            message: 'Order created. Complete payment to access your files.',
        };
    }

    // ─────────────────────────────────────────────────────────────
    // PAYMENTS & ESCROW - UPDATED
    // ─────────────────────────────────────────────────────────────

    async initiatePayment(
        userId: string,
        dto: InitiatePaymentDto,
        req?: any
    ) {
        const order = await this.requireOrderBuyer(dto.orderId, userId);

        if (order.status !== OrderStatus.PENDING) {
            throw new BadRequestException('Order is not awaiting payment.');
        }
        if (order.payment) {
            throw new ConflictException('Payment already initiated for this order.');
        }

        const amount = parseFloat(order.agreedPrice.toString());
        const platformFee = parseFloat(order.platformFee.toString());
        const creatorShare = parseFloat(order.creatorShare.toString());

        // Check if user has sufficient wallet balance for wallet payment
        let walletBalance = 0;
        if (dto.provider === 'WALLET') {
            const wallet = await this.walletService.getWallet(userId);
            walletBalance = parseFloat(wallet.balance.toString());

            if (walletBalance < amount) {
                throw new BadRequestException(
                    `Insufficient wallet balance. You have ${walletBalance} but need ${amount}`
                );
            }
        }

        // Create payment record in HELD state
        const payment = await this.prisma.hubPayment.create({
            data: {
                orderId: dto.orderId,
                amount: order.agreedPrice,
                platformFee: order.platformFee,
                creatorShare: order.creatorShare,
                currency: 'NGN',
                status: EscrowStatus.HELD,
                provider: dto.provider,
            },
        });

        let response: any = {
            paymentId: payment.id,
            amount,
            currency: 'NGN',
            breakdown: { platformFee, creatorShare },
        };

        // If Paystack, initialize payment
        if (dto.provider === 'PAYSTACK') {
            const user = await this.prisma.user.findUnique({
                where: { id: userId },
                select: { email: true, firstName: true, lastName: true },
            });

            const callbackUrl = `${process.env.FRONTEND_URL}/projecthub/payment/callback?orderId=${dto.orderId}&paymentId=${payment.id}`;

            const paystackPayload = {
                email: user?.email || '',
                amount: amount * 100, // Paystack uses kobo
                metadata: {
                    orderId: dto.orderId,
                    paymentId: payment.id,
                    type: 'PROJECT_HUB_PURCHASE',
                    userId: userId,
                },
                callback_url: callbackUrl,
            };

            const paystackResponse = await this.paystackService.initializeTransaction(paystackPayload);

            response.authorizationUrl = paystackResponse.data.authorization_url;
            response.reference = paystackResponse.data.reference;
            response.message = 'Redirect to Paystack to complete payment';

            // Save reference to payment
            await this.prisma.hubPayment.update({
                where: { id: payment.id },
                data: { providerRef: paystackResponse.data.reference },
            });
            // initiatePayment — WALLET branch fixed to activate the order
            // directly instead of round-tripping through a reference that
            // was never actually persisted anywhere
        } else if (dto.provider === 'WALLET') {
            try {
                const debitResult = await this.walletService.debit({
                    userId,
                    amount,
                    reference: `PROJECT_${dto.orderId}_${payment.id}`,
                    category: TransactionCategory.SERVICE_PURCHASE,
                    narration: `Payment for project order #${dto.orderId.slice(0, 8)}`,
                    meta: { orderId: dto.orderId, paymentId: payment.id },
                });

                await this.activateOrder({ ...payment, order }, userId);

                // ✅ Close out the ledger entry — it's confirmed and final,
                // not sitting in a PENDING state that refund() could reverse.
                await this.walletService.markSuccess(`PROJECT_${dto.orderId}_${payment.id}`);

                response.message = 'Payment successful via wallet';
                response.walletBalance = debitResult.balance;
            } catch (error) {
                await this.prisma.hubPayment.delete({ where: { id: payment.id } });
                throw new BadRequestException(error.message || 'Wallet payment failed');
            }
        }

        await this.audit.log({
            userId,
            action: 'HUB_PAYMENT_INITIATED',
            entityType: 'HubPayment',
            entityId: payment.id,
            metadata: {
                amount,
                provider: dto.provider,
                orderId: dto.orderId,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return response;
    }

    async confirmPayment(
        userId: string,
        dto: VerifyPaymentDto,
        req?: any,
    ) {
        let payment;

        // If reference is a payment ID from wallet, find by id
        if (dto.reference && dto.reference.startsWith('PROJECT_')) {
            payment = await this.prisma.hubPayment.findFirst({
                where: {
                    providerRef: dto.reference,
                    order: { buyerId: userId },
                },
                include: { order: true },
            });
        } else {
            // Find by providerRef (Paystack reference)
            payment = await this.prisma.hubPayment.findFirst({
                where: {
                    providerRef: dto.reference,
                    order: { buyerId: userId },
                },
                include: { order: true },
            });
        }

        if (!payment) {
            // Try to find by payment id
            payment = await this.prisma.hubPayment.findFirst({
                where: {
                    id: dto.reference,
                    order: { buyerId: userId },
                },
                include: { order: true },
            });
        }

        if (!payment) {
            throw new NotFoundException('Payment record not found.');
        }

        // If already confirmed, return success
        if (payment.status === EscrowStatus.RELEASED) {
            return { success: true, orderId: payment.orderId, alreadyConfirmed: true };
        }

        // For Paystack payments, verify with Paystack
        if (payment.provider === 'PAYSTACK' && payment.providerRef) {
            try {
                const verification = await this.paystackService.verifyTransaction(payment.providerRef);

                if (!verification || verification.data?.status !== 'success') {
                    throw new BadRequestException('Payment verification failed. Please try again.');
                }
            } catch (error) {
                this.logger.error('Paystack verification failed:', error);
                throw new BadRequestException('Payment verification failed. Please try again.');
            }
        }



        // Process order activation
        await this.activateOrder(payment, userId, req);

        await this.audit.log({
            userId,
            action: 'HUB_PAYMENT_CONFIRMED',
            entityType: 'HubPayment',
            entityId: payment.id,
            metadata: { reference: dto.reference },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return { success: true, orderId: payment.orderId };
    }

    // Add this public method for webhook activation
    async activateOrderFromWebhook(payment: any, userId: string) {
        return this.activateOrder(payment, userId, null);
    }

    // Make activateOrder public or expose it via a public method
    // activateOrder — store purchases now actually settle real money
    private async activateOrder(payment: any, userId: string, req?: any) {
        const order = payment.order as any;

        await this.prisma.$transaction(async (tx) => {
            await tx.hubPayment.update({
                where: { id: payment.id },
                data: { status: EscrowStatus.HELD, heldAt: new Date() },
            });

            await tx.hubOrder.update({
                where: { id: payment.orderId },
                data: { status: OrderStatus.IN_PROGRESS },
            });

            if (order.requestId) {
                await tx.hubRequest.update({
                    where: { id: order.requestId },
                    data: { status: RequestStatus.IN_PROGRESS },
                });
            }
        });

        // Direct store purchase: the deliverable is available immediately,
        // so settle and complete the order right away instead of waiting
        // for a buyer approval step.
        if (order.projectId) {
            await this.settlePayment({
                orderId: order.id,
                paymentId: payment.id,
                creatorId: order.creatorId,
                buyerId: order.buyerId,
                platformFee: parseFloat(order.platformFee.toString()),
                creatorShare: parseFloat(order.creatorShare.toString()),
                totalAmount: parseFloat(order.agreedPrice.toString()),
            });

            await this.prisma.hubOrder.update({
                where: { id: payment.orderId },
                data: { status: OrderStatus.COMPLETED, completedAt: new Date() },
            });
            await this.prisma.hubPayment.update({
                where: { id: payment.id },
                data: { status: EscrowStatus.RELEASED, releasedAt: new Date() },
            });
            await this.prisma.hubProject.update({
                where: { id: order.projectId },
                data: { totalSales: { increment: 1 } },
            });
        }

        const thread = await this.createProjectRoom(payment.orderId, userId, order.creatorId);
        await this.prisma.hubOrder.update({
            where: { id: payment.orderId },
            data: { threadId: thread.id },
        });

        await this.sendPaymentConfirmationEmail(userId, payment, order);
    }

    private async createProjectRoom(orderId: string, buyerId: string, creatorId: string) {
        // Get creator's user ID
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { id: creatorId },
            select: { userId: true },
        });

        // Find or create a system forum for project rooms
        let forum = await this.prisma.discussionForum.findFirst({
            where: {
                name: 'Project Rooms',
                courseId: null,
                moduleId: null,
                lessonId: null,
                // orgId: null,
            },
        });

        if (!forum) {
            forum = await this.prisma.discussionForum.create({
                data: {
                    name: 'Project Rooms',
                    description: 'Private project communication rooms'
                },
            });
        }

        // Create the private thread linked to the order
        const thread = await this.prisma.discussionThread.create({
            data: {
                forumId: forum.id,
                userId: buyerId,
                title: `Project Room: Order ${orderId.slice(0, 8).toUpperCase()}`,
                content: 'Welcome to your project room. All communication about this order happens here.',
                isPinned: false,
                isLocked: false,
            },
        });

        return thread;
    }

    private async sendPaymentConfirmationEmail(userId: string, payment: any, order: any) {
        try {
            const user = await this.prisma.user.findUnique({
                where: { id: userId },
                select: { email: true, firstName: true, lastName: true },
            });

            if (user?.email) {
                // Send email using your mail service
                // await this.mailService.sendPaymentConfirmation({
                //     to: user.email,
                //     userName: `${user.firstName} ${user.lastName}`.trim(),
                //     orderId: order.id,
                //     amount: payment.amount.toString(),
                //     orderTitle: order.project?.title || order.request?.title || 'Order',
                // });
            }
        } catch (error) {
            this.logger.error('Failed to send payment confirmation email:', error);
        }
    }

    // ─────────────────────────────────────────────────────────────
    // WEBHOOK - For Paystack
    // ─────────────────────────────────────────────────────────────

    async handlePaystackWebhook(body: any, signature: string) {
        // Verify webhook signature
        const isValid = this.paystackService.verifyWebhookSignature(signature, JSON.stringify(body));

        if (!isValid) {
            throw new ForbiddenException('Invalid webhook signature');
        }

        const event = body.event;
        const data = body.data;

        if (event === 'charge.success') {
            const reference = data.reference;
            const metadata = data.metadata;

            // Find payment by reference
            const payment = await this.prisma.hubPayment.findFirst({
                where: { providerRef: reference },
                include: { order: true },
            });

            if (payment && payment.status === EscrowStatus.HELD) {
                // Process order activation
                await this.activateOrder(payment, metadata?.userId, null);

                this.logger.log(`✅ Webhook: Payment confirmed for order ${payment.orderId}`);
                return { success: true, message: 'Payment confirmed' };
            }
        }

        return { success: true, message: 'Webhook processed' };
    }

    // ─────────────────────────────────────────────────────────────
    // RELEASE ESCROW TO CREATOR
    // ─────────────────────────────────────────────────────────────
    // releaseEscrow now just orchestrates status changes and
    // delegates the actual money movement to settlePayment
    private async releaseEscrow(orderId: string) {
        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
            include: { payment: true },
        });
        if (!order || !order.payment) throw new NotFoundException('Order/payment not found.');

        const platformFee = parseFloat(order.platformFee.toString());
        const creatorShare = parseFloat(order.creatorShare.toString());
        const totalAmount = parseFloat(order.agreedPrice.toString());

        await this.settlePayment({
            orderId: order.id,
            paymentId: order.payment.id,
            creatorId: order.creatorId,
            buyerId: order.buyerId,
            platformFee,
            creatorShare,
            totalAmount,
        });

        await this.prisma.hubPayment.update({
            where: { id: order.payment.id },
            data: { status: EscrowStatus.RELEASED, releasedAt: new Date() },
        });

        await this.prisma.hubOrder.update({
            where: { id: orderId },
            data: { status: OrderStatus.COMPLETED, completedAt: new Date() },
        });

        if (order.requestId) {
            await this.prisma.hubRequest.update({
                where: { id: order.requestId },
                data: { status: RequestStatus.COMPLETED },
            });
        }
    }
    // ─────────────────────────────────────────────────────────────
    // 9. ORDERS MANAGEMENT
    // ─────────────────────────────────────────────────────────────

    async getMyOrders(userId: string, query: OrderQueryDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        const skip = (page - 1) * limit;

        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });

        const where: any = {};

        if (query.role === 'buyer' || !query.role) {
            where.buyerId = userId;
        } else if (query.role === 'creator' && creator) {
            where.creatorId = creator.id;
        } else {
            // Show both
            where.OR = [
                { buyerId: userId },
                ...(creator ? [{ creatorId: creator.id }] : []),
            ];
        }

        // ✅ Support both single status or array of statuses
        if (query.status) {
            if (query.status === 'active') {
                where.status = { in: ['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'REVISION'] };
            } else {
                where.status = query.status;
            }
        }

        if (query.status) where.status = query.status;

        const [items, total] = await Promise.all([
            this.prisma.hubOrder.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    project: { select: { id: true, title: true, thumbnailUrl: true } },
                    request: { select: { id: true, title: true } },
                    // getMyOrders — send the full payment record so the escrow page
                    // (and anywhere else that shows payment status) actually has data
                    payment: {
                        select: {
                            id: true,
                            orderId: true,
                            amount: true,
                            platformFee: true,
                            creatorShare: true,
                            status: true,
                            heldAt: true,
                            releasedAt: true,
                            refundedAt: true,
                        },
                    },
                    milestones: { orderBy: { order: 'asc' } },
                    _count: { select: { deliverables: true } },
                },
            }),
            this.prisma.hubOrder.count({ where }),
        ]);

        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    async getOrderById(orderId: string, userId: string) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });

        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
            include: {
                project: {
                    include: {
                        deliverables: true,
                    },
                },
                request: true,
                payment: true,
                milestones: { orderBy: { order: 'asc' } },
                deliverables: { orderBy: { submittedAt: 'desc' } },
                reviews: true,
                dispute: true,
            },
        });

        if (!order) throw new NotFoundException('Order not found.');

        // Access control: only buyer or creator of the order
        const isBuyer = order.buyerId === userId;
        const isCreator = creator && order.creatorId === creator.id;
        if (!isBuyer && !isCreator) {
            throw new ForbiddenException('Access denied.');
        }

        // For store purchases: return project download files when completed
        if (order.projectId && order.status === OrderStatus.COMPLETED && isBuyer) {
            const projectFiles = await this.prisma.hubProjectFile.findMany({
                where: { projectId: order.projectId, isPreview: false },
            });
            return { ...order, downloadFiles: projectFiles };
        }

        return order;
    }

    // ─────────────────────────────────────────────────────────────
    // 10. DELIVERABLES & MILESTONES
    // ─────────────────────────────────────────────────────────────

    async submitDeliverable(
        userId: string,
        orderId: string,
        dto: SubmitDeliverableDto,
        req?: any,
    ) {
        const { order, creator } = await this.requireOrderCreator(orderId, userId);

        if (order.status !== OrderStatus.IN_PROGRESS && order.status !== OrderStatus.REVISION) {
            throw new BadRequestException('Order is not in a deliverable state.');
        }

        await this.prisma.$transaction(async (tx) => {
            // Create deliverables
            await tx.hubOrderDeliverable.createMany({
                data: dto.files.map((f) => ({
                    orderId,
                    label: f.label,
                    fileUrl: f.fileUrl,
                    type: f.type,
                    sizeBytes: f.sizeBytes,
                    revisionRound: order.revisionCount + 1,
                    isFinal: true,
                    note: dto.note,
                })),
            });

            // Update order status
            await tx.hubOrder.update({
                where: { id: orderId },
                data: { status: OrderStatus.SUBMITTED },
            });
        });

        await this.audit.log({
            userId,
            action: 'HUB_DELIVERABLE_SUBMITTED',
            entityType: 'HubOrder',
            entityId: orderId,
            metadata: { files: dto.files.length },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return { success: true, message: 'Work submitted. Waiting for buyer approval.' };
    }

    async requestRevision(
        userId: string,
        orderId: string,
        dto: RequestRevisionDto,
        req?: any,
    ) {
        const order = await this.requireOrderBuyer(orderId, userId);

        if (order.status !== OrderStatus.SUBMITTED) {
            throw new BadRequestException(
                'Can only request revisions on submitted work.',
            );
        }

        if (order.revisionCount >= order.maxRevisions) {
            throw new BadRequestException(
                `Maximum revisions (${order.maxRevisions}) reached. Please raise a dispute if unsatisfied.`,
            );
        }

        await this.prisma.hubOrder.update({
            where: { id: orderId },
            data: {
                status: OrderStatus.REVISION,
                revisionCount: { increment: 1 },
                lastRevisionNote: dto.reason,
            },
        });

        await this.audit.log({
            userId,
            action: 'HUB_REVISION_REQUESTED',
            entityType: 'HubOrder',
            entityId: orderId,
            metadata: { reason: dto.reason },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return { success: true, message: 'Revision requested. Creator will be notified.' };
    }

    async approveDelivery(
        userId: string,
        orderId: string,
        dto: ApproveDeliveryDto,
        req?: any,
    ) {
        const order = await this.requireOrderBuyer(orderId, userId);

        if (order.status !== OrderStatus.SUBMITTED) {
            throw new BadRequestException(
                'No pending submission to approve.',
            );
        }

        // This will now use the admin wallet service
        await this.releaseEscrow(orderId);

        await this.audit.log({
            userId,
            action: 'HUB_DELIVERY_APPROVED',
            entityType: 'HubOrder',
            entityId: orderId,
            metadata: { note: dto.note },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return { success: true, message: 'Delivery approved. Payment released to creator.' };
    }

    async createMilestone(
        userId: string,
        orderId: string,
        dto: CreateMilestoneDto,
        req?: any,
    ) {
        // Either buyer or creator can add milestones
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
        });
        if (!order) throw new NotFoundException('Order not found.');

        const isBuyer = order.buyerId === userId;
        const isCreator = creator && order.creatorId === creator.id;
        if (!isBuyer && !isCreator) throw new ForbiddenException('Access denied.');

        return this.prisma.hubMilestone.create({
            data: {
                orderId,
                title: dto.title,
                description: dto.description,
                dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
                order: dto.order,
            },
        });
    }

    async completeMilestone(
        userId: string,
        orderId: string,
        milestoneId: string,
        dto: CompleteMilestoneDto,
        req?: any,
    ) {
        const { order } = await this.requireOrderCreator(orderId, userId);

        const milestone = await this.prisma.hubMilestone.findUnique({
            where: { id: milestoneId },
        });
        if (!milestone || milestone.orderId !== orderId)
            throw new NotFoundException('Milestone not found.');

        return this.prisma.hubMilestone.update({
            where: { id: milestoneId },
            data: {
                isCompleted: true,
                completedAt: new Date(),
                note: dto.note,
            },
        });
    }

    // ─────────────────────────────────────────────────────────────
    // 11. PROJECT ROOM (EXTENDS EXISTING DISCUSSION SYSTEM)
    // ─────────────────────────────────────────────────────────────



    async sendProjectMessage(
        userId: string,
        orderId: string,
        dto: { content: string; attachmentUrls?: string[] },
        req?: any,
    ) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });

        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
        });
        if (!order) throw new NotFoundException('Order not found.');

        const isBuyer = order.buyerId === userId;
        const isCreator = creator && order.creatorId === creator.id;
        if (!isBuyer && !isCreator) {
            throw new ForbiddenException('Not a participant in this order.');
        }

        if (!order.threadId) {
            throw new BadRequestException(
                'Project room not yet created. Payment must be confirmed first.',
            );
        }

        // Block external contact info
        if (this.containsContactInfo(dto.content)) {
            throw new BadRequestException(
                'External contact sharing is not allowed. Please communicate within the platform.',
            );
        }

        // Post reply to the project room thread
        const reply = await this.prisma.discussionReply.create({
            data: {
                threadId: order.threadId,
                userId,
                content: dto.content,
            },
        });

        return reply;
    }

    async getProjectMessages(userId: string, orderId: string) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });

        const order = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
        });
        if (!order) throw new NotFoundException('Order not found.');

        const isBuyer = order.buyerId === userId;
        const isCreator = creator && order.creatorId === creator.id;
        if (!isBuyer && !isCreator) {
            throw new ForbiddenException('Access denied.');
        }

        if (!order.threadId) return { messages: [], total: 0 };

        const replies = await this.prisma.discussionReply.findMany({
            where: { threadId: order.threadId },
            orderBy: { createdAt: 'asc' },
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

        return { messages: replies, total: replies.length };
    }

    // ─────────────────────────────────────────────────────────────
    // 12. DISPUTES
    // ─────────────────────────────────────────────────────────────

    async createDispute(
        userId: string,
        orderId: string,
        dto: CreateDisputeDto,
        req?: any,
    ) {
        const order = await this.requireOrderBuyer(orderId, userId);

        if (
            order.status !== OrderStatus.SUBMITTED &&
            order.status !== OrderStatus.IN_PROGRESS
        ) {
            throw new BadRequestException(
                'Can only dispute submitted or in-progress orders.',
            );
        }

        if (order.dispute) {
            throw new ConflictException('A dispute already exists for this order.');
        }

        const dispute = await this.prisma.$transaction(async (tx) => {
            const d = await tx.hubDispute.create({
                data: {
                    orderId,
                    raisedBy: userId,
                    reason: dto.reason,
                    description: dto.description,
                    evidence: dto.evidence ?? [],
                    status: 'OPEN',
                },
            });

            await tx.hubOrder.update({
                where: { id: orderId },
                data: { status: OrderStatus.DISPUTED },
            });

            return d;
        });

        await this.audit.log({
            userId,
            action: 'HUB_DISPUTE_CREATED',
            entityType: 'HubDispute',
            entityId: dispute.id,
            metadata: { orderId, reason: dto.reason },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return dispute;
    }

    async resolveDispute(
        adminUserId: string,
        disputeId: string,
        dto: ResolveDisputeDto,
        req?: any,
    ) {
        const dispute = await this.prisma.hubDispute.findUnique({
            where: { id: disputeId },
            include: { order: { include: { payment: true } } },
        });
        if (!dispute) throw new NotFoundException('Dispute not found.');
        if (dispute.status === 'RESOLVED') {
            throw new BadRequestException('Dispute already resolved.');
        }

        await this.prisma.$transaction(async (tx) => {
            await tx.hubDispute.update({
                where: { id: disputeId },
                data: {
                    status: 'RESOLVED',
                    resolution: dto.resolution,
                    resolvedBy: adminUserId,
                    resolvedAt: new Date(),
                    outcome: dto.outcome,
                },
            });

            switch (dto.outcome) {
                case 'REFUND_BUYER':
                    await tx.hubPayment.update({
                        where: { id: dispute.order.payment!.id },
                        data: {
                            status: EscrowStatus.REFUNDED,
                            refundedAt: new Date(),
                        },
                    });
                    await tx.hubOrder.update({
                        where: { id: dispute.orderId },
                        data: { status: OrderStatus.REFUNDED },
                    });
                    break;

                case 'RELEASE_CREATOR':
                    // This will now use the admin wallet service
                    await this.releaseEscrow(dispute.orderId);
                    break;

                // resolveDispute — PARTIAL now actually pays out the partial amount
                case 'PARTIAL': {
                    if (!dto.partialAmount) {
                        throw new BadRequestException('partialAmount required for PARTIAL outcome.');
                    }
                    const totalAmount = parseFloat(dispute.order.agreedPrice.toString());
                    const feeRatio = parseFloat(dispute.order.platformFee.toString()) / totalAmount;
                    const partialPlatformFee = parseFloat((dto.partialAmount * feeRatio).toFixed(2));
                    const partialCreatorShare = parseFloat((dto.partialAmount - partialPlatformFee).toFixed(2));

                    await this.settlePayment({
                        orderId: dispute.orderId,
                        paymentId: dispute.order.payment!.id,
                        creatorId: dispute.order.creatorId,
                        buyerId: dispute.order.buyerId,
                        platformFee: partialPlatformFee,
                        creatorShare: partialCreatorShare,
                        totalAmount: dto.partialAmount,
                    });

                    await tx.hubPayment.update({
                        where: { id: dispute.order.payment!.id },
                        data: {
                            status: EscrowStatus.PARTIALLY_RELEASED,
                            partialAmount: new Decimal(dto.partialAmount),
                            releasedAt: new Date(),
                        },
                    });
                    await tx.hubOrder.update({
                        where: { id: dispute.orderId },
                        data: { status: OrderStatus.COMPLETED, completedAt: new Date() },
                    });
                    break;
                }
                case 'NO_ACTION':
                    await tx.hubOrder.update({
                        where: { id: dispute.orderId },
                        data: { status: OrderStatus.COMPLETED, completedAt: new Date() },
                    });
                    break;
            }
        });

        await this.audit.log({
            userId: adminUserId,
            action: 'HUB_DISPUTE_RESOLVED',
            entityType: 'HubDispute',
            entityId: disputeId,
            metadata: { outcome: dto.outcome },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        return { success: true, outcome: dto.outcome };
    }

    async getOpenDisputes(page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
            this.prisma.hubDispute.findMany({
                where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } },
                skip,
                take: limit,
                orderBy: { createdAt: 'asc' },
                include: {
                    order: {
                        include: {
                            payment: true,
                            request: { select: { title: true } },
                            project: { select: { title: true } },
                        },
                    },
                },
            }),
            this.prisma.hubDispute.count({
                where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } },
            }),
        ]);
        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    // ─────────────────────────────────────────────────────────────
    // 13. REVIEWS
    // ─────────────────────────────────────────────────────────────

    async createReview(
        userId: string,
        orderId: string,
        dto: CreateReviewDto,
        req?: any,
    ) {
        const order = await this.requireOrderBuyer(orderId, userId);

        if (order.status !== OrderStatus.COMPLETED) {
            throw new BadRequestException(
                'Can only review completed orders.',
            );
        }

        const existing = await this.prisma.hubReview.findFirst({
            where: { orderId, reviewerId: userId },
        });
        if (existing) {
            throw new ConflictException('You have already reviewed this order.');
        }

        const orderFull = await this.prisma.hubOrder.findUnique({
            where: { id: orderId },
        });

        const review = await this.prisma.$transaction(async (tx) => {
            const r = await tx.hubReview.create({
                data: {
                    orderId,
                    reviewerId: userId,
                    targetId: orderFull!.creatorId,
                    rating: dto.rating,
                    comment: dto.comment,
                    isPublic: dto.isPublic ?? true,
                    projectId: orderFull!.projectId ?? undefined,
                },
            });

            // Update creator average rating
            const allReviews = await tx.hubReview.findMany({
                where: { targetId: orderFull!.creatorId },
                select: { rating: true },
            });
            const avgRating =
                allReviews.reduce((sum, r) => sum + r.rating, 0) /
                allReviews.length;

            await tx.hubCreatorProfile.update({
                where: { id: orderFull!.creatorId },
                data: {
                    averageRating: avgRating,
                    totalReviews: allReviews.length,
                },
            });

            // Update project average rating if applicable
            if (orderFull!.projectId) {
                const projectReviews = await tx.hubReview.findMany({
                    where: { projectId: orderFull!.projectId },
                    select: { rating: true },
                });
                const projectAvg =
                    projectReviews.reduce((sum, r) => sum + r.rating, 0) /
                    projectReviews.length;

                await tx.hubProject.update({
                    where: { id: orderFull!.projectId },
                    data: {
                        averageRating: projectAvg,
                        totalReviews: projectReviews.length,
                    },
                });
            }

            return r;
        });

        return review;
    }

    async getCreatorReviews(creatorId: string, page = 1, limit = 10) {
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
            this.prisma.hubReview.findMany({
                where: { targetId: creatorId, isPublic: true },
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    order: {
                        select: {
                            project: { select: { title: true } },
                            request: { select: { title: true } },
                        },
                    },
                },
            }),
            this.prisma.hubReview.count({
                where: { targetId: creatorId, isPublic: true },
            }),
        ]);
        return { items, pagination: this.paginationMeta(total, page, limit) };
    }

    // ─────────────────────────────────────────────────────────────
    // 14. DASHBOARD & ANALYTICS
    // ─────────────────────────────────────────────────────────────

    async getBuyerDashboard(userId: string) {
        const [activeOrders, completedOrders, totalSpent] = await Promise.all([
            this.prisma.hubOrder.count({
                where: {
                    buyerId: userId,
                    status: { in: [OrderStatus.IN_PROGRESS, OrderStatus.SUBMITTED, OrderStatus.REVISION] },
                },
            }),
            this.prisma.hubOrder.count({
                where: { buyerId: userId, status: OrderStatus.COMPLETED },
            }),
            this.prisma.hubPayment.aggregate({
                _sum: { amount: true },
                where: {
                    order: { buyerId: userId },
                    status: EscrowStatus.RELEASED,
                },
            }),
        ]);

        const recentOrders = await this.prisma.hubOrder.findMany({
            where: { buyerId: userId },
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
                project: { select: { title: true, thumbnailUrl: true } },
                request: { select: { title: true } },
                payment: { select: { status: true, amount: true } },
            },
        });

        return {
            stats: {
                activeOrders,
                completedOrders,
                totalSpent: totalSpent._sum.amount ?? 0,
            },
            recentOrders,
        };
    }

    async getCreatorDashboard(userId: string) {
        const creator = await this.prisma.hubCreatorProfile.findUnique({
            where: { userId },
        });
        if (!creator) throw new NotFoundException('Creator profile not found.');

        const [activeOrders, completedOrders, pendingBids, totalListings] =
            await Promise.all([
                this.prisma.hubOrder.count({
                    where: {
                        creatorId: creator.id,
                        status: {
                            in: [OrderStatus.IN_PROGRESS, OrderStatus.SUBMITTED, OrderStatus.REVISION],
                        },
                    },
                }),
                this.prisma.hubOrder.count({
                    where: { creatorId: creator.id, status: OrderStatus.COMPLETED },
                }),
                this.prisma.hubBid.count({
                    where: { creatorId: creator.id, status: BidStatus.PENDING },
                }),
                this.prisma.hubProject.count({
                    where: { creatorId: creator.id, status: ProjectHubStatus.PUBLISHED },
                }),
            ]);

        const recentOrders = await this.prisma.hubOrder.findMany({
            where: { creatorId: creator.id },
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
                project: { select: { title: true } },
                request: { select: { title: true } },
                payment: { select: { status: true, amount: true } },
            },
        });

        return {
            stats: {
                activeOrders,
                completedOrders,
                pendingBids,
                totalListings,
                totalEarnings: creator.totalEarnings,
                averageRating: creator.averageRating,
                isVerified: creator.isVerified,
            },
            recentOrders,
        };
    }

    // ─────────────────────────────────────────────────────────────
    // 15. CRON: AUTO-RELEASE ESCROW & EXPIRE REQUESTS
    // ─────────────────────────────────────────────────────────────

    @Cron(CronExpression.EVERY_HOUR)
    async autoReleaseExpiredEscrow() {
        const autoReleaseDate = new Date();
        autoReleaseDate.setDate(autoReleaseDate.getDate() - AUTO_RELEASE_DAYS);

        // Find submitted orders past auto-release threshold
        const orders = await this.prisma.hubOrder.findMany({
            where: {
                status: OrderStatus.SUBMITTED,
                updatedAt: { lte: autoReleaseDate },
            },
            include: { payment: true },
        });

        for (const order of orders) {
            try {
                await this.releaseEscrow(order.id);
                this.logger.log(`Auto-released escrow for order ${order.id}`);
            } catch (err) {
                this.logger.error(`Failed to auto-release order ${order.id}:`, err);
            }
        }
    }

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async expireStaleRequests() {
        const expired = await this.prisma.hubRequest.updateMany({
            where: {
                status: RequestStatus.OPEN,
                expiresAt: { lte: new Date() },
            },
            data: { status: RequestStatus.EXPIRED },
        });

        if (expired.count > 0) {
            this.logger.log(`Expired ${expired.count} stale project requests.`);
        }
    }



    // ✅ Add the missing logPaymentRelease method
    private async logPaymentRelease(order: any, platformFee: number, creatorShare: number) {
        try {
            // Use the existing audit logs system
            await this.audit.log({
                userId: order.buyerId,
                action: 'HUB_PAYMENT_RELEASED',
                entityType: 'HubOrder',
                entityId: order.id,
                metadata: {
                    orderId: order.id,
                    amount: parseFloat(order.agreedPrice.toString()),
                    platformFee,
                    creatorShare,
                    creatorId: order.creatorId,
                    buyerId: order.buyerId,
                    projectId: order.projectId,
                    requestId: order.requestId,
                },
            });

            this.logger.log(`💰 Payment released: Order ${order.id}, Amount: ₦${order.agreedPrice}, Fee: ₦${platformFee}, Creator: ₦${creatorShare}`);

        } catch (error) {
            this.logger.error(`Failed to log payment release: ${error.message}`);
            // Don't throw - this is just logging
        }
    }

    // ─────────────────────────────────────────────────────────────
    // GET ADMIN PAYMENT DASHBOARD
    // ─────────────────────────────────────────────────────────────

    async getAdminPaymentDashboard() {
        // Get admin wallet summary
        const walletSummary = await this.adminWalletService.getAdminWalletSummary();

        // Get platform fee stats
        const platformFees = await this.prisma.hubPayment.aggregate({
            _sum: { platformFee: true },
            where: { status: EscrowStatus.RELEASED },
        });

        // Get pending escrow
        const pendingEscrow = await this.prisma.hubPayment.aggregate({
            _sum: { amount: true },
            where: { status: EscrowStatus.HELD },
        });

        // Get recent releases
        const recentReleases = await this.prisma.hubPayment.findMany({
            where: {
                status: EscrowStatus.RELEASED,
                releasedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
            include: {
                order: {
                    include: {
                        project: { select: { title: true } },
                        request: { select: { title: true } },
                    },
                },
            },
            orderBy: { releasedAt: 'desc' },
            take: 20,
        });

        // Get order stats
        const orderStats = await this.prisma.hubOrder.aggregate({
            _count: true,
            where: { status: OrderStatus.COMPLETED },
        });

        return {
            adminWallet: walletSummary,
            platformFees: platformFees._sum.platformFee || 0,
            pendingEscrow: pendingEscrow._sum.amount || 0,
            completedOrders: orderStats._count,
            recentReleases,
        };
    }


    private async settlePayment(params: {
        orderId: string;
        paymentId: string;
        creatorId: string;
        buyerId: string;
        platformFee: number;
        creatorShare: number;
        totalAmount: number;
    }) {
        const { orderId, paymentId, creatorId, buyerId, platformFee, creatorShare, totalAmount } = params;

        // Wallet operations FIRST, outside any outer prisma transaction.
        // credit() is idempotent per reference, so a retry after a
        // downstream failure is safe and won't double-pay anyone.
        await this.adminWalletService.creditAdminWallet({
            amount: platformFee,
            reference: `PLATFORM_FEE_${orderId}`,
            category: 'PLATFORM_FEE',
            narration: `Platform fee for order ${orderId}`,
            meta: { orderId, paymentId, totalAmount, creatorShare },
            sourceUserId: buyerId,
            sourceOrderId: orderId,
        });

        const creatorProfile = await this.prisma.hubCreatorProfile.findUnique({
            where: { id: creatorId },
            select: { userId: true },
        });

        if (creatorProfile) {
            await this.walletService.credit({
                userId: creatorProfile.userId,
                amount: creatorShare,
                reference: `CREATOR_EARNING_${orderId}`,
                category: TransactionCategory.SERVICE_PAYMENT,
                narration: `Payment for order ${orderId}`,
                meta: { orderId, paymentId, platformFee, totalAmount },
            });
        }

        // Non-money bookkeeping happens in its own short transaction,
        // AFTER the money has actually moved. If this part fails, retry
        // settlePayment — the wallet legs above will just skip (idempotent).
        await this.prisma.$transaction(async (tx) => {
            if (creatorProfile) {
                await tx.hubCreatorProfile.update({
                    where: { id: creatorId },
                    data: {
                        totalEarnings: { increment: creatorShare },
                        completedOrders: { increment: 1 },
                    },
                });
            }
        });

        await this.logPaymentRelease(
            { id: orderId, agreedPrice: totalAmount, buyerId, creatorId, projectId: null, requestId: null },
            platformFee,
            creatorShare,
        );
    }

    // ─────────────────────────────────────────────────────────────
    // PAYMENT RECONCILIATION CHECK (read-only — flags gaps, doesn't fix them)
    // ─────────────────────────────────────────────────────────────

    async reconcilePayments(apply: boolean, adminUserId: string) {
        const payments = await this.prisma.hubPayment.findMany({
            where: { status: { in: [EscrowStatus.RELEASED, EscrowStatus.PARTIALLY_RELEASED] } },
            include: {
                order: { select: { id: true, creatorId: true, buyerId: true, agreedPrice: true } },
            },
        });

        const results: any[] = [];

        for (const payment of payments) {
            const order = payment.order;
            if (!order) continue;

            const isPartial = payment.status === EscrowStatus.PARTIALLY_RELEASED;
            const totalAmount = parseFloat(payment.amount.toString());
            const settleAmount = isPartial ? parseFloat(payment.partialAmount!.toString()) : totalAmount;
            const feeRatio = parseFloat(payment.platformFee.toString()) / totalAmount;
            const expectedPlatformFee = isPartial
                ? parseFloat((settleAmount * feeRatio).toFixed(2))
                : parseFloat(payment.platformFee.toString());
            const expectedCreatorShare = isPartial
                ? parseFloat((settleAmount - expectedPlatformFee).toFixed(2))
                : parseFloat(payment.creatorShare.toString());

            const platformFeeRef = `PLATFORM_FEE_${order.id}`;
            const creatorShareRef = `CREATOR_EARNING_${order.id}`;

            const [platformTxn, creatorTxn] = await Promise.all([
                this.prisma.walletTransaction.findUnique({ where: { reference: platformFeeRef } }),
                this.prisma.walletTransaction.findUnique({ where: { reference: creatorShareRef } }),
            ]);

            const missingPlatform = !platformTxn;
            const missingCreator = !creatorTxn;

            const entry: any = {
                orderId: order.id,
                paymentId: payment.id,
                status: payment.status,
                expectedPlatformFee,
                expectedCreatorShare,
                missingPlatform,
                missingCreator,
                actions: [],
            };

            if (missingPlatform || missingCreator) {
                // Always log the gap, even in dry-run mode
                await this.audit.log({
                    userId: adminUserId,
                    action: 'HUB_PAYMENT_RECONCILIATION_GAP_DETECTED',
                    entityType: 'HubPayment',
                    entityId: payment.id,
                    metadata: { orderId: order.id, missingPlatform, missingCreator, apply },
                });
            }

            if (apply) {
                if (missingPlatform) {
                    try {
                        await this.adminWalletService.creditAdminWallet({
                            amount: expectedPlatformFee,
                            reference: platformFeeRef,
                            category: 'PLATFORM_FEE',
                            narration: `[Admin reconciliation] Platform fee for order ${order.id}`,
                            meta: { orderId: order.id, paymentId: payment.id, reconciledBy: adminUserId },
                            sourceUserId: order.buyerId,
                            sourceOrderId: order.id,
                        });
                        entry.actions.push('platform_fee_credited');
                    } catch (e: any) {
                        entry.actions.push(`platform_fee_failed: ${e.message}`);
                    }
                }

                if (missingCreator) {
                    const creatorProfile = await this.prisma.hubCreatorProfile.findUnique({
                        where: { id: order.creatorId },
                        select: { userId: true },
                    });
                    if (creatorProfile) {
                        try {
                            await this.walletService.credit({
                                userId: creatorProfile.userId,
                                amount: expectedCreatorShare,
                                reference: creatorShareRef,
                                category: TransactionCategory.SERVICE_PAYMENT,
                                narration: `[Admin reconciliation] Payment for order ${order.id}`,
                                meta: { orderId: order.id, paymentId: payment.id, reconciledBy: adminUserId },
                            });
                            entry.actions.push('creator_share_credited');
                        } catch (e: any) {
                            entry.actions.push(`creator_share_failed: ${e.message}`);
                        }
                    } else {
                        entry.actions.push('creator_profile_not_found');
                    }
                }

                if (entry.actions.some((a: string) => a.includes('credited'))) {
                    await this.audit.log({
                        userId: adminUserId,
                        action: 'HUB_PAYMENT_RECONCILIATION_APPLIED',
                        entityType: 'HubPayment',
                        entityId: payment.id,
                        metadata: { orderId: order.id, actions: entry.actions },
                    });
                }
            }

            results.push(entry);
        }

        const gaps = results.filter((r) => r.missingPlatform || r.missingCreator);
        return { totalChecked: results.length, gapsFound: gaps.length, apply, results: gaps };
    }

    // ─────────────────────────────────────────────────────────────
    // 16. PLATFORM SETTINGS
    // Global settings live at orgId: null. Falls back to schema
    // defaults if no row exists yet (first-run case).
    // ─────────────────────────────────────────────────────────────

    async getSettings(orgId: string | null = null) {
        const settings = await this.prisma.hubSettings.findUnique({ where: { orgId: orgId ?? undefined } });
        if (settings) return settings;

        // No row yet — return the schema defaults without creating one,
        // so reading settings is always safe even before an admin has
        return {
            id: null,
            orgId,
            platformFeePercent: 20,
            verificationFee: 5000,
            autoReleaseAfterDays: 3,
            maxRevisions: 3,
            maxBidsPerRequest: 20,
            requestExpiryDays: 30,
            allowPublicStore: true,
            allowOpenRequests: true,
            createdAt: null,
            updatedAt: null,
        };
    }

    async updateSettings(dto: UpdateHubSettingsDto, adminUserId: string, orgId: string | null = null) {
        const updated = await this.prisma.hubSettings.upsert({
            where: { orgId: orgId as any }, // orgId is @unique, nullable — Prisma handles null fine here
            create: {
                orgId,
                platformFeePercent: dto.platformFeePercent ?? 20,
                verificationFee: dto.verificationFee ?? 5000,
                autoReleaseAfterDays: dto.autoReleaseAfterDays ?? 3,
                maxRevisions: dto.maxRevisions ?? 3,
                maxBidsPerRequest: dto.maxBidsPerRequest ?? 20,
                requestExpiryDays: dto.requestExpiryDays ?? 30,
                allowPublicStore: dto.allowPublicStore ?? true,
                allowOpenRequests: dto.allowOpenRequests ?? true,
            },
            update: { ...dto },
        });

        await this.audit.log({
            userId: adminUserId,
            action: 'HUB_SETTINGS_UPDATED',
            entityType: 'HubSettings',
            entityId: updated.id,
            metadata: { changes: dto },
        });

        return updated;
    }

    private async getCreatorBenefits(userId: string) {
        const scope = { userId, productKey: 'PROJECTHUB_CREATOR' };
        return {
            commissionRate: await this.entitlementsService.getValue(scope, 'commissionRate', 20),
            maxActiveListings: await this.entitlementsService.getValue<number | null>(scope, 'maxActiveListings', 5),
            bidsPerMonth: await this.entitlementsService.getValue<number | null>(scope, 'bidsPerMonth', 10),
            featuredCreditsPerMonth: await this.entitlementsService.getValue(scope, 'featuredCreditsPerMonth', 0),
        };
    }
}
