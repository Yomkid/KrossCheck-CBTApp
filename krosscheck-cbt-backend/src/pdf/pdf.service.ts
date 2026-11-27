// src/pdf/pdf.service.ts
import { Injectable } from '@nestjs/common';
import PDFDocument = require('pdfkit');
import { PrismaService } from '../prisma/prisma.service';
import * as QRCode from 'qrcode';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class PdfService {
    private readonly logoPath = path.join(process.cwd(), 'assets', 'logo.png');
    private readonly watermarkText = 'KROSSCHECK CBT - CONFIDENTIAL';

    constructor(private prisma: PrismaService) { }

    async generateInvoicePdf(invoiceId: string): Promise<Buffer> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId },
            include: {
                subscription: {
                    include: {
                        plan: true,
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                                email: true,
                                // phone: true,
                            },
                        },
                        org: {
                            select: {
                                name: true,
                                // email: true,
                                // phone: true,
                                // address: true,
                            },
                        },
                    },
                },
                payment: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
            },
        });

        if (!invoice) {
            throw new Error('Invoice not found');
        }

        return this.createPdfDocument(invoice, 'invoice');
    }

    async generateReceiptPdf(invoiceId: string): Promise<Buffer> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId },
            include: {
                subscription: {
                    include: {
                        plan: true,
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                                email: true,
                                // phone: true,
                            },
                        },
                        org: {
                            select: {
                                name: true,
                                // email: true,
                                // phone: true,
                                // address: true,
                            },
                        },
                    },
                },
                payment: {
                    where: { status: 'COMPLETED' },
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
            },
        });

        if (!invoice) {
            throw new Error('Invoice not found');
        }

        if (!invoice.payment || invoice.payment.length === 0) {
            throw new Error('No completed payment found for receipt');
        }

        return this.createPdfDocument(invoice, 'receipt');
    }

    private async createPdfDocument(invoice: any, type: 'invoice' | 'receipt'): Promise<Buffer> {
        return new Promise(async (resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    margin: 50,
                    size: 'A4',
                    info: {
                        Title: `${type.toUpperCase()} - ${invoice.invoiceNumber}`,
                        Author: 'KrossCheck CBT',
                        Subject: `Payment ${type} for ${invoice.subscription.plan.name}`,
                        Keywords: `${type}, payment, krosscheck, education`,
                        Creator: 'KrossCheck Billing System',
                        CreationDate: new Date(),
                    }
                });

                const buffers: Buffer[] = [];

                doc.on('data', buffers.push.bind(buffers));
                doc.on('end', () => {
                    const pdfData = Buffer.concat(buffers);
                    resolve(pdfData);
                });

                // ðŸŽ¨ ADD WATERMARK (background)
                this.addWatermark(doc);

                // ðŸ¢ ADD COMPANY LOGO
                await this.addCompanyLogo(doc);

                // ðŸ“± ADD QR CODE FOR PAYMENT (for invoices)
                if (type === 'invoice') {
                    await this.addPaymentQRCode(doc, invoice);
                }

                // Header with gradient
                this.addHeader(doc, type);

                // Company and Client Information
                this.addCompanyInfo(doc);
                this.addClientInfo(doc, invoice);

                // Document Details
                this.addDocumentDetails(doc, invoice, type);

                // Items Table
                this.addItemsTable(doc, invoice);

                // Totals and Payment Info
                this.addTotalsSection(doc, invoice, type);

                // Terms and Footer
                this.addFooter(doc, type);

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    private async addCompanyLogo(doc: PDFKit.PDFDocument) {
        try {
            if (fs.existsSync(this.logoPath)) {
                // Add logo to top left
                doc.image(this.logoPath, 50, 45, {
                    width: 40,
                    height: 40,
                    fit: [40, 40]
                });
            } else {
                // Fallback: Create a styled text logo
                doc.fillColor('#4F46E5')
                    .fontSize(16)
                    .font('Helvetica-Bold')
                    .text('ðŸŽ¯ KrossCheck', 50, 50);
            }
        } catch (error) {
            console.warn('Logo not found, using text fallback');
            doc.fillColor('#4F46E5')
                .fontSize(16)
                .font('Helvetica-Bold')
                .text('ðŸŽ¯ KrossCheck', 50, 50);
        }
    }

    private async addPaymentQRCode(doc: PDFKit.PDFDocument, invoice: any) {
        try {
            // Create payment URL or data for QR code
            const paymentData = JSON.stringify({
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                amount: Number(invoice.amount),
                currency: invoice.currency,
                payee: 'KrossCheck CBT',
                account: '1234567890', // Your payment account
                bank: 'Paystack/Flutterwave'
            });

            // Generate QR code
            const qrCodeDataUrl = await QRCode.toDataURL(paymentData, {
                width: 150,
                margin: 1,
                color: {
                    dark: '#4F46E5',
                    light: '#FFFFFF'
                }
            });

            // Convert data URL to buffer
            const qrCodeBuffer = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');

            // Add QR code to document
            doc.image(qrCodeBuffer, 400, 350, {
                width: 100,
                height: 100,
                align: 'right'
            });

            // Add QR code label
            doc.fillColor('#6B7280')
                .fontSize(8)
                .text('Scan to Pay', 400, 455, {
                    width: 100,
                    align: 'center'
                });

        } catch (error) {
            console.warn('QR code generation failed:', error);
            // Continue without QR code
        }
    }

    private addWatermark(doc: PDFKit.PDFDocument) {
        // Add diagonal watermark across entire page
        doc.save();
        doc.opacity(0.03); // Very subtle
        doc.fillColor('#4F46E5');
        doc.rotate(45);

        // Repeat watermark across page
        for (let x = -200; x < 800; x += 200) {
            for (let y = -200; y < 800; y += 100) {
                doc.fontSize(20)
                    .font('Helvetica-Bold')
                    .text(this.watermarkText, x, y);
            }
        }

        doc.restore();
    }

    private addHeader(doc: PDFKit.PDFDocument, type: 'invoice' | 'receipt') {
        // Gradient background - positioned below logo
        const headerGradient = doc.linearGradient(0, 0, doc.page.width, 0);
        headerGradient.stop(0, '#2D3748'); // rgb(45,55,72)
        headerGradient.stop(1, '#4F46E5'); // rgb(79,70,229)
        doc.rect(0, 0, doc.page.width, 120).fill(headerGradient);

        // Title - positioned to not overlap with logo
        doc.fillColor('white')
            .fontSize(24)
            .font('Helvetica-Bold')
            .text(type === 'invoice' ? 'INVOICE' : 'RECEIPT', 120, 45);

        doc.fillColor('rgba(255, 255, 255, 0.8)')
            .fontSize(12)
            .font('Helvetica')
            .text('Professional Assessment Platform', 120, 75);
    }

    private addCompanyInfo(doc: PDFKit.PDFDocument) {
        doc.fillColor('#1F2937')
            .fontSize(9)
            .text('KrossCheck Education Technologies Ltd.', 50, 150)
            .text('123 Education Innovation Drive', 50, 165)
            .text('Lagos, Nigeria 100001', 50, 180)
            .text('Email: billing@krosscheckapp.com', 50, 195)
            .text('Phone: +234 8149594986', 50, 210)
            .text('Website: www.krosscheckapp.com', 50, 225);
    }

    private addClientInfo(doc: PDFKit.PDFDocument, invoice: any) {
        const client = invoice.subscription.user || invoice.subscription.org;

        doc.fillColor('#1F2937')
            .fontSize(9)
            .text('BILL TO:', 300, 150)
            .font('Helvetica-Bold')
            .text(client.firstName ?
                `${client.firstName} ${client.lastName}` :
                client.name, 300, 165)
            .font('Helvetica')
            .text(client.email, 300, 180);

        if (client.phone) {
            doc.text(client.phone, 300, 195);
        }

        // Add client address if available
        if (client.address) {
            doc.text(client.address, 300, 210, {
                width: 200
            });
        }
    }

    private addDocumentDetails(doc: PDFKit.PDFDocument, invoice: any, type: 'invoice' | 'receipt') {
        const detailsY = 260;

        doc.fillColor('#6B7280')
            .fontSize(8)
            .text('DOCUMENT DETAILS', 50, detailsY)
            .moveDown(0.5)
            .text(`${type === 'invoice' ? 'Invoice' : 'Receipt'} Number:`, 50, detailsY + 20)
            .text('Date Issued:', 50, detailsY + 35)
            .text('Due Date:', 50, detailsY + 50);

        if (type === 'receipt') {
            doc.text('Payment Date:', 50, detailsY + 65);
        }

        doc.fillColor('#1F2937')
            .font('Helvetica-Bold')
            .text(invoice.invoiceNumber, 150, detailsY + 20)
            .text(new Date(invoice.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }), 150, detailsY + 35)
            .text(new Date(invoice.dueDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }), 150, detailsY + 50);

        if (type === 'receipt' && invoice.paidAt) {
            doc.text(new Date(invoice.paidAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }), 150, detailsY + 65);
        }
    }

    private addItemsTable(doc: PDFKit.PDFDocument, invoice: any) {
        const startY = 340;
        // Table Header with subtle gradient
        const tableGradient = doc.linearGradient(50, startY, 500, startY + 20);
        tableGradient.stop(0, '#4F46E5');
        tableGradient.stop(1, '#6366F1');
        doc.rect(50, startY, 500, 20).fill(tableGradient);

        doc.fillColor('white')
            .fontSize(9)
            .font('Helvetica-Bold')
            .text('DESCRIPTION', 55, startY + 7)
            .text('QUANTITY', 350, startY + 7)
            .text('AMOUNT', 450, startY + 7, { align: 'right' });

        // Table Row with alternating background
        doc.fillColor('#F8FAFC')
            .rect(50, startY + 20, 500, 25)
            .fill();

        doc.fillColor('#1F2937')
            .fontSize(9)
            .text(invoice.subscription.plan.name, 55, startY + 30)
            .text('1', 350, startY + 30)
            .text(`â‚¦${Number(invoice.amount).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`, 450, startY + 30, { align: 'right' });

        // Add subtle border
        doc.strokeColor('#E5E7EB')
            .lineWidth(0.5)
            .rect(50, startY, 500, 45)
            .stroke();
    }

    private addTotalsSection(doc: PDFKit.PDFDocument, invoice: any, type: 'invoice' | 'receipt') {
        const startY = 410;

        doc.fillColor('#1F2937')
            .fontSize(10)
            .text('Subtotal:', 400, startY, { align: 'right' })
            .text(`â‚¦${Number(invoice.amount).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`, 500, startY, { align: 'right' });

        // Add tax if applicable (0% for now)
        doc.text('Tax (0%):', 400, startY + 15, { align: 'right' })
            .text('â‚¦0.00', 500, startY + 15, { align: 'right' });

        // Total with emphasis
        doc.moveTo(400, startY + 30)
            .lineTo(500, startY + 30)
            .strokeColor('#D1D5DB')
            .lineWidth(0.5)
            .stroke();

        doc.text('Total:', 400, startY + 40, { align: 'right' })
            .font('Helvetica-Bold')
            .text(`â‚¦${Number(invoice.amount).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`, 500, startY + 40, { align: 'right' });

        if (type === 'receipt' && invoice.payment && invoice.payment.length > 0) {
            const payment = invoice.payment[0];
            doc.font('Helvetica')
                .text('Payment Method:', 400, startY + 65, { align: 'right' })
                .text(this.formatPaymentMethod(payment.method), 500, startY + 65, { align: 'right' })
                .text('Reference:', 400, startY + 80, { align: 'right' })
                .text(payment.reference, 500, startY + 80, { align: 'right' })
                .text('Status:', 400, startY + 95, { align: 'right' })
                .text('COMPLETED', 500, startY + 95, { align: 'right' });
        }
    }

    private addFooter(doc: PDFKit.PDFDocument, type: 'invoice' | 'receipt') {
        const footerY = doc.page.height - 80;

        // Add security notice
        doc.fillColor('#EF4444')
            .fontSize(7)
            .text('SECURE DOCUMENT - DO NOT FORWARD', 50, footerY - 20, {
                width: 500,
                align: 'center'
            });

        doc.fillColor('#6B7280')
            .fontSize(8)
            .text(
                type === 'invoice'
                    ? 'â€¢ Payment is due within 15 days â€¢ Late payments subject to 1.5% monthly interest â€¢ Thank you for choosing KrossCheck!'
                    : 'â€¢ This receipt confirms your payment â€¢ Keep this document for your records â€¢ Thank you for your business!',
                50, footerY, {
                width: 500,
                align: 'center',
                lineGap: 3
            }
            );

        doc.text(
            'For billing inquiries: billing@krosscheckapp.com | Support: support@krosscheckapp.com',
            50, footerY + 30, {
            width: 500,
            align: 'center'
        }
        );

        // Add page number
        doc.text(
            `Page 1 of 1 | Generated on ${new Date().toLocaleDateString()}`,
            50, doc.page.height - 30, {
            width: 500,
            align: 'center'
        }
        );
    }

    private formatPaymentMethod(method: string): string {
        const methodMap: { [key: string]: string } = {
            'PAYSTACK': 'Paystack',
            'CARD': 'Credit/Debit Card',
            'BANK_TRANSFER': 'Bank Transfer',
            'BANK': 'Bank Transfer',
            'WALLET': 'Digital Wallet'
        };

        return methodMap[method] || method;
    }
}