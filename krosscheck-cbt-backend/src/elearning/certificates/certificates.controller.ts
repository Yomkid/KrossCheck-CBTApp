import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CertificateService } from './certificates.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import {
  CreateCertificateDto,
  UpdateCertificateDto,
  IssueCertificateDto,
  RevokeCertificateDto,
  CertificateFilterDto,
  CertificateResponseDto,
  IssuedCertificateResponseDto,
  CertificateTemplateDto,
} from './dto/certificate.dto';

@ApiTags('certificates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/certificates')  // ← Changed to match pattern
export class CertificateController {
  constructor(private readonly certificateService: CertificateService) {}

  @Post('templates')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a new certificate template' })
  @ApiResponse({ status: 201, type: CertificateTemplateDto })
  @Permissions('certificate:create', 'course:edit')
  async createCertificateTemplate(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateCertificateDto,
    @Req() req: any,
  ) {
    return this.certificateService.createCertificateTemplate(data, orgId);
  }

  @Get('templates')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all certificate templates' })
  @ApiResponse({ status: 200, type: [CertificateTemplateDto] })
  @Permissions('certificate:read', 'course:view')
  async getCertificateTemplates(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    return this.certificateService.getCertificateTemplates(orgId);
  }

  @Get('templates/:id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get certificate template by ID' })
  @ApiResponse({ status: 200, type: CertificateTemplateDto })
  @Permissions('certificate:read', 'course:view')
  async getCertificateTemplate(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.certificateService.getCertificateTemplate(id, orgId);
  }

  @Put('templates/:id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update certificate template' })
  @ApiResponse({ status: 200, type: CertificateTemplateDto })
  @Permissions('certificate:update', 'course:edit')
  async updateCertificateTemplate(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateCertificateDto,
    @Req() req: any,
  ) {
    return this.certificateService.updateCertificateTemplate(id, data, orgId);
  }

  @Delete('templates/:id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete certificate template' })
  @ApiResponse({ status: 200 })
  @Permissions('certificate:delete', 'course:edit')
  async deleteCertificateTemplate(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.certificateService.deleteCertificateTemplate(id, orgId);
  }

  @Post('issue')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Issue a certificate to a student' })
  @ApiResponse({ status: 201, type: IssuedCertificateResponseDto })
  @Permissions('certificate:issue', 'course:instructor')
  async issueCertificate(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: IssueCertificateDto,
    @Req() req: any,
  ) {
    return this.certificateService.issueCertificate(data, orgId);
  }

  @Get('issued')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all issued certificates' })
  @ApiResponse({ status: 200, type: [IssuedCertificateResponseDto] })
  @Permissions('certificate:read', 'course:view')
  async getIssuedCertificates(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: CertificateFilterDto,
    @Req() req: any,
  ) {
    return this.certificateService.getIssuedCertificates(filter, orgId);
  }

  @Get('issued/:id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get issued certificate by ID' })
  @ApiResponse({ status: 200, type: IssuedCertificateResponseDto })
  @Permissions('certificate:read', 'course:view')
  async getIssuedCertificate(
    @Param('orgId') orgId: string,  // ← Added (though not used, kept for consistency)
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.certificateService.getIssuedCertificate(id, userId);
  }

  @Put('issued/:id/revoke')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Revoke an issued certificate' })
  @ApiResponse({ status: 200, type: IssuedCertificateResponseDto })
  @Permissions('certificate:revoke', 'course:admin')
  async revokeCertificate(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: RevokeCertificateDto,
    @Req() req: any,
  ) {
    return this.certificateService.revokeCertificate(id, data, orgId);
  }

  @Get('student/my-certificates')
  @ApiOperation({ summary: 'Get current student certificates' })
  @ApiResponse({ status: 200, type: [IssuedCertificateResponseDto] })
  async getMyCertificates(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.certificateService.getUserCertificates(userId);
  }

  @Get('verify/:code')
  @Public()
  @ApiOperation({ summary: 'Verify a certificate by code' })
  @ApiResponse({ status: 200 })
  async verifyCertificate(
    @Param('orgId') orgId: string,  // ← Added (optional for public route)
    @Param('code') code: string,
    @Res() res: Response,
  ) {
    const result = await this.certificateService.verifyCertificate(code);
    
    // Return HTML verification page
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Certificate Verification</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .verified { color: green; font-size: 24px; }
            .revoked { color: red; font-size: 24px; }
            .details { margin: 20px 0; }
            .valid { background-color: #d4edda; padding: 20px; border-radius: 5px; }
            .invalid { background-color: #f8d7da; padding: 20px; border-radius: 5px; }
          </style>
        </head>
        <body>
          ${result.valid ? 
            '<div class="verified">✓ Certificate Verified</div>' : 
            '<div class="revoked">✗ Certificate Invalid</div>'
          }
          <div class="details">
            <p>Certificate Code: ${result.certificate.certificateCode}</p>
            <p>Issued To: ${result.certificate.studentName}</p>
            <p>Issued On: ${new Date(result.certificate.issuedAt).toLocaleDateString()}</p>
            <p>Status: ${result.certificate.status}</p>
            ${result.certificate.expiresAt ? 
              `<p>Expires On: ${new Date(result.certificate.expiresAt).toLocaleDateString()}</p>` : 
              ''
            }
          </div>
        </body>
      </html>
    `);
  }

  @Get('download/:code')
  @Public()
  @ApiOperation({ summary: 'Download certificate PDF' })
  async downloadCertificate(
    @Param('orgId') orgId: string,  // ← Added (optional for public route)
    @Param('code') code: string,
    @Res() res: Response,
  ) {
    try {
      const pdfBuffer = await this.certificateService.generateCertificatePdf(code);
      
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="certificate-${code}.pdf"`,
        'Content-Length': pdfBuffer.length,
      });
      
      res.end(pdfBuffer);
    } catch (error) {
      res.status(500).send('Error generating PDF');
    }
  }

  @Get('request/:courseId')
  @ApiOperation({ summary: 'Request certificate for a course' })
  async requestCertificate(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.certificateService.requestCertificate(userId, courseId);
  }

  @Post('payment/webhook')
  @Public()
  @ApiOperation({ summary: 'Process certificate payment webhook' })
  async processPaymentWebhook(
    @Param('orgId') orgId: string,  // ← Added (optional, may not be used)
    @Body() paymentData: any,
  ) {
    return this.certificateService.processCertificatePayment(paymentData);
  }
}