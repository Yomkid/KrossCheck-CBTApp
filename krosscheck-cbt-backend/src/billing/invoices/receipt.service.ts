import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import * as handlebars from 'handlebars';

@Injectable()
export class ReceiptService {
    private readonly emailTransport = createTransport({
        // Configure your email service
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
        },
    });

    /**
     * Generate and send receipt
     */
    async generateAndSendReceipt(data: {
        payment: any;
        invoice: any;
        subscription: any;
        user: any;
        plan: any;
        paystackData?: any;
    }) {
        try {
            const receiptHtml = this.generateReceiptHtml(data);
            const receiptData = this.generateReceiptData(data);
            
            // Send email
            await this.emailTransport.sendMail({
                from: `"${process.env.APP_NAME}" <${process.env.SMTP_FROM}>`,
                to: data.user.email,
                subject: `Payment Receipt - ${data.plan.name} - ${data.payment.transactionId}`,
                html: receiptHtml,
                // You can add PDF attachment here if needed
            });

            console.log('✅ Receipt sent to:', data.user.email);
            return receiptData;

        } catch (error) {
            console.error('❌ Failed to send receipt:', error);
            throw error;
        }
    }

    /**
     * Generate HTML receipt template
     */
    private generateReceiptHtml(data: any): string {
        const template = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            background: #f9f9f9;
            margin: 0;
            padding: 20px;
        }
        .receipt { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            border: 1px solid #e0e0e0;
        }
        .header { 
            text-align: center; 
            border-bottom: 3px solid #4CAF50; 
            padding-bottom: 20px;
            margin-bottom: 20px;
        }
        .header h1 { 
            color: #4CAF50; 
            margin: 0;
            font-size: 28px;
        }
        .header p {
            color: #666;
            margin: 5px 0 0 0;
        }
        .details { 
            margin: 25px 0; 
        }
        .detail-row { 
            display: flex; 
            justify-content: space-between; 
            margin: 12px 0; 
            padding: 8px 0;
            border-bottom: 1px solid #f0f0f0;
        }
        .detail-row:last-child {
            border-bottom: none;
        }
        .detail-label {
            font-weight: 600;
            color: #555;
        }
        .detail-value {
            color: #333;
            text-align: right;
        }
        .total { 
            font-weight: bold; 
            border-top: 2px solid #4CAF50; 
            padding-top: 15px;
            margin-top: 20px;
            font-size: 18px;
        }
        .footer { 
            text-align: center; 
            margin-top: 30px; 
            font-size: 12px; 
            color: #888;
            border-top: 1px solid #e0e0e0;
            padding-top: 20px;
        }
        .thank-you {
            text-align: center;
            color: #4CAF50;
            font-weight: 600;
            margin: 20px 0;
            font-size: 16px;
        }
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
                <span class="detail-label">Transaction ID:</span>
                <span class="detail-value">{{transactionId}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Date Paid:</span>
                <span class="detail-value">{{date}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Customer:</span>
                <span class="detail-value">{{customerName}}<br>{{customerEmail}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Plan:</span>
                <span class="detail-value">{{planName}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Billing Cycle:</span>
                <span class="detail-value">{{billingCycle}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Subscription Period:</span>
                <span class="detail-value">{{startDate}} to {{endDate}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Amount Paid:</span>
                <span class="detail-value">₦{{amount}}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Payment Method:</span>
                <span class="detail-value">{{paymentMethod}}</span>
            </div>
        </div>

        <div class="total detail-row">
            <span class="detail-label">Total Paid:</span>
            <span class="detail-value">₦{{amount}}</span>
        </div>

        <div class="thank-you">
            Thank you for choosing our service!
        </div>

        <div class="footer">
            <p>This is an automated receipt. Please keep it for your records.</p>
            <p>If you have any questions, contact our support team.</p>
            <p>&copy; {{currentYear}} {{appName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
        `;

        const compiledTemplate = handlebars.compile(template);
        return compiledTemplate({
            transactionId: data.payment.transactionId,
            date: new Date(data.payment.processedAt).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            }),
            customerName: `${data.user.firstName} ${data.user.lastName}`,
            customerEmail: data.user.email,
            planName: data.plan.name,
            billingCycle: data.plan.billingCycle,
            startDate: new Date(data.subscription.startDate).toLocaleDateString(),
            endDate: new Date(data.subscription.endDate).toLocaleDateString(),
            amount: data.payment.amount,
            paymentMethod: data.payment.method,
            appName: process.env.APP_NAME || 'Our Service',
            currentYear: new Date().getFullYear()
        });
    }

    /**
     * Generate receipt data for API response
     */
    private generateReceiptData(data: any) {
        return {
            receiptNumber: data.payment.transactionId,
            issueDate: new Date().toISOString(),
            customer: {
                name: `${data.user.firstName} ${data.user.lastName}`,
                email: data.user.email
            },
            items: [
                {
                    description: `${data.plan.name} Subscription (${data.plan.billingCycle})`,
                    amount: data.payment.amount,
                    quantity: 1,
                    period: {
                        start: data.subscription.startDate,
                        end: data.subscription.endDate
                    }
                }
            ],
            total: data.payment.amount,
            paymentMethod: data.payment.method,
            paymentDate: data.payment.processedAt,
            planDetails: {
                name: data.plan.name,
                code: data.plan.code,
                billingCycle: data.plan.billingCycle
            }
        };
    }
}