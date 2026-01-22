// src/agent/agent.service.ts

import {
    Injectable,
    BadRequestException,
    NotFoundException,
    Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { AgentStatus, AgentType } from '@prisma/client';
import { ApplyAgentDto } from './dto/apply-agent.dto';
import { ApproveAgentDto } from './dto/approve-agent.dto';
import { RejectAgentDto } from './dto/reject-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';
import * as crypto from 'crypto';

@Injectable()
export class AgentService {
    private readonly logger = new Logger(AgentService.name);

    constructor(
        private prisma: PrismaService,
        private mailService: MailService,
    ) { }

    /**
     * User applies to become an agent
     */
    async applyAsAgent(userId: string, dto: ApplyAgentDto) {
        this.logger.log(`User ${userId} applying to become agent`);

        // Check if user already has agent profile
        const existingAgent = await this.prisma.agentProfile.findUnique({
            where: { userId },
        });

        if (existingAgent) {
            if (existingAgent.status === AgentStatus.PENDING) {
                throw new BadRequestException(
                    'You already have a pending agent application'
                );
            }

            if (existingAgent.status === AgentStatus.APPROVED) {
                throw new BadRequestException('You are already an approved agent');
            }

            if (existingAgent.status === AgentStatus.REJECTED) {
                // Check if 30 days have passed since rejection
                // FIX: Check if rejectedAt is not null before using getTime()
                if (existingAgent.rejectedAt) {
                    const daysSinceRejection = Math.floor(
                        (Date.now() - existingAgent.rejectedAt.getTime()) / (1000 * 60 * 60 * 24)
                    );

                    if (daysSinceRejection < 30) {
                        throw new BadRequestException(
                            `You can reapply after ${30 - daysSinceRejection} days`
                        );
                    }
                }

                // Allow reapplication - update existing profile
                return this.reapplyAsAgent(userId, dto);
            }

            if (existingAgent.status === AgentStatus.SUSPENDED) {
                throw new BadRequestException(
                    'Your agent account is suspended. Please contact support.'
                );
            }
        }

        // Get system organization
        const systemOrg = await this.prisma.organization.findFirst({
            where: { isSystem: true },
        });

        if (!systemOrg) {
            throw new BadRequestException('System organization not found');
        }

        // Get agent role
        const agentRole = await this.prisma.role.findFirst({
            where: {
                orgId: systemOrg.id,
                name: 'Agent',
            },
        });

        if (!agentRole) {
            throw new BadRequestException('Agent role not configured');
        }

        // Check if referred by another agent
        let referredById: string | undefined;
        if (dto.referralCode) {
            const referringAgent = await this.prisma.agentProfile.findFirst({
                where: {
                    referralCode: dto.referralCode,
                    status: AgentStatus.APPROVED,
                },
            });

            if (referringAgent) {
                referredById = referringAgent.userId;
            }
        }

        // Generate unique referral code
        const referralCode = await this.generateReferralCode(userId);

        // Create agent profile and membership in transaction
        const agentProfile = await this.prisma.$transaction(async (tx) => {
            // Create agent profile
            const profile = await tx.agentProfile.create({
                data: {
                    userId,
                    orgId: systemOrg.id,
                    status: AgentStatus.PENDING,
                    type: dto.type,
                    businessName: dto.businessName,
                    businessAddress: dto.businessAddress,
                    bvn: dto.bvn,
                    idType: dto.idType,
                    idNumber: dto.idNumber,
                    bankName: dto.bankName,
                    accountNumber: dto.accountNumber,
                    accountName: dto.accountName,
                    referralCode,
                    referredById,
                    submittedAt: new Date(),
                },
                include: {
                    user: {
                        select: {
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },
                },
            });

            // ✅ DON'T create membership yet - wait for approval!
            // Membership will be created in approveApplication()

            // Create membership (PENDING status)

            // await tx.membership.upsert({
            //     where: {
            //         userId_orgId: {
            //             userId,
            //             orgId: systemOrg.id,
            //         },
            //     },
            //     create: {
            //         userId,
            //         orgId: systemOrg.id,
            //         roleId: agentRole.id,
            //         status: 'PENDING',
            //     },
            //     update: {
            //         roleId: agentRole.id,
            //         status: 'PENDING',
            //     },
            // });

            return profile;
        });

        this.logger.log(`Agent application submitted: ${agentProfile.id}`);

        // Send confirmation email to user
        await this.mailService.sendGenericEmail(agentProfile.user.email, {
            subject: 'Agent Application Received',
            body: `
        <h2>Thank you for applying!</h2>
        <p>Dear ${agentProfile.user.firstName || 'User'},</p>
        <p>We've received your application to become an agent. Our team will review it within 24-48 hours.</p>
        <p><strong>Application ID:</strong> ${agentProfile.id}</p>
        <p>You'll receive an email once your application is reviewed.</p>
      `,
        });

        // Send notification to admin
        await this.mailService.sendGenericEmail(
            process.env.ADMIN_ALERT_EMAIL || 'admin@krosscheckapp.com',
            {
                subject: `New Agent Application - ${agentProfile.user.firstName || ''} ${agentProfile.user.lastName || ''}`,
                body: `
          <h2>New Agent Application</h2>
          <p><strong>Name:</strong> ${agentProfile.user.firstName || 'N/A'} ${agentProfile.user.lastName || ''}</p>
          <p><strong>Email:</strong> ${agentProfile.user.email}</p>
          <p><strong>Type:</strong> ${agentProfile.type}</p>
          <p><strong>Business Name:</strong> ${agentProfile.businessName || 'N/A'}</p>
          <p><strong>Bank:</strong> ${agentProfile.bankName} - ${agentProfile.accountNumber}</p>
          <p><a href="${process.env.ADMIN_URL}/agents/applications/${agentProfile.id}">Review Application</a></p>
        `,
            }
        );

        return {
            success: true,
            message: 'Agent application submitted successfully',
            application: {
                id: agentProfile.id,
                status: agentProfile.status,
                submittedAt: agentProfile.submittedAt,
            },
        };
    }


    /**
     * Reapply as agent (after rejection)
     */
    private async reapplyAsAgent(userId: string, dto: ApplyAgentDto) {
        const agentProfile = await this.prisma.agentProfile.update({
            where: { userId },
            data: {
                status: AgentStatus.PENDING,
                type: dto.type,
                businessName: dto.businessName,
                businessAddress: dto.businessAddress,
                bvn: dto.bvn,
                idType: dto.idType,
                idNumber: dto.idNumber,
                bankName: dto.bankName,
                accountNumber: dto.accountNumber,
                accountName: dto.accountName,
                submittedAt: new Date(),
                rejectedAt: null,
                rejectedBy: null,
                rejectionReason: null,
            },
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
            },
        });

        // Update membership to PENDING
        // ✅ Delete any existing membership (if they were rejected)
        await this.prisma.membership.deleteMany({
            where: {
                userId,
                // Only delete agent membership
            },
        });

        this.logger.log(`Agent reapplication submitted: ${agentProfile.id}`);

        // Send emails (same as initial application)
        await this.mailService.sendGenericEmail(agentProfile.user.email, {
            subject: 'Agent Application Resubmitted',
            body: `
        <h2>Application Resubmitted</h2>
        <p>Dear ${agentProfile.user.firstName},</p>
        <p>Your agent application has been resubmitted. We'll review it within 24-48 hours.</p>
      `,
        });

        return {
            success: true,
            message: 'Agent application resubmitted successfully',
            application: {
                id: agentProfile.id,
                status: agentProfile.status,
                submittedAt: agentProfile.submittedAt,
            },
        };
    }

    /**
     * Get agent profile for current user
     */
    async getMyAgentProfile(userId: string) {
        const agentProfile = await this.prisma.agentProfile.findUnique({
            where: { userId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                    },
                },
                organization: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
            },
        });

        if (!agentProfile) {
            throw new NotFoundException('Agent profile not found');
        }

        return agentProfile;
    }

    /**
     * Update agent profile (by user)
     */
    async updateMyAgentProfile(userId: string, dto: UpdateAgentDto) {
        const existingProfile = await this.prisma.agentProfile.findUnique({
            where: { userId },
        });

        if (!existingProfile) {
            throw new NotFoundException('Agent profile not found');
        }

        if (existingProfile.status !== AgentStatus.APPROVED) {
            throw new BadRequestException(
                'Only approved agents can update their profile'
            );
        }

        const updatedProfile = await this.prisma.agentProfile.update({
            where: { userId },
            data: {
                type: dto.type,
                businessName: dto.businessName,
                businessAddress: dto.businessAddress,
                bankName: dto.bankName,
                accountNumber: dto.accountNumber,
                accountName: dto.accountName,
            },
        });

        return updatedProfile;
    }

    /**
     * Cancel agent application (by user)
     */
    async cancelMyApplication(userId: string) {
        const agentProfile = await this.prisma.agentProfile.findUnique({
            where: { userId },
        });

        if (!agentProfile) {
            throw new NotFoundException('Agent profile not found');
        }

        if (agentProfile.status !== AgentStatus.PENDING) {
            throw new BadRequestException(
                'Can only cancel pending applications'
            );
        }

        await this.prisma.$transaction(async (tx) => {
            await tx.agentProfile.update({
                where: { userId },
                data: { status: AgentStatus.CANCELLED },
            });

            await tx.membership.updateMany({
                where: { userId },
                data: { status: 'INACTIVE' },
            });
        });

        return {
            success: true,
            message: 'Application cancelled successfully',
        };
    }

    /**
     * Generate unique referral code
     */
    private async generateReferralCode(userId: string): Promise<string> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { firstName: true, lastName: true },
        });

        // FIX: Handle null/undefined user or firstName
        if (!user) {
            throw new NotFoundException(`User ${userId} not found`);
        }

        // FIX: Handle nullable firstName and lastName
        const firstInitial = user.firstName?.[0]?.toUpperCase() || 'A';
        const lastInitial = user.lastName?.[0]?.toUpperCase() || '';

        const initials = `${firstInitial}${lastInitial}`;
        const random = crypto.randomBytes(3).toString('hex').toUpperCase();
        const code = `${initials}${random}`;

        // Check if code already exists
        const existing = await this.prisma.agentProfile.findFirst({
            where: { referralCode: code },
        });

        if (existing) {
            // Try again with different random
            return this.generateReferralCode(userId);
        }

        return code;
    }

    /**
     * ADMIN: Get all agent applications
     */
    async getApplications(filters: {
        status?: AgentStatus;
        page?: number;
        limit?: number;
    }) {
        const { status, page = 1, limit = 20 } = filters;

        const where: any = {};
        if (status) {
            where.status = status;
        }

        const [applications, total] = await Promise.all([
            this.prisma.agentProfile.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                            phone: true,
                            createdAt: true,
                        },
                    },
                    referredBy: {
                        select: {
                            userId: true,
                            user: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    email: true,
                                },
                            },
                        },
                    },
                },
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { submittedAt: 'desc' },
            }),
            this.prisma.agentProfile.count({ where }),
        ]);

        return {
            applications,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * ADMIN: Get single application
     */
    async getApplication(applicationId: string) {
        const application = await this.prisma.agentProfile.findUnique({
            where: { id: applicationId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                        emailVerified: true,
                        createdAt: true,
                    },
                },
                organization: true,
                referredBy: {
                    select: {
                        userId: true,
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });

        if (!application) {
            throw new NotFoundException('Application not found');
        }

        return application;
    }

    /**
     * ADMIN: Approve agent application
     */
    /**
 * ADMIN: Approve agent application
 */
    async approveApplication(
        applicationId: string,
        adminId: string,
        dto: ApproveAgentDto
    ) {
        const application = await this.prisma.agentProfile.findUnique({
            where: { id: applicationId },
            include: {
                user: {
                    select: {
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        if (!application) {
            throw new NotFoundException('Application not found');
        }

        if (application.status !== AgentStatus.PENDING) {
            throw new BadRequestException(
                `Cannot approve application with status: ${application.status}`
            );
        }

        // Get system organization and agent role
        const systemOrg = await this.prisma.organization.findFirst({
            where: { isSystem: true },
        });

        if (!systemOrg) {
            throw new BadRequestException('System organization not found');
        }

        const agentRole = await this.prisma.role.findFirst({
            where: {
                orgId: systemOrg.id,
                name: 'Agent',
            },
        });

        if (!agentRole) {
            throw new BadRequestException('Agent role not configured');
        }

        // Update agent profile and CREATE membership
        const updatedProfile = await this.prisma.$transaction(async (tx) => {
            const profile = await tx.agentProfile.update({
                where: { id: applicationId },
                data: {
                    status: AgentStatus.APPROVED,
                    customCommissionRate: dto.customCommissionRate,
                    approvedAt: new Date(),
                    approvedBy: adminId,
                },
            });

            // ✅ NOW create the membership with Agent role and ACTIVE status
            await tx.membership.upsert({
                where: {
                    userId_orgId: {
                        userId: application.userId,
                        orgId: systemOrg.id,
                    },
                },
                create: {
                    userId: application.userId,
                    orgId: systemOrg.id,
                    roleId: agentRole.id,  // Agent role assigned ONLY after approval
                    status: 'ACTIVE',       // ACTIVE status
                },
                update: {
                    roleId: agentRole.id,
                    status: 'ACTIVE',
                },
            });

            return profile;
        });

        this.logger.log(`Agent approved: ${applicationId} by ${adminId}`);

        // Send approval email
        await this.mailService.sendGenericEmail(application.user.email, {
            subject: '🎉 Agent Application Approved!',
            body: `
        <h2>Congratulations!</h2>
        <p>Dear ${application.user.firstName},</p>
        <p>Your agent application has been approved! You can now start selling PINs and earning commissions.</p>
        <p><strong>Commission Rate:</strong> ${dto.customCommissionRate || 33}%</p>
        <p><strong>Referral Code:</strong> ${application.referralCode}</p>
        <p><a href="${process.env.FRONTEND_URL}/dashboard/agent">Go to Agent Dashboard</a></p>
      `,
        });

        return {
            success: true,
            message: 'Agent application approved',
            agent: updatedProfile,
        };
    }

    /**
     * ADMIN: Reject agent application
     */
    /**
 * ADMIN: Reject agent application
 */
    async rejectApplication(
        applicationId: string,
        adminId: string,
        dto: RejectAgentDto
    ) {
        const application = await this.prisma.agentProfile.findUnique({
            where: { id: applicationId },
            include: {
                user: {
                    select: {
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        if (!application) {
            throw new NotFoundException('Application not found');
        }

        if (application.status !== AgentStatus.PENDING) {
            throw new BadRequestException(
                `Cannot reject application with status: ${application.status}`
            );
        }

        // Update agent profile and delete membership
        await this.prisma.$transaction(async (tx) => {
            await tx.agentProfile.update({
                where: { id: applicationId },
                data: {
                    status: AgentStatus.REJECTED,
                    rejectedAt: new Date(),
                    rejectedBy: adminId,
                    rejectionReason: dto.reason,
                },
            });

            // ✅ DELETE the membership (if it exists)
            // Only delete if orgId is not null
            if (application.orgId) {
                await tx.membership.deleteMany({
                    where: {
                        userId: application.userId,
                        orgId: application.orgId,
                    },
                });
            }
        });

        this.logger.log(`Agent rejected: ${applicationId} by ${adminId}`);

        // Send rejection email
        await this.mailService.sendGenericEmail(application.user.email, {
            subject: 'Agent Application Update',
            body: `
        <h2>Application Status</h2>
        <p>Dear ${application.user.firstName},</p>
        <p>We've reviewed your agent application. Unfortunately, we're unable to approve it at this time.</p>
        <p><strong>Reason:</strong> ${dto.reason}</p>
        ${dto.notes ? `<p><strong>Additional Notes:</strong> ${dto.notes}</p>` : ''}
        <p>You can reapply after 30 days with updated information.</p>
      `,
        });

        return {
            success: true,
            message: 'Agent application rejected',
        };
    }
    /**
     * ADMIN: Suspend agent
     */
    async suspendAgent(agentId: string, adminId: string, reason: string) {
        const agent = await this.prisma.agentProfile.findUnique({
            where: { id: agentId },
            include: {
                user: {
                    select: {
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        if (!agent) {
            throw new NotFoundException('Agent not found');
        }

        if (agent.status !== AgentStatus.APPROVED) {
            throw new BadRequestException('Can only suspend approved agents');
        }

        await this.prisma.agentProfile.update({
            where: { id: agentId },
            data: {
                status: AgentStatus.SUSPENDED,
                suspendedAt: new Date(),
                suspendedBy: adminId,
                suspensionReason: reason,
            },
        });

        this.logger.log(`Agent suspended: ${agentId} by ${adminId}`);

        // Send suspension email
        await this.mailService.sendGenericEmail(agent.user.email, {
            subject: 'Agent Account Suspended',
            body: `
        <h2>Account Suspended</h2>
        <p>Dear ${agent.user.firstName},</p>
        <p>Your agent account has been suspended.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p>Please contact support for more information.</p>
      `,
        });

        return {
            success: true,
            message: 'Agent suspended successfully',
        };
    }

    /**
     * ADMIN: Reactivate suspended agent
     */
    async reactivateAgent(agentId: string, adminId: string) {
        const agent = await this.prisma.agentProfile.findUnique({
            where: { id: agentId },
            include: {
                user: {
                    select: {
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        if (!agent) {
            throw new NotFoundException('Agent not found');
        }

        if (agent.status !== AgentStatus.SUSPENDED) {
            throw new BadRequestException('Can only reactivate suspended agents');
        }

        await this.prisma.agentProfile.update({
            where: { id: agentId },
            data: {
                status: AgentStatus.APPROVED,
                suspendedAt: null,
                suspendedBy: null,
                suspensionReason: null,
            },
        });

        this.logger.log(`Agent reactivated: ${agentId} by ${adminId}`);

        // Send reactivation email
        await this.mailService.sendGenericEmail(agent.user.email, {
            subject: 'Agent Account Reactivated',
            body: `
        <h2>Account Reactivated</h2>
        <p>Dear ${agent.user.firstName},</p>
        <p>Your agent account has been reactivated. You can now resume selling PINs.</p>
        <p><a href="${process.env.FRONTEND_URL}/agent/dashboard">Go to Dashboard</a></p>
      `,
        });

        return {
            success: true,
            message: 'Agent reactivated successfully',
        };
    }

    /**
     * ADMIN: Update agent commission rate
     */
    async updateAgentCommission(
        agentId: string,
        adminId: string,
        commissionRate: number
    ) {
        if (commissionRate < 0 || commissionRate > 100) {
            throw new BadRequestException('Commission rate must be between 0 and 100');
        }

        const agent = await this.prisma.agentProfile.update({
            where: { id: agentId },
            data: {
                customCommissionRate: commissionRate,
            },
        });

        this.logger.log(
            `Agent commission updated: ${agentId} to ${commissionRate}% by ${adminId}`
        );

        return {
            success: true,
            message: 'Commission rate updated successfully',
            agent,
        };
    }

    /**
     * ADMIN: Get all agents
     */
    async getAllAgents(filters: {
        status?: AgentStatus;
        page?: number;
        limit?: number;
    }) {
        const { status, page = 1, limit = 20 } = filters;

        const where: any = {};
        if (status) {
            where.status = status;
        } else {
            // By default, don't show PENDING (those are in applications)
            where.status = {
                not: AgentStatus.PENDING,
            };
        }

        const [agents, total] = await Promise.all([
            this.prisma.agentProfile.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                            phone: true,
                        },
                    },
                },
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.agentProfile.count({ where }),
        ]);

        return {
            agents,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * ADMIN: Get single agent
     */
    async getAgent(agentId: string) {
        const agent = await this.prisma.agentProfile.findUnique({
            where: { id: agentId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                        emailVerified: true,
                        createdAt: true,
                    },
                },
                organization: true,
                commissions: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                },
                sales: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    include: {
                        ServiceProduct: true,
                    },
                },
                referredAgents: {
                    include: {
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });

        if (!agent) {
            throw new NotFoundException('Agent not found');
        }

        return agent;
    }
}