import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import * as handlebars from 'handlebars';

@Injectable()
export class ReceiptService {
    private readonly emailTransport = createTransport({
        // Configure your email service (Gmail, SendGrid, etc.)
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
        },
    });

    /**
     * Generate and send receipt
     */
    async generateAndSendReceipt(payment: any, paystackData: any) {
        try {
            const receiptHtml = this.generateReceiptHtml(payment, paystackData);

            await this.emailTransport.sendMail({
                from: process.env.EMAIL_FROM,
                to: payment.invoice.subscription.user.email,
                subject: `Payment Receipt - ${payment.invoice.subscription.plan.name}`,
                html: receiptHtml,
                attachments: [
                    {
                        filename: `receipt-${payment.transactionId}.pdf`,
                        // You can generate PDF here if needed
                    }
                ]
            });

            console.log('✅ Receipt sent to:', payment.invoice.subscription.user.email);
        } catch (error) {
            console.error('❌ Failed to send receipt:', error);
            // Don't throw - receipt failure shouldn't fail the payment
        }
    }

    /**
     * Generate HTML receipt template
     */
    private generateReceiptHtml(payment: any, paystackData: any): string {
        const template = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .receipt { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; }
        .header { text-align: center; border-bottom: 2px solid #4CAF50; padding-bottom: 10px; }
        .details { margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; margin: 8px 0; }
        .total { font-weight: bold; border-top: 1px solid #ddd; padding-top: 10px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
    </style>
</head>
<body>
    <div class="receipt">
        <div class="header">
            <h1>Payment Receipt</h1>
            <p>Thank you for your payment!</p>
        </div>
        
        <div class="details">
            <div class="detail-row">
                <span>Transaction ID:</span>
                <span>{{transactionId}}</span>
            </div>
            <div class="detail-row">
                <span>Date:</span>
                <span>{{date}}</span>
            </div>
            <div class="detail-row">
                <span>Plan:</span>
                <span>{{planName}}</span>
            </div>
            <div class="detail-row">
                <span>Billing Cycle:</span>
                <span>{{billingCycle}}</span>
            </div>
            <div class="detail-row">
                <span>Amount Paid:</span>
                <span>₦{{amount}}</span>
            </div>
            <div class="detail-row">
                <span>Payment Method:</span>
                <span>{{paymentMethod}}</span>
            </div>
        </div>

        <div class="total detail-row">
            <span>Total Paid:</span>
            <span>₦{{amount}}</span>
        </div>

        <div class="footer">
            <p>This is an automated receipt. Please keep it for your records.</p>
            <p>If you have any questions, contact support.</p>
        </div>
    </div>
</body>
</html>
        `;

        const compiledTemplate = handlebars.compile(template);
        return compiledTemplate({
            transactionId: payment.transactionId,
            date: new Date().toLocaleDateString(),
            planName: payment.invoice.subscription.plan.name,
            billingCycle: payment.invoice.subscription.plan.billingCycle,
            amount: payment.amount,
            paymentMethod: payment.method
        });
    }

    /**
     * Get receipt data for API response
     */
    generateReceiptData(payment: any, paystackData: any) {
        return {
            receiptNumber: payment.transactionId,
            date: new Date().toISOString(),
            customer: {
                name: `${payment.invoice.subscription.user.firstName} ${payment.invoice.subscription.user.lastName}`,
                email: payment.invoice.subscription.user.email
            },
            items: [
                {
                    description: `${payment.invoice.subscription.plan.name} Subscription`,
                    amount: payment.amount,
                    quantity: 1
                }
            ],
            total: payment.amount,
            paymentMethod: payment.method,
            planDetails: {
                name: payment.invoice.subscription.plan.name,
                billingCycle: payment.invoice.subscription.plan.billingCycle,
                startDate: payment.invoice.subscription.startDate,
                endDate: payment.invoice.subscription.endDate
            }
        };
    }
}