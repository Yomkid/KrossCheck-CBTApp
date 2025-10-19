// src/invoices/invoices.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';


@Injectable()
export class InvoicesService {
    constructor(private prisma: PrismaService) { }

    // Add this method to generate professional invoice numbers
    private async generateInvoiceNumber(): Promise<string> {
        const year = new Date().getFullYear();

        // Find the last invoice for this year
        const lastInvoice = await this.prisma.invoice.findFirst({
            where: {
                invoiceNumber: {
                    startsWith: `INV-${year}-`
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            select: {
                invoiceNumber: true
            }
        });

        let sequence = 1;
        if (lastInvoice?.invoiceNumber) {
            // Extract sequence number from last invoice (e.g., INV-2024-0015 → 15)
            const match = lastInvoice.invoiceNumber.match(/INV-(\d+)-(\d+)/);
            if (match && match[2]) {
                sequence = parseInt(match[2]) + 1;
            }
        }

        // Format: INV-YYYY-Sequence (padded to 4 digits)
        return `INV-${year}-${sequence.toString().padStart(4, '0')}`;
    }

    async getUserInvoices(userId: string, orgId?: string) {
        // Get invoices for user's personal subscriptions or org subscriptions
        const invoices = await this.prisma.invoice.findMany({
            where: {
                subscription: {
                    OR: [
                        { userId }, // Personal subscriptions
                        { orgId },  // Organization subscriptions
                    ],
                },
            },
            include: {
                subscription: {
                    include: {
                        plan: true,
                        user: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true,
                            },
                        },
                        org: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                            },
                        },
                    },
                },
                payment: {
                    orderBy: {
                        createdAt: 'desc',
                    },
                    take: 1, // Get latest payment attempt
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return invoices;
    }

    async getInvoiceById(invoiceId: string, userId: string, orgId?: string) {
        const invoice = await this.prisma.invoice.findFirst({
            where: {
                id: invoiceId,
                subscription: {
                    OR: [
                        { userId },
                        { orgId },
                    ],
                },
            },
            include: {
                subscription: {
                    include: {
                        plan: true,
                        user: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true,
                            },
                        },
                        org: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                            },
                        },
                    },
                },
                payment: {
                    orderBy: {
                        createdAt: 'desc',
                    },
                },
            },
        });

        if (!invoice) {
            throw new NotFoundException('Invoice not found');
        }

        return invoice;
    }

    async generateInvoicePdf(invoiceId: string, userId: string, orgId?: string) {
        const invoice = await this.getInvoiceById(invoiceId, userId, orgId);

        // Use the professional invoice number in PDF
        const mockPdfData = this.generateMockPdf(invoice);

        return {
            pdfBuffer: mockPdfData,
            fileName: `invoice-${invoice.invoiceNumber}.pdf`, // Use invoice number instead of ID
        };
    }

    private generateMockPdf(invoice: any) {
        // Enhanced PDF with professional invoice number
        const pdfContent = `
      INVOICE: ${invoice.invoiceNumber}
      =${'='.repeat(invoice.invoiceNumber.length + 10)}
      
      Invoice ID: ${invoice.id}
      Invoice Number: ${invoice.invoiceNumber}
      Date: ${new Date(invoice.createdAt).toLocaleDateString()}
      Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}
      
      Bill To:
      ${invoice.subscription.user ?
                `${invoice.subscription.user.firstName} ${invoice.subscription.user.lastName}` :
                invoice.subscription.org?.name
            }
      ${invoice.subscription.user?.email || ''}
      
      Plan: ${invoice.subscription.plan.name}
      Amount: ₦${(Number(invoice.amount)).toFixed(2)}
      Status: ${invoice.status}
      
      Thank you for your business!
    `;

        return Buffer.from(pdfContent, 'utf-8');
    }

    async createInvoice(subscriptionId: string, amount: number, dueDate: Date) {
        const subscription = await this.prisma.subscription.findUnique({
            where: { id: subscriptionId },
        });

        if (!subscription) {
            throw new NotFoundException('Subscription not found');
        }

        // Generate professional invoice number
        const invoiceNumber = await this.generateInvoiceNumber();

        const invoice = await this.prisma.invoice.create({
            data: {
                subscriptionId,
                invoiceNumber, // Add the professional invoice number
                amount,
                dueDate,
                currency: 'NGN',
                status: 'PENDING',
            },
            include: {
                subscription: {
                    include: {
                        plan: true,
                    },
                },
            },
        });

        return invoice;
    }

    async updateInvoiceStatus(invoiceId: string, status: 'PENDING' | 'PAID' | 'FAILED', paidAt?: Date) {
        const invoice = await this.prisma.invoice.update({
            where: { id: invoiceId },
            data: {
                status,
                ...(paidAt && { paidAt }),
            },
        });

        return invoice;
    }

    // Optional: Method to migrate existing invoices
    // In your InvoicesService - update the migration method
    async migrateExistingInvoices(): Promise<{ migrated: number }> {
        // Find invoices that don't have invoice numbers (empty string instead of null)
        const invoices = await this.prisma.invoice.findMany({
            where: {
                OR: [
                    { invoiceNumber: null },
                    { invoiceNumber: '' }
                ]
            },
            orderBy: {
                createdAt: 'asc'
            }
        });

        let migratedCount = 0;

        for (const invoice of invoices) {
            const invoiceNumber = await this.generateInvoiceNumber();

            await this.prisma.invoice.update({
                where: { id: invoice.id },
                data: { invoiceNumber }
            });

            migratedCount++;
            console.log(`Migrated invoice ${invoice.id} to ${invoiceNumber}`);
        }

        return { migrated: migratedCount };
    }
}