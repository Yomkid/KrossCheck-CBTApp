// src/mail/mail.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private mailer: MailerService,
    private config: ConfigService,
  ) { }

  async sendEmailVerification(to: string, token: string, userData: { firstName: string; lastName?: string }) {
    const verifyUrl = `${this.config.get('FRONTEND_URL') || 'http://localhost:3000'}/verify-email?token=${token}`;
    await this.mailer.sendMail({
      to,
      subject: 'Verify Your Email',
      template: 'verify',
      context: { verifyUrl, ...userData },
    });
  }

  async sendPasswordReset(to: string, token: string, opts: { name?: string } = {}) {
    const resetUrl = `${this.config.get('FRONTEND_URL') || 'http://localhost:3000'}/reset-password?token=${token}`;
    try {
      await this.mailer.sendMail({
        to,
        subject: 'Reset your password',
        template: 'reset-password',
        context: { resetUrl, name: opts.name ?? '' },
      });
    } catch {
      await this.mailer.sendMail({
        to,
        subject: 'Reset your password',
        html: `<p>Hello ${opts.name ?? ''},</p>
               <p>Click to reset your password: <a href="${resetUrl}">Reset password</a></p>`,
      });
    }
  }

  async sendGenericEmail(to: string, payload: { subject: string; body: string }) {
    await this.mailer.sendMail({
      to,
      subject: payload.subject,
      html: payload.body,
    });
  }

  async sendOrgInvite(to: string, token: string, context: { orgName: string; inviterName?: string; roleName?: string }) {
    const acceptUrl = `${process.env.FRONTEND_URL ?? 'http://localhost:3000'}/accept-invite?token=${token}`;
    try {
      await this.mailer.sendMail({
        to,
        subject: `Invitation to join ${context.orgName}`,
        template: 'org-invite',
        context: { acceptUrl, ...context },
      });
    } catch (err) {
      this.logger.warn('sendOrgInvite failed (mail send), falling back to log', err?.message ?? err);
    }
  }

  // Add to mail.service.ts — after sendOrgInvite

  async sendInvite(
    to: string,
    token: string,
    context: { firstName: string; lastName?: string },
  ) {
    const setPasswordUrl = `${this.config.get('FRONTEND_URL') ?? 'http://localhost:3000'
      }/set-password?token=${token}`;

    try {
      await this.mailer.sendMail({
        to,
        subject: 'You\'ve been added — set your password',
        template: 'member-invite',   // create this template, or it falls through to the HTML below
        context: { setPasswordUrl, ...context },
      });
    } catch {
      // fallback inline HTML if template doesn't exist yet
      const name = [context.firstName, context.lastName].filter(Boolean).join(' ');
      await this.mailer.sendMail({
        to,
        subject: "You've been added — set your password",
        html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
           background: #f4f4f4; margin: 0; padding: 0; color: #333; }
    .wrap { max-width: 560px; margin: 32px auto; background: #fff;
            border-radius: 8px; overflow: hidden;
            box-shadow: 0 2px 8px rgba(0,0,0,.08); }
    .bar  { height: 4px;
            background: linear-gradient(90deg, #3b82f6, #6366f1); }
    .body { padding: 36px 40px; }
    h2   { margin: 0 0 8px; font-size: 22px; color: #1e293b; }
    p    { line-height: 1.65; color: #475569; margin: 0 0 20px; }
    .btn { display: inline-block; padding: 13px 32px;
           background: linear-gradient(135deg, #3b82f6, #6366f1);
           color: #fff !important; text-decoration: none;
           border-radius: 7px; font-weight: 600; font-size: 15px; }
    .note { font-size: 13px; color: #94a3b8; margin-top: 24px; }
    .foot { background: #f8fafc; padding: 20px 40px;
            text-align: center; font-size: 13px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="bar"></div>
    <div class="body">
      <h2>Welcome, ${name || 'there'}!</h2>
      <p>
        An administrator has added you to their organization.
        Click the button below to set your password and activate your account.
        This link expires in <strong>7 days</strong>.
      </p>
      <a href="${setPasswordUrl}" class="btn">Set My Password</a>
      <p class="note">
        If the button doesn't work, copy and paste this URL into your browser:<br>
        <a href="${setPasswordUrl}" style="color:#3b82f6;word-break:break-all;">${setPasswordUrl}</a>
      </p>
      <p class="note">
        If you weren't expecting this email, you can safely ignore it.
      </p>
    </div>
    <div class="foot">
      © ${new Date().getFullYear()} KrossCheck · All rights reserved
    </div>
  </div>
</body>
</html>`,
      });
    }

    this.logger.log(`📧 Member invite sent to ${to}`);
  }

  /**
   * Send PIN notification email to user/guest after successful purchase
   * Supports both single and multiple PINs
   */
  // async sendPinNotification(params: {
  //   to: string;
  //   pins: Array<{ pin: string; serial?: string }> | string;
  //   service: string;
  //   variation: string;
  //   reference: string;
  //   amount: string; // Total amount
  //   unitPrice?: string; // ✅ Add this
  //   profileCode?: string;
  //   customerName?: string;
  //   quantity?: number;
  // }): Promise<void> {
  //   const {
  //     to,
  //     pins,
  //     service,
  //     variation,
  //     reference,
  //     amount,
  //     unitPrice, // ✅ Add this
  //     profileCode,
  //     customerName,
  //     quantity = 1,
  //   } = params;

  //   try {
  //     const pinDisplay = this.formatPinDisplay(pins, quantity);
  //     const actualQuantity = Array.isArray(pins) ? pins.length : 1;

  //     await this.mailer.sendMail({
  //       to,
  //       subject: `Your ${service} PIN${actualQuantity > 1 ? 's' : ''} - Purchase Successful`,
  //       template: 'pin-notification',
  //       context: {
  //         customerName: customerName || 'Valued Customer',
  //         service,
  //         variation,
  //         pinDisplay,
  //         quantity: actualQuantity,
  //         reference,
  //         amount, // Total amount
  //         unitPrice, // ✅ Unit price (optional)
  //         profileCode,
  //         purchaseDate: new Date().toLocaleString('en-NG', {
  //           dateStyle: 'full',
  //           timeStyle: 'short',
  //         }),
  //         supportEmail: this.config.get('SUPPORT_EMAIL') || 'support@krosscheckapp.com',
  //         frontendUrl: this.config.get('FRONTEND_URL') || 'http://localhost:3000',
  //         year: new Date().getFullYear(),
  //       },
  //     });

  //     this.logger.log(`📧 PIN notification sent to ${to} for ${service} (${actualQuantity} PIN${actualQuantity > 1 ? 's' : ''})`);
  //   } catch (templateError) {
  //     // Fallback to HTML email if template not available
  //     this.logger.warn(`Template 'pin-notification' not found, using fallback HTML`);
  //     this.logger.error(`Template error: ${templateError.message}`);

  //     // ✅ Extract pin and serial for fallback (use first pin if array)
  //     let pin: string;
  //     let serial: string | undefined;

  //     if (Array.isArray(pins)) {
  //       pin = pins[0].pin;
  //       serial = pins[0].serial;
  //     } else {
  //       pin = pins;
  //     }

  //     const htmlContent = this.generatePinEmailHtml({
  //       pin,
  //       serial,
  //       service,
  //       variation,
  //       reference,
  //       amount,
  //       profileCode,
  //       customerName,
  //     });

  //     await this.mailer.sendMail({
  //       to,
  //       subject: `Your ${service} PIN - Purchase Successful`,
  //       html: htmlContent,
  //     });

  //     this.logger.log(`📧 PIN notification (HTML fallback) sent to ${to} for ${service}`);
  //   }
  // }

  /**
 * Send PIN notification email to user/guest after successful purchase
 * Supports both single and multiple PINs
 */
  async sendPinNotification(params: {
    to: string;
    pins: Array<{ pin: string; serial?: string }> | string;
    service: string;
    variation: string;
    reference: string;
    amount: string; // Total amount
    unitPrice?: string; // ✅ Already added
    profileCode?: string;
    customerName?: string;
    quantity?: number;
  }): Promise<void> {
    const {
      to,
      pins,
      service,
      variation,
      reference,
      amount,
      unitPrice, // ✅ Already present
      profileCode,
      customerName,
      quantity = 1,
    } = params;

    try {
      const pinDisplay = this.formatPinDisplay(pins, quantity);
      const actualQuantity = Array.isArray(pins) ? pins.length : quantity;

      await this.mailer.sendMail({
        to,
        subject: `Your ${service} PIN${actualQuantity > 1 ? 's' : ''} - Purchase Successful`,
        template: 'pin-notification',
        context: {
          customerName: customerName || 'Valued Customer',
          service,
          variation,
          pinDisplay,
          quantity: actualQuantity, // Use actual quantity
          reference,
          amount, // Total amount
          unitPrice, // ✅ Unit price (optional)
          profileCode,
          purchaseDate: new Date().toLocaleString('en-NG', {
            dateStyle: 'full',
            timeStyle: 'short',
          }),
          supportEmail: this.config.get('SUPPORT_EMAIL') || 'support@krosscheckapp.com',
          frontendUrl: this.config.get('FRONTEND_URL') || 'http://localhost:3000',
          year: new Date().getFullYear(),
        },
      });

      this.logger.log(`📧 PIN notification sent to ${to} for ${service} (${actualQuantity} PIN${actualQuantity > 1 ? 's' : ''})`);
    } catch (templateError) {
      // Fallback to HTML email if template not available
      this.logger.warn(`Template 'pin-notification' not found, using fallback HTML`);
      this.logger.error(`Template error: ${templateError.message}`);

      // ✅ Extract pin and serial for fallback (use first pin if array)
      let pin: string;
      let serial: string | undefined;

      if (Array.isArray(pins)) {
        pin = pins[0].pin;
        serial = pins[0].serial;
      } else {
        pin = pins;
      }

      const htmlContent = this.generatePinEmailHtml({
        pin,
        serial,
        service,
        variation,
        reference,
        amount,
        unitPrice, // ✅ Add unitPrice here too
        profileCode,
        customerName,
        quantity: Array.isArray(pins) ? pins.length : 1, // ✅ Pass quantity
      });

      await this.mailer.sendMail({
        to,
        subject: `Your ${service} PIN${Array.isArray(pins) && pins.length > 1 ? 's' : ''} - Purchase Successful`,
        html: htmlContent,
      });

      this.logger.log(`📧 PIN notification (HTML fallback) sent to ${to} for ${service}`);
    }
  }

  /**
   * Format PIN display HTML for email template
   */
  /**
  * Format PIN display HTML for email template
  */
  private formatPinDisplay(
    pins: Array<{ pin: string; serial?: string }> | string,
    quantity: number
  ): string {
    if (Array.isArray(pins)) {
      const pinCount = pins.length;

      if (pinCount === 1) {
        // Single PIN
        return `
        <div class="pin-box">
          <div class="pin-label">Your PIN</div>
          <div class="pin-value">${pins[0].pin}</div>
          ${pins[0].serial ? `
            <div class="serial-label">Serial Number</div>
            <div class="serial-value">${pins[0].serial}</div>
          ` : ''}
        </div>
      `;
      } else {
        // Multiple PINs
        let html = '<div class="pins-container">';

        pins.forEach((pinData, index) => {
          html += `
          <div class="pin-box" style="margin-bottom: 20px;">
            <div class="pin-label">PIN ${index + 1} of ${pinCount}</div>
            <div class="pin-value">${pinData.pin}</div>
            ${pinData.serial ? `
              <div class="serial-label">Serial Number</div>
              <div class="serial-value">${pinData.serial}</div>
            ` : ''}
          </div>
        `;
        });

        html += '</div>';
        return html;
      }
    } else {
      // Legacy: single PIN as string
      return `
      <div class="pin-box">
        <div class="pin-label">Your PIN</div>
        <div class="pin-value">${pins}</div>
      </div>
    `;
    }
  }

  /**
   * Generate HTML email for PIN notification (fallback)
   */
  /**
   * Generate HTML email for PIN notification (fallback) - UPDATED
   */
  private generatePinEmailHtml(params: {
    pin: string;
    serial?: string;
    service: string;
    variation: string;
    reference: string;
    amount: string;
    unitPrice?: string; // ✅ Add this
    profileCode?: string;
    customerName?: string;
    quantity?: number; // ✅ Add this
  }): string {
    const {
      pin,
      serial,
      service,
      variation,
      reference,
      amount,
      unitPrice, // ✅ Add this
      profileCode,
      customerName,
      quantity = 1, // ✅ Add this
    } = params;

    const frontendUrl = this.config.get('FRONTEND_URL') || 'http://localhost:3000';
    const supportEmail = this.config.get('SUPPORT_EMAIL') || 'support@krosscheckapp.com';
    const year = new Date().getFullYear();

    const isMultiple = quantity > 1;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your ${service} PIN${isMultiple ? 's' : ''} | KrossCheck</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f4f4f4;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      background: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 30px;
    }
    .greeting {
      font-size: 16px;
      margin-bottom: 20px;
      color: #555;
    }
    .success-message {
      background: #d4edda;
      border-left: 4px solid #28a745;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .success-message p {
      margin: 0;
      color: #155724;
      font-weight: 500;
    }
    .pin-box {
      background: #f8f9fa;
      border: 2px dashed #667eea;
      border-radius: 8px;
      padding: 20px;
      margin: 25px 0;
      text-align: center;
    }
    .pin-label {
      font-size: 12px;
      text-transform: uppercase;
      color: #6c757d;
      letter-spacing: 1px;
      margin-bottom: 10px;
    }
    .pin-value {
      font-size: 32px;
      font-weight: bold;
      color: #667eea;
      letter-spacing: 2px;
      font-family: 'Courier New', monospace;
      word-break: break-all;
    }
    .serial-label {
      font-size: 11px;
      text-transform: uppercase;
      color: #6c757d;
      letter-spacing: 1px;
      margin-top: 15px;
      margin-bottom: 5px;
    }
    .serial-value {
      font-size: 16px;
      color: #333;
      font-family: 'Courier New', monospace;
      word-break: break-all;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    .details-table td {
      padding: 12px;
      border-bottom: 1px solid #e9ecef;
    }
    .details-table td:first-child {
      font-weight: 600;
      color: #6c757d;
      width: 40%;
    }
    .details-table td:last-child {
      color: #333;
    }
    .warning {
      background: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .warning p {
      margin: 0;
      color: #856404;
      font-size: 14px;
    }
    .footer {
      background: #f8f9fa;
      padding: 20px 30px;
      text-align: center;
      font-size: 14px;
      color: #6c757d;
    }
    .footer a {
      color: #667eea;
      text-decoration: none;
    }
    .button {
      display: inline-block;
      padding: 12px 30px;
      background: #667eea;
      color: white !important;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
      font-weight: 500;
    }
    @media only screen and (max-width: 600px) {
      .container {
        margin: 0;
        border-radius: 0;
      }
      .pin-value {
        font-size: 24px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Purchase Successful!</h1>
    </div>
    
    <div class="content">
      <p class="greeting">Hello ${customerName || 'Valued Customer'},</p>

      <div class="success-message">
        <p>✅ Your ${service} PIN${isMultiple ? 's' : ''} has been successfully purchased and ${isMultiple ? 'are' : 'is'} ready to use!</p>
      </div>

      <div class="pin-box">
        <div class="pin-label">${isMultiple ? 'Your PINs' : 'Your PIN'}</div>
        <div class="pin-value">${pin}</div>
        ${serial ? `
          <div class="serial-label">Serial Number</div>
          <div class="serial-value">${serial}</div>
        ` : ''}
      </div>

      <table class="details-table">
        <tr>
          <td>Service</td>
          <td><strong>${service}</strong></td>
        </tr>
        <tr>
          <td>Variation</td>
          <td>${variation}</td>
        </tr>
        ${isMultiple ? `
        <tr>
          <td>Quantity</td>
          <td><strong>${quantity} PINs</strong></td>
        </tr>
        ${unitPrice ? `
        <tr>
          <td>Unit Price</td>
          <td>₦${unitPrice}</td>
        </tr>
        ` : ''}
        ` : ''}
        ${serial ? `
        <tr>
          <td>Serial Number</td>
          <td>${serial}</td>
        </tr>
        ` : ''}
        ${profileCode ? `
        <tr>
          <td>Profile Code</td>
          <td>${profileCode}</td>
        </tr>
        ` : ''}
        <tr>
          <td>Total Amount Paid</td>
          <td><strong style="color: #667eea; font-size: 18px;">₦${amount}</strong></td>
        </tr>
        <tr>
          <td>Reference</td>
          <td style="font-family: monospace; font-size: 12px;">${reference}</td>
        </tr>
        <tr>
          <td>Purchase Date</td>
          <td>${new Date().toLocaleString('en-NG', { dateStyle: 'full', timeStyle: 'short' })}</td>
        </tr>
      </table>

      <div class="warning">
        <p>⚠️ <strong>Important:</strong> Keep ${isMultiple ? 'these PINs' : 'this PIN'} secure. Do not share ${isMultiple ? 'them' : 'it'} with anyone. This email serves as your receipt.</p>
      </div>

      <div style="text-align: center;">
        <a href="${frontendUrl}/purchases/${reference}" class="button">View Purchase Details</a>
      </div>
    </div>

    <div class="footer">
      <p>Need help? Contact us at <a href="mailto:${supportEmail}">${supportEmail}</a></p>
      <p style="margin-top: 10px; font-size: 12px;">
        © ${year} KrossCheck. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
  `;
  }



  /**
   * Send wallet credit notification (funding successful)
   */
  async sendWalletCreditNotification(params: {
    to: string;
    userName: string;
    amount: string;
    reference: string;
    balanceBefore: string;
    balanceAfter: string;
    narration?: string;
  }) {
    const { to, userName, amount, reference, balanceBefore, balanceAfter, narration } = params;

    try {
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Wallet Credit Notification</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 20px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: #28a745; color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .amount-box { background: #d4edda; border-left: 4px solid #28a745; padding: 20px; margin: 20px 0; border-radius: 4px; text-align: center; }
    .amount-box .label { font-size: 12px; color: #155724; text-transform: uppercase; margin-bottom: 5px; }
    .amount-box .value { font-size: 32px; font-weight: bold; color: #28a745; }
    .details-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .details-table td { padding: 12px; border-bottom: 1px solid #e9ecef; }
    .details-table td:first-child { font-weight: 600; color: #6c757d; width: 40%; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💰 Wallet Credited!</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${userName}</strong>,</p>
      <p>Your wallet has been credited successfully.</p>

      <div class="amount-box">
        <div class="label">Amount Credited</div>
        <div class="value">₦${amount}</div>
      </div>

      <table class="details-table">
        <tr>
          <td>Previous Balance</td>
          <td><strong>₦${balanceBefore}</strong></td>
        </tr>
        <tr>
          <td>New Balance</td>
          <td><strong style="color: #28a745;">₦${balanceAfter}</strong></td>
        </tr>
        ${narration ? `
        <tr>
          <td>Description</td>
          <td>${narration}</td>
        </tr>
        ` : ''}
        <tr>
          <td>Reference</td>
          <td style="font-family: monospace; font-size: 12px;">${reference}</td>
        </tr>
        <tr>
          <td>Date</td>
          <td>${new Date().toLocaleString('en-NG', { dateStyle: 'full', timeStyle: 'short' })}</td>
        </tr>
      </table>

      <p style="margin-top: 30px;">Thank you for using KrossCheck!</p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} KrossCheck. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `;

      await this.mailer.sendMail({
        to,
        subject: `Wallet Credited - ₦${amount}`,
        html: htmlContent,
      });

      this.logger.log(`📧 Wallet credit notification sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send wallet credit email to ${to}:`, error.message);
      // Don't throw - email failure shouldn't block transaction
    }
  }

  /**
   * Send wallet debit notification (purchase made)
   */
  async sendWalletDebitNotification(params: {
    to: string;
    userName: string;
    amount: string;
    reference: string;
    balanceBefore: string;
    balanceAfter: string;
    narration?: string;
  }) {
    const { to, userName, amount, reference, balanceBefore, balanceAfter, narration } = params;

    try {
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Wallet Debit Notification</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 20px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: #dc3545; color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .amount-box { background: #f8d7da; border-left: 4px solid #dc3545; padding: 20px; margin: 20px 0; border-radius: 4px; text-align: center; }
    .amount-box .label { font-size: 12px; color: #721c24; text-transform: uppercase; margin-bottom: 5px; }
    .amount-box .value { font-size: 32px; font-weight: bold; color: #dc3545; }
    .details-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .details-table td { padding: 12px; border-bottom: 1px solid #e9ecef; }
    .details-table td:first-child { font-weight: 600; color: #6c757d; width: 40%; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💳 Wallet Debited</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${userName}</strong>,</p>
      <p>Your wallet has been debited for a transaction.</p>

      <div class="amount-box">
        <div class="label">Amount Debited</div>
        <div class="value">₦${amount}</div>
      </div>

      <table class="details-table">
        <tr>
          <td>Previous Balance</td>
          <td><strong>₦${balanceBefore}</strong></td>
        </tr>
        <tr>
          <td>New Balance</td>
          <td><strong style="color: #dc3545;">₦${balanceAfter}</strong></td>
        </tr>
        ${narration ? `
        <tr>
          <td>Description</td>
          <td>${narration}</td>
        </tr>
        ` : ''}
        <tr>
          <td>Reference</td>
          <td style="font-family: monospace; font-size: 12px;">${reference}</td>
        </tr>
        <tr>
          <td>Date</td>
          <td>${new Date().toLocaleString('en-NG', { dateStyle: 'full', timeStyle: 'short' })}</td>
        </tr>
      </table>

      <p style="margin-top: 30px;">If you did not authorize this transaction, please contact support immediately.</p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} KrossCheck. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `;

      await this.mailer.sendMail({
        to,
        subject: `Wallet Debited - ₦${amount}`,
        html: htmlContent,
      });

      this.logger.log(`📧 Wallet debit notification sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send wallet debit email to ${to}:`, error.message);
      // Don't throw - email failure shouldn't block transaction
    }
  }




  // src/mail/mail.service.ts

  /**
   * Send agent commission notification
   */
  async sendAgentCommissionNotification(params: {
    to: string;
    agentName: string;
    amount: string;
    service: string;
    reference: string;
    commissionRate: number;
    totalProfit: string;
    customerReference: string;
  }) {
    const {
      to,
      agentName,
      amount,
      service,
      reference,
      commissionRate,
      totalProfit,
      customerReference,
    } = params;

    try {
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Commission Earned</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 20px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .commission-box { background: #e7f3ff; border-left: 4px solid #667eea; padding: 20px; margin: 20px 0; border-radius: 4px; text-align: center; }
    .commission-box .label { font-size: 12px; color: #004085; text-transform: uppercase; margin-bottom: 5px; }
    .commission-box .value { font-size: 32px; font-weight: bold; color: #667eea; }
    .details-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .details-table td { padding: 12px; border-bottom: 1px solid #e9ecef; }
    .details-table td:first-child { font-weight: 600; color: #6c757d; width: 45%; }
    .badge { display: inline-block; padding: 4px 12px; background: #28a745; color: white; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Commission Earned!</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${agentName}</strong>,</p>
      <p>Congratulations! You've earned a commission from a successful sale.</p>

      <div class="commission-box">
        <div class="label">Your Commission</div>
        <div class="value">₦${amount}</div>
        <div style="margin-top: 10px;">
          <span class="badge">${commissionRate}% Commission Rate</span>
        </div>
      </div>

      <table class="details-table">
        <tr>
          <td>Service Sold</td>
          <td><strong>${service}</strong></td>
        </tr>
        <tr>
          <td>Total Profit</td>
          <td>₦${totalProfit}</td>
        </tr>
        <tr>
          <td>Your Share</td>
          <td><strong style="color: #667eea;">₦${amount} (${commissionRate}%)</strong></td>
        </tr>
        <tr>
          <td>Customer Reference</td>
          <td style="font-family: monospace; font-size: 11px;">${customerReference}</td>
        </tr>
        <tr>
          <td>Commission Reference</td>
          <td style="font-family: monospace; font-size: 11px;">${reference}</td>
        </tr>
        <tr>
          <td>Date</td>
          <td>${new Date().toLocaleString('en-NG', { dateStyle: 'full', timeStyle: 'short' })}</td>
        </tr>
      </table>

      <p style="margin-top: 30px; padding: 15px; background: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px;">
        💰 <strong>The commission has been credited to your wallet!</strong>
      </p>

      <p style="margin-top: 20px;">Keep up the great work!</p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} KrossCheck. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `;

      await this.mailer.sendMail({
        to,
        subject: `Commission Earned - ₦${amount}`,
        html: htmlContent,
      });

      this.logger.log(`📧 Agent commission notification sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send agent commission email to ${to}:`, error.message);
      // Don't throw - commission already credited
    }
  }

  /**
   * Send system admin commission notification
   */
  async sendSystemCommissionNotification(params: {
    to: string;
    adminName: string;
    amount: string;
    service: string;
    reference: string;
    totalProfit: string;
    customerReference: string;
    isAgentSale?: boolean;
    agentShare?: string;
  }) {
    const {
      to,
      adminName,
      amount,
      service,
      reference,
      totalProfit,
      customerReference,
      isAgentSale = false,
      agentShare,
    } = params;

    try {
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>System Commission</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 20px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .commission-box { background: #f0f0f0; border-left: 4px solid #1e3c72; padding: 20px; margin: 20px 0; border-radius: 4px; text-align: center; }
    .commission-box .label { font-size: 12px; color: #495057; text-transform: uppercase; margin-bottom: 5px; }
    .commission-box .value { font-size: 32px; font-weight: bold; color: #1e3c72; }
    .details-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .details-table td { padding: 12px; border-bottom: 1px solid #e9ecef; }
    .details-table td:first-child { font-weight: 600; color: #6c757d; width: 45%; }
    .badge { display: inline-block; padding: 4px 12px; background: #6c757d; color: white; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏢 System Commission Received</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${adminName}</strong>,</p>
      <p>A new system commission has been credited to the platform wallet.</p>

      <div class="commission-box">
        <div class="label">System Commission</div>
        <div class="value">₦${amount}</div>
        ${isAgentSale ? `<div style="margin-top: 10px;"><span class="badge">Agent Sale</span></div>` : ''}
      </div>

      <table class="details-table">
        <tr>
          <td>Service</td>
          <td><strong>${service}</strong></td>
        </tr>
        <tr>
          <td>Total Profit</td>
          <td>₦${totalProfit}</td>
        </tr>
        ${isAgentSale && agentShare ? `
        <tr>
          <td>Agent Commission</td>
          <td>₦${agentShare}</td>
        </tr>
        ` : ''}
        <tr>
          <td>System Share</td>
          <td><strong style="color: #1e3c72;">₦${amount}</strong></td>
        </tr>
        <tr>
          <td>Sale Reference</td>
          <td style="font-family: monospace; font-size: 11px;">${customerReference}</td>
        </tr>
        <tr>
          <td>Commission Reference</td>
          <td style="font-family: monospace; font-size: 11px;">${reference}</td>
        </tr>
        <tr>
          <td>Date</td>
          <td>${new Date().toLocaleString('en-NG', { dateStyle: 'full', timeStyle: 'short' })}</td>
        </tr>
      </table>

      <p style="margin-top: 30px; font-size: 14px; color: #6c757d;">
        📊 This commission has been added to the system wallet balance.
      </p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} KrossCheck. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `;

      await this.mailer.sendMail({
        to,
        subject: `System Commission - ₦${amount} from ${service}`,
        html: htmlContent,
      });

      this.logger.log(`📧 System commission notification sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send system commission email to ${to}:`, error.message);
      // Don't throw - commission already credited
    }
  }
}