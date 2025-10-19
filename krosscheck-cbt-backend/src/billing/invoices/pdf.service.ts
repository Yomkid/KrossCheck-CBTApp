// src/billing/invoices/pdf.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import PDFDocument = require('pdfkit'); // Correct import for PDFKit

@Injectable()
export class PdfService {
  constructor(private prisma: PrismaService) {}

  async generateInvoicePdf(invoiceId: string): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      try {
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
          },
        });

        if (!invoice) {
          throw new Error('Invoice not found');
        }

        // Create PDF document
        const doc = new PDFDocument({ margin: 50 });
        const buffers: Buffer[] = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        // Generate beautiful document
        this.generateBeautifulDocument(doc, invoice, 'invoice');
        
        doc.end();

      } catch (error) {
        reject(error);
      }
    });
  }

  async generateReceiptPdf(invoiceId: string): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      try {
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

        const doc = new PDFDocument({ margin: 50 });
        const buffers: Buffer[] = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        this.generateBeautifulDocument(doc, invoice, 'receipt');
        
        doc.end();

      } catch (error) {
        reject(error);
      }
    });
  }

  private generateBeautifulDocument(doc: any, invoice: any, type: 'invoice' | 'receipt') {
    // Header Section
    doc.rect(0, 0, doc.page.width, 100)
       .fill('#4F46E5'); // Solid color instead of gradient

    // Title
    doc.fillColor('white')
       .fontSize(24)
       .font('Helvetica-Bold')
       .text(type === 'invoice' ? 'INVOICE' : 'RECEIPT', 50, 35);

    // Company Info
    doc.fillColor('rgba(255, 255, 255, 0.9)')
       .fontSize(10)
       .font('Helvetica')
       .text('KrossCheck CBT Platform', 50, 70)
       .text('Professional Assessment Solutions', 50, 85);

    // Document Details
    const detailsY = 140;
    
    doc.fillColor('#374151')
       .fontSize(10)
       .text('Document Number:', 50, detailsY)
       .text('Issue Date:', 50, detailsY + 15)
       .text('Due Date:', 50, detailsY + 30);

    doc.fillColor('#111827')
       .font('Helvetica-Bold')
       .text(invoice.invoiceNumber, 150, detailsY)
       .text(new Date(invoice.createdAt).toLocaleDateString(), 150, detailsY + 15)
       .text(new Date(invoice.dueDate).toLocaleDateString(), 150, detailsY + 30);

    if (type === 'receipt' && invoice.paidAt) {
      doc.fillColor('#374151')
         .font('Helvetica')
         .text('Payment Date:', 50, detailsY + 45)
         .fillColor('#111827')
         .font('Helvetica-Bold')
         .text(new Date(invoice.paidAt).toLocaleDateString(), 150, detailsY + 45);
    }

    // Bill From / Bill To Section
    const billSectionY = detailsY + 70;

    // Bill From
    doc.fillColor('#374151')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('BILL FROM:', 50, billSectionY)
       .font('Helvetica')
       .text('KrossCheck Education Technologies', 50, billSectionY + 15)
       .text('billing@krosscheckapp.com', 50, billSectionY + 30)
       .text('+234 800 KROSSCHECK', 50, billSectionY + 45);

    // Bill To
    const client = invoice.subscription.user || invoice.subscription.org;
    doc.fillColor('#374151')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('BILL TO:', 300, billSectionY)
       .font('Helvetica')
       .text(client.firstName ? 
         `${client.firstName} ${client.lastName}` : 
         client.name, 300, billSectionY + 15)
       .text(client.email, 300, billSectionY + 30);
    
    if (client.phone) {
      doc.text(client.phone, 300, billSectionY + 45);
    }

    // Items Table
    const tableY = billSectionY + 80;

    // Table Header
    doc.fillColor('#4F46E5')
       .rect(50, tableY, 500, 25)
       .fill();

    doc.fillColor('white')
       .fontSize(9)
       .font('Helvetica-Bold')
       .text('DESCRIPTION', 55, tableY + 8)
       .text('AMOUNT', 450, tableY + 8, { align: 'right' });

    // Table Row
    doc.fillColor('#F9FAFB')
       .rect(50, tableY + 25, 500, 30)
       .fill();

    doc.fillColor('#111827')
       .fontSize(9)
       .text(invoice.subscription.plan.name, 55, tableY + 35)
       .text(`₦${Number(invoice.amount).toLocaleString('en-US', {
         minimumFractionDigits: 2,
         maximumFractionDigits: 2
       })}`, 450, tableY + 35, { align: 'right' });

    // Totals Section
    const totalsY = tableY + 75;

    doc.fillColor('#374151')
       .fontSize(10)
       .text('Subtotal:', 400, totalsY, { align: 'right' })
       .text(`₦${Number(invoice.amount).toLocaleString('en-US', {
         minimumFractionDigits: 2,
         maximumFractionDigits: 2
       })}`, 500, totalsY, { align: 'right' });

    // Add a line
    doc.moveTo(400, totalsY + 15)
       .lineTo(500, totalsY + 15)
       .strokeColor('#E5E7EB')
       .lineWidth(1)
       .stroke();

    doc.fillColor('#111827')
       .fontSize(12)
       .font('Helvetica-Bold')
       .text('Total:', 400, totalsY + 25, { align: 'right' })
       .text(`₦${Number(invoice.amount).toLocaleString('en-US', {
         minimumFractionDigits: 2,
         maximumFractionDigits: 2
       })}`, 500, totalsY + 25, { align: 'right' });

    // Payment Information (for receipts)
    if (type === 'receipt' && invoice.payment && invoice.payment.length > 0) {
      const payment = invoice.payment[0];
      const paymentY = totalsY + 60;

      doc.fillColor('#374151')
         .fontSize(10)
         .text('Payment Method:', 400, paymentY, { align: 'right' })
         .text(this.formatPaymentMethod(payment.method), 500, paymentY, { align: 'right' })
         .text('Reference:', 400, paymentY + 15, { align: 'right' })
         .text(payment.reference, 500, paymentY + 15, { align: 'right' })
         .text('Status:', 400, paymentY + 30, { align: 'right' })
         .fillColor('#10B981')
         .text('COMPLETED', 500, paymentY + 30, { align: 'right' });
    }

    // Footer
    const footerY = doc.page.height - 80;

    doc.fillColor('#6B7280')
       .fontSize(8)
       .text(
         type === 'invoice' 
           ? 'Thank you for your business! Payment is due within 15 days. Late payments may be subject to fees.'
           : 'Thank you for your payment! This receipt confirms your transaction.',
         50, footerY, { 
           width: 500, 
           align: 'center',
           lineGap: 3
         }
       );

    doc.text(
      'For questions about this document, please contact billing@krosscheckapp.com',
      50, footerY + 30, { 
        width: 500, 
        align: 'center' 
      }
    );

    // Page number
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