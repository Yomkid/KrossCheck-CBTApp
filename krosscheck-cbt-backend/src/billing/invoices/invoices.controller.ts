// src/invoices/invoices.controller.ts
import {
    Controller,
    Get,
    Param,
    Res,
    Req,
    UseGuards,
    Header,
    Post,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { PdfService } from './pdf.service';
// import { PdfService } from '../../pdf/pdf.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { Response } from 'express';

@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoicesController {
    constructor(private readonly invoicesService: InvoicesService,
        private readonly pdfService: PdfService, // Inject PdfService
    ) { }

    @Get()
    async getUserInvoices(@Req() req: any) {
        const userId = req.user.id;
        const orgId = req.user.orgId;

        return this.invoicesService.getUserInvoices(userId, orgId);
    }

    @Get(':id')
    async getInvoice(@Param('id') id: string, @Req() req: any) {
        const userId = req.user.id;
        const orgId = req.user.orgId;

        return this.invoicesService.getInvoiceById(id, userId, orgId);
    }

    // @Get(':id/download')
    // @Header('Content-Type', 'application/pdf')
    // @Header('Content-Disposition', 'attachment; filename="invoice.pdf"')
    // async downloadInvoice(
    //     @Param('id') id: string,
    //     @Req() req: any,
    //     @Res() res: Response,
    // ) {
    //     const userId = req.user.id;
    //     const orgId = req.user.orgId;

    //     const { pdfBuffer, fileName } = await this.invoicesService.generateInvoicePdf(id, userId, orgId);

    //     res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    //     res.send(pdfBuffer);
    // }

    @Get(':id/download')
    @Header('Content-Type', 'application/pdf')
    async downloadInvoice(
        @Param('id') id: string,
        @Req() req: any,
        @Res() res: Response,
    ) {
        try {
            const userId = req.user.id;
            const orgId = req.user.orgId;

            const invoice = await this.invoicesService.getInvoiceById(id, userId, orgId);

            // Determine if it's an invoice or receipt
            const isReceipt = invoice.status === 'PAID' && invoice.paidAt;

            const pdfBuffer = isReceipt
                ? await this.pdfService.generateReceiptPdf(id)
                : await this.pdfService.generateInvoicePdf(id);

            const fileName = isReceipt
                ? `receipt-${invoice.invoiceNumber}.pdf`
                : `invoice-${invoice.invoiceNumber}.pdf`;

            // Add security headers
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('X-Content-Type-Options', 'nosniff');

            res.send(pdfBuffer);
        } catch (error) {
            console.error('Error generating PDF:', error);
            res.status(500).json({
                message: 'Failed to generate PDF document',
                error: error.message,
            });
        }
    }

    // Temporary migration endpoint (remove after use)
    @Post('migrate-numbers')
    async migrateInvoiceNumbers() {
        return this.invoicesService.migrateExistingInvoices();
    }
}