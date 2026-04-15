import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
    CreateCertificateDto,
    UpdateCertificateDto,
    IssueCertificateDto,
    RevokeCertificateDto,
    CertificateFilterDto,
    CertificateStatus,
} from './dto/certificate.dto';
import { generateCertificateCode } from '../shared/utils';

@Injectable()
export class CertificateService {
    constructor(private prisma: PrismaService) { }

    // ============================================
    // CERTIFICATE TEMPLATES (Organization Level)
    // ============================================

    async createCertificateTemplate(data: CreateCertificateDto, orgId: string) {
        return this.prisma.certificate.create({
            data: {
                title: data.title,
                description: data.description,
                templateUrl: data.templateUrl,
                issuedBy: data.issuedBy,
                orgId,
            },
        });
    }

    async getCertificateTemplates(orgId: string) {
        return this.prisma.certificate.findMany({
            where: { orgId },
            orderBy: { createdAt: 'desc' },
        });
    }

    async getCertificateTemplate(id: string, orgId: string) {
        const certificate = await this.prisma.certificate.findFirst({
            where: { id, orgId },
        });

        if (!certificate) {
            throw new NotFoundException('Certificate template not found');
        }

        return certificate;
    }

    async updateCertificateTemplate(id: string, data: UpdateCertificateDto, orgId: string) {
        const certificate = await this.prisma.certificate.findFirst({
            where: { id, orgId },
        });

        if (!certificate) {
            throw new NotFoundException('Certificate template not found');
        }

        return this.prisma.certificate.update({
            where: { id },
            data: {
                title: data.title,
                description: data.description,
                templateUrl: data.templateUrl,
                issuedBy: data.issuedBy,
            },
        });
    }

    async deleteCertificateTemplate(id: string, orgId: string) {
        const certificate = await this.prisma.certificate.findFirst({
            where: { id, orgId },
        });

        if (!certificate) {
            throw new NotFoundException('Certificate template not found');
        }

        // Check if template is used in any course
        const usedInCourses = await this.prisma.course.count({
            where: { certificateId: id },
        });

        if (usedInCourses > 0) {
            throw new BadRequestException('Cannot delete certificate template that is assigned to courses');
        }

        await this.prisma.certificate.delete({ where: { id } });
        return { message: 'Certificate template deleted successfully' };
    }

    // ============================================
    // ISSUED CERTIFICATES (Student Level)
    // ============================================

    async issueCertificate(data: IssueCertificateDto, orgId: string) {
        const { userId, courseId, pathId, customFields } = data;

        // Validate user exists
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new NotFoundException('User not found');

        let certificateTemplateId: string | undefined;
        let eligibilityCheck = false;

        // Handle course certificate
        if (courseId) {
            const course = await this.prisma.course.findFirst({
                where: { id: courseId, orgId },
                include: { certificate: true },
            });

            if (!course) throw new NotFoundException('Course not found');

            // Check enrollment and completion
            const enrollment = await this.prisma.courseEnrollment.findFirst({
                where: {
                    courseId,
                    userId,
                    status: 'COMPLETED',
                    certificateEligible: true,
                },
            });

            if (!enrollment) {
                throw new BadRequestException('User is not eligible for a certificate in this course');
            }

            certificateTemplateId = course.certificate?.id;
            eligibilityCheck = true;
        }

        // Handle learning path certificate
        if (pathId) {
            const path = await this.prisma.learningPath.findFirst({
                where: { id: pathId, orgId },
            });

            if (!path) throw new NotFoundException('Learning path not found');

            const enrollment = await this.prisma.learningPathEnrollment.findFirst({
                where: {
                    pathId,
                    userId,
                    status: 'COMPLETED',
                },
            });

            if (!enrollment) {
                throw new BadRequestException('User has not completed this learning path');
            }

            eligibilityCheck = true;
        }

        if (!eligibilityCheck) {
            throw new BadRequestException('User is not eligible for a certificate');
        }

        // Check if certificate already issued
        const existing = await this.prisma.issuedCertificate.findFirst({
            where: {
                userId,
                courseId: courseId || undefined,
                pathId: pathId || undefined,
            },
        });

        if (existing) {
            throw new BadRequestException('Certificate has already been issued');
        }

        // Generate certificate code using your existing function
        const certificateCode = generateCertificateCode();

        // Create issued certificate
        const issuedCertificate = await this.prisma.issuedCertificate.create({
            data: {
                userId,
                courseId: courseId || undefined,
                pathId: pathId || undefined,
                templateId: certificateTemplateId,
                certificateCode,
                status: CertificateStatus.ACTIVE,
                expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
                metadata: customFields ? { customFields } : undefined,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
                path: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
                template: {
                    select: {
                        id: true,
                        name: true,
                        templateUrl: true,
                    },
                },
            },
        });

        return issuedCertificate;
    }

    async getIssuedCertificates(filter: CertificateFilterDto, orgId: string) {
        const where: any = {};

        if (filter.userId) where.userId = filter.userId;
        if (filter.courseId) where.courseId = filter.courseId;
        if (filter.pathId) where.pathId = filter.pathId;
        if (filter.status) where.status = filter.status;
        if (filter.certificateCode) where.certificateCode = filter.certificateCode;

        // Filter by organization through course or path
        where.OR = [
            { course: { orgId } },
            { path: { orgId } },
            { template: { orgId } },
        ];

        return this.prisma.issuedCertificate.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
                path: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
                template: {
                    select: {
                        id: true,
                        name: true,
                        templateUrl: true,
                    },
                },
            },
            orderBy: { issuedAt: 'desc' },
        });
    }

    async getIssuedCertificate(id: string, userId: string) {
        const certificate = await this.prisma.issuedCertificate.findUnique({
            where: { id },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        title: true,
                        orgId: true,
                    },
                },
                path: {
                    select: {
                        id: true,
                        title: true,
                        orgId: true,
                    },
                },
                template: {
                    select: {
                        id: true,
                        name: true,
                        templateUrl: true,
                    },
                },
            },
        });

        if (!certificate) throw new NotFoundException('Certificate not found');

        // Check permission
        if (certificate.userId !== userId) {
            const orgId = certificate.course?.orgId || certificate.path?.orgId;
            if (!orgId || !await this.isUserAdmin(userId, orgId)) {
                throw new ForbiddenException('Access denied');
            }
        }

        return certificate;
    }

    async revokeCertificate(id: string, data: RevokeCertificateDto, orgId: string) {
        const certificate = await this.prisma.issuedCertificate.findFirst({
            where: {
                id,
                OR: [
                    { course: { orgId } },
                    { path: { orgId } },
                    { template: { orgId } },
                ],
            },
        });

        if (!certificate) throw new NotFoundException('Certificate not found');
        if (certificate.status === CertificateStatus.REVOKED) {
            throw new BadRequestException('Certificate is already revoked');
        }

        return this.prisma.issuedCertificate.update({
            where: { id },
            data: {
                status: CertificateStatus.REVOKED,
                revokedAt: new Date(),
                revokedReason: data.reason,
            },
        });
    }

    async getUserCertificates(userId: string) {
        return this.prisma.issuedCertificate.findMany({
            where: { userId, status: CertificateStatus.ACTIVE },
            include: {
                course: {
                    select: {
                        id: true,
                        title: true,
                        thumbnail: true,
                    },
                },
                path: {
                    select: {
                        id: true,
                        title: true,
                        thumbnail: true,
                    },
                },
                template: {
                    select: {
                        id: true,
                        name: true,
                        templateUrl: true,
                    },
                },
            },
            orderBy: { issuedAt: 'desc' },
        });
    }

    async verifyCertificate(certificateCode: string) {
        const certificate = await this.prisma.issuedCertificate.findUnique({
            where: { certificateCode },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        title: true,
                        org: {
                            select: {
                                name: true,
                                logo: true,
                            },
                        },
                    },
                },
                path: {
                    select: {
                        id: true,
                        title: true,
                        org: {
                            select: {
                                name: true,
                                logo: true,
                            },
                        },
                    },
                },
            },
        });

        if (!certificate) throw new NotFoundException('Certificate not found');

        const isValid = certificate.status === CertificateStatus.ACTIVE &&
            (!certificate.expiresAt || certificate.expiresAt > new Date());

        return {
            valid: isValid,
            certificate: {
                id: certificate.id,
                certificateCode: certificate.certificateCode,
                status: certificate.status,
                issuedAt: certificate.issuedAt,
                expiresAt: certificate.expiresAt,
                studentName: `${certificate.user.firstName} ${certificate.user.lastName}`,
                studentEmail: certificate.user.email,
                course: certificate.course,
                path: certificate.path,
                revokedReason: certificate.revokedReason,
            },
        };
    }

    // ============================================
    // CERTIFICATE REQUESTS & PAYMENTS
    // ============================================

    async requestCertificate(userId: string, courseId: string) {
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: {
                courseId_userId: { courseId, userId },
            },
            include: {
                course: {
                    include: {
                        certificate: true,
                        org: true,
                    },
                },
            },
        });

        if (!enrollment) throw new NotFoundException('Enrollment not found');

        // Check eligibility
        if (!enrollment.certificateEligible) {
            throw new BadRequestException(
                `You need to complete the course to request a certificate. Current progress: ${enrollment.progress}%`
            );
        }

        // Check if already issued
        const existing = await this.prisma.issuedCertificate.findFirst({
            where: { userId, courseId },
        });

        if (existing) {
            return {
                alreadyIssued: true,
                certificateId: existing.id,
                certificateCode: existing.certificateCode,
            };
        }

        // Check if certificate requires payment
        const course = enrollment.course;
        const requiresPayment = course.certificate?.certificatePrice &&
            new Number(course.certificate.certificatePrice).valueOf() > 0;
        if (requiresPayment) {
            // Generate payment reference
            const paymentRef = `CERT-${Date.now()}-${userId.slice(0, 8)}`;

            return {
                requiresPayment: true,
                amount: course.certificate?.certificatePrice || 0, // FIXED LINE
                courseTitle: course.title,
                paymentReference: paymentRef,
            };
        }

        // Free certificate - issue immediately
        return this.issueCertificate(
            {
                userId,
                courseId,
            },
            course.orgId ?? ''
        );
    }

    async processCertificatePayment(paymentData: any) {
        const { reference, status, userId, courseId } = paymentData;

        if (status !== 'successful') {
            throw new BadRequestException('Payment failed');
        }

        // Get enrollment to get orgId
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: {
                courseId_userId: { courseId, userId },
            },
            include: { course: true },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        // Issue certificate
        return this.issueCertificate(
            {
                userId,
                courseId,
            },
            enrollment.course.orgId ?? ''
        );
    }

    // ============================================
    // HELPER METHODS
    // ============================================

    private async isUserAdmin(userId: string, orgId: string | null): Promise<boolean> {
        if (!orgId) return false; // Public courses have no admins
        const membership = await this.prisma.membership.findFirst({
            where: {
                userId,
                orgId,
                role: {
                    name: 'System Administrator',
                },
            },
        });

        return !!membership;
    }

    // Optional: Update enrollment certificate eligibility
    async updateCertificateEligibility(userId: string, courseId: string) {
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: { courseId_userId: { courseId, userId } },
        });

        if (!enrollment) return;

        // Check if course completion criteria met (e.g., 80% progress)
        const isEligible = enrollment.progress >= 80;

        await this.prisma.courseEnrollment.update({
            where: { id: enrollment.id },
            data: { certificateEligible: isEligible },
        });

        return isEligible;
    }

    // Placeholder for PDF generation - implement based on your PDF library
    async generateCertificatePdf(code: string): Promise<Buffer> {
        // Get certificate data
        const result = await this.verifyCertificate(code);

        if (!result.valid) {
            throw new BadRequestException('Certificate is not valid');
        }

        // Implement PDF generation using a library like puppeteer, pdfkit, or jsPDF
        // This is a placeholder - you need to implement this based on your requirements

        // Example implementation would go here
        throw new Error('PDF generation not implemented. Install a PDF library and implement this method.');

        // For now, return a simple text-based "PDF"
        const text = `Certificate: ${result.certificate.certificateCode}\n` +
            `Issued To: ${result.certificate.studentName}\n` +
            `Course: ${result.certificate.course?.title || 'N/A'}\n` +
            `Issued Date: ${result.certificate.issuedAt}\n` +
            `Status: ${result.certificate.status}`;

        return Buffer.from(text, 'utf-8');
    }
}