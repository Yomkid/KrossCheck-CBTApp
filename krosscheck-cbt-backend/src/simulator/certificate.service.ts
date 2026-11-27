// src/simulator/certificate.service.ts - Complete redesign

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import PDFDocument = require('pdfkit');
import * as QRCode from 'qrcode';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class CertificateService {
    constructor(private prisma: PrismaService) { }

    async generateCertificate(simulatorId: string, userId: string): Promise<Buffer> {
        // Get simulator session with results and organization
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId },
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        otherName: true,
                        email: true
                    }
                },
                sector: {
                    select: {
                        name: true,
                        code: true,
                        org: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                logo: true
                            }
                        },
                        image: {
                            select: {
                                url: true
                            }
                        }
                    }
                },
                attempt: {
                    include: {
                        result: true
                    }
                }
            }
        });

        if (!session) {
            throw new NotFoundException('Simulator session not found');
        }

        if (session.status !== 'COMPLETED') {
            throw new NotFoundException('Simulator must be completed to generate certificate');
        }

        if (!session.attempt) {
            throw new NotFoundException('Exam attempt not found');
        }

        if (!session.attempt.result) {
            throw new NotFoundException('Results not found');
        }

        const result = session.attempt.result;
        const metadata = result.metadata as any;

        // Check if eligible for certificate (70% or above)
        if (result.score < 70) {
            throw new NotFoundException(
                `Certificate requires minimum 70% score. Your score: ${result.score.toFixed(2)}%`
            );
        }

        // Generate PDF
        return this.createPDF(session, result, metadata);
    }

    private async createPDF(session: any, result: any, metadata: any): Promise<Buffer> {
        return new Promise(async (resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    size: 'A4',                // âœ… Let PDFKit handle true A4
                    layout: 'landscape',
                    margins: { top: 0, bottom: 0, left: 0, right: 0 } // âœ… We control margins manually
                });

                const chunks: Buffer[] = [];

                doc.on('data', (chunk) => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                const verificationUrl =
                    `${process.env.APP_URL || 'https://krosscheckapp.com'}/verify-certificate/${session.id}`;

                const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
                    width: 120,
                    margin: 1
                });

                await this.designEnhancedCertificate(doc, session, result, metadata, qrCodeDataUrl);

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    private async designEnhancedCertificate(
        doc: any,
        session: any,
        result: any,
        metadata: any,
        qrCodeDataUrl: string
    ) {
        const pageWidth = doc.page.width;     // âœ… Dynamic
        const pageHeight = doc.page.height;   // âœ… Dynamic

        const SAFE_MARGIN = 60;               // âœ… Printer safe zone
        const centerX = pageWidth / 2;

        // Background watermark
        this.addWatermark(doc, pageWidth, pageHeight);

        // Safe decorative border
        this.addDecorativeBorder(doc, pageWidth, pageHeight, SAFE_MARGIN);

        // Header
        await this.addHeader(doc, session, pageWidth, SAFE_MARGIN);

        // Title
        doc.fontSize(34)
            .font('Helvetica-Bold')
            .fillColor('#1a1a1a')
            .text('CERTIFICATE OF ACHIEVEMENT', SAFE_MARGIN, 130, {
                width: pageWidth - SAFE_MARGIN * 2,
                align: 'center'
            });

        // Name
        const userName = this.formatUserName(session.user);

        doc.fontSize(26)
            .font('Helvetica-Bold')
            .fillColor('#000')
            .text(userName.toUpperCase(), SAFE_MARGIN, 210, {
                width: pageWidth - SAFE_MARGIN * 2,
                align: 'center'
            });

        // Sector box
        this.addSectorBox(doc, session.sector.name, pageWidth, SAFE_MARGIN);

        // Metrics
        this.addPerformanceMetrics(doc, session, result, metadata, pageWidth, SAFE_MARGIN);

        // QR section (fixed position)
        this.addQRCodeSection(
            doc,
            qrCodeDataUrl,
            session,
            pageWidth,
            pageHeight,
            SAFE_MARGIN
        );

        // Signature section
        this.addSignatureSection(
            doc,
            session,
            pageWidth,
            pageHeight,
            SAFE_MARGIN
        );

        // Footer (safe)
        this.addFooter(doc, pageWidth, pageHeight, SAFE_MARGIN);
    }

    private addWatermark(doc: any, pageWidth: number, pageHeight: number) {
        doc.save();
        doc.opacity(0.02)
            .fontSize(100)
            .font('Helvetica-Bold')
            .fillColor('#3498db')
            .text('KROSSCHECK', 0, pageHeight / 2 - 50, {
                width: pageWidth,
                align: 'center'
            });
        doc.restore();
    }

    private addDecorativeBorder(
        doc: any,
        pageWidth: number,
        pageHeight: number,
        safe: number
    ) {
        doc.lineWidth(2);
        doc.roundedRect(
            safe,
            safe,
            pageWidth - safe * 2,
            pageHeight - safe * 2,
            6
        ).stroke('#2c3e50');

        doc.lineWidth(0.5);
        doc.roundedRect(
            safe + 8,
            safe + 8,
            pageWidth - (safe + 8) * 2,
            pageHeight - (safe + 8) * 2,
            4
        ).stroke('#95a5a6');
    }

    private async addHeader(doc: any, session: any, pageWidth: number, margin: number) {
        const headerY = margin;
        const logoHeight = 35;

        // KrossCheck Logo (left)
        const krosscheckLogoPath = path.join(process.cwd(), 'public', 'assets', 'krosscheck-logo.png');
        if (fs.existsSync(krosscheckLogoPath)) {
            doc.image(krosscheckLogoPath, margin, headerY, {
                height: logoHeight,
                align: 'left'
            });
        } else {
            doc.fontSize(18)
                .font('Helvetica-Bold')
                .fillColor('#3498db')
                .text('KROSSCHECK', margin, headerY + 8);
        }

        // Powered by text
        doc.fontSize(7)
            .font('Helvetica')
            .fillColor('#999999')
            //    .text('Computer-Based Testing Platform', margin, headerY + logoHeight + 3);
            .text('Streamline Your Academic Journey', margin, headerY + logoHeight + 3);

        // Organization Logo (right) - if exists
        if (session.sector.org?.logo) {
            try {
                const orgLogoPath = path.join(process.cwd(), 'public', session.sector.org.logo);
                if (fs.existsSync(orgLogoPath)) {
                    doc.image(orgLogoPath, pageWidth - margin - 80, headerY, {
                        fit: [80, logoHeight],
                        align: 'right'
                    });
                }
            } catch (error) {
                console.error('Error loading organization logo:', error);
            }
        } else if (session.sector.image?.url) {
            try {
                const sectorImagePath = path.join(process.cwd(), 'public', session.sector.image.url);
                if (fs.existsSync(sectorImagePath)) {
                    doc.image(sectorImagePath, pageWidth - margin - 80, headerY, {
                        fit: [80, logoHeight],
                        align: 'right'
                    });
                }
            } catch (error) {
                console.error('Error loading sector image:', error);
            }
        }

        // Organization name
        if (session.sector.org?.name) {
            doc.fontSize(7)
                .font('Helvetica')
                .fillColor('#999999')
                .text(session.sector.org.name, pageWidth - margin - 120, headerY + logoHeight + 3, {
                    width: 120,
                    align: 'right'
                });
        }
    }

    private addSectorBox(doc: any, sectorName: string, pageWidth: number, margin: number) {
        const boxY = 295;
        const boxWidth = 500;
        const boxHeight = 40;
        const boxX = (pageWidth - boxWidth) / 2;

        // Box with subtle shadow effect
        doc.save();

        // Shadow
        doc.opacity(0.1);
        doc.roundedRect(boxX + 2, boxY + 2, boxWidth, boxHeight, 3)
            .fill('#000000');

        doc.restore();

        // Main box
        doc.roundedRect(boxX, boxY, boxWidth, boxHeight, 3)
            .fillAndStroke('#f8f9fa', '#3498db');

        // Sector name
        doc.fontSize(18)
            .font('Helvetica-Bold')
            .fillColor('#2c3e50')
            .text(sectorName, boxX + 10, boxY + 11, {
                width: boxWidth - 20,
                align: 'center'
            });
    }

    private addPerformanceMetrics(
        doc: any,
        session: any,
        result: any,
        metadata: any,
        pageWidth: number,
        margin: number
    ) {
        const metricsY = 355;
        const boxWidth = 130;
        const boxHeight = 70;
        const spacing = 25;
        const totalWidth = (boxWidth * 4) + (spacing * 3);
        const startX = (pageWidth - totalWidth) / 2;

        const grade = this.getGrade(result.score);
        const timeSpent = metadata?.timeAnalysis?.totalTime || 0;
        const minutes = Math.floor(timeSpent / 60);
        const seconds = timeSpent % 60;

        // Score
        this.addMetricBox(
            doc,
            startX,
            metricsY,
            boxWidth,
            boxHeight,
            'SCORE',
            `${result.score.toFixed(1)}%`,
            '#27ae60'
        );

        // Questions
        this.addMetricBox(
            doc,
            startX + boxWidth + spacing,
            metricsY,
            boxWidth,
            boxHeight,
            'ANSWERED',
            `${metadata?.correctAnswers || 0}/${session.totalQuestions}`,
            '#3498db'
        );

        // Grade
        this.addMetricBox(
            doc,
            startX + (boxWidth + spacing) * 2,
            metricsY,
            boxWidth,
            boxHeight,
            'GRADE',
            grade,
            this.getGradeColor(grade)
        );

        // Time
        this.addMetricBox(
            doc,
            startX + (boxWidth + spacing) * 3,
            metricsY,
            boxWidth,
            boxHeight,
            'TIME',
            `${minutes}:${seconds.toString().padStart(2, '0')}`,
            '#9b59b6'
        );
    }

    private addMetricBox(
        doc: any,
        x: number,
        y: number,
        width: number,
        height: number,
        label: string,
        value: string,
        color: string
    ) {
        // Background
        doc.roundedRect(x, y, width, height, 4)
            .fill('#ffffff');

        // Top colored bar
        doc.roundedRect(x, y, width, 4, 4)
            .fill(color);

        // Label
        doc.fontSize(9)
            .font('Helvetica')
            .fillColor('#7f8c8d')
            .text(label, x, y + 15, {
                width: width,
                align: 'center'
            });

        // Value
        doc.fontSize(22)
            .font('Helvetica-Bold')
            .fillColor(color)
            .text(value, x, y + 32, {
                width: width,
                align: 'center'
            });
    }

    private addQRCodeSection(
        doc: any,
        qrCodeDataUrl: string,
        session: any,
        pageWidth: number,
        pageHeight: number,
        safe: number
    ) {
        const qrSize = 90;

        const qrX = pageWidth - safe - qrSize;
        const qrY = pageHeight - safe - qrSize - 40;

        const qrImage = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');

        doc.image(qrImage, qrX, qrY, {
            width: qrSize,
            height: qrSize
        });

        doc.fontSize(8)
            .font('Helvetica')
            .fillColor('#555')
            .text('Scan to verify', qrX, qrY + qrSize + 5, {
                width: qrSize,
                align: 'center'
            });
    }

    private addSignatureSection(
        doc: any,
        session: any,
        pageWidth: number,
        pageHeight: number,
        margin: number
    ) {
        const signY = pageHeight - margin - 60;
        const centerX = pageWidth / 2;

        // Date (left side)
        doc.fontSize(9)
            .font('Helvetica')
            .fillColor('#666666')
            .text('Date of Completion', margin + 20, signY - 5);

        doc.fontSize(11)
            .font('Helvetica-Bold')
            .fillColor('#000000')
            .text(
                new Date(session.completedAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                }),
                margin + 20,
                signY + 10
            );

        // Signature section (center)
        const signX = centerX - 60;

        // Signature image or placeholder
        const signaturePath = path.join(process.cwd(), 'public', 'assets', 'signature.png');
        if (fs.existsSync(signaturePath)) {
            doc.image(signaturePath, signX, signY - 20, {
                width: 100,
                height: 30
            });
        }

        // Signature line
        doc.moveTo(signX, signY + 15)
            .lineTo(signX + 100, signY + 15)
            .lineWidth(1)
            .stroke('#000000');

        doc.fontSize(9)
            .font('Helvetica-Bold')
            .fillColor('#000000')
            .text('Authorized Signature', signX, signY + 20, {
                width: 100,
                align: 'center'
            });

        doc.fontSize(7)
            .font('Helvetica')
            .fillColor('#666666')
            .text('KrossCheck Platform', signX, signY + 32, {
                width: 100,
                align: 'center'
            });

        // Official stamp
        const stampPath = path.join(process.cwd(), 'public', 'assets', 'official-stamp.png');
        const stampX = signX + 120;

        if (fs.existsSync(stampPath)) {
            doc.image(stampPath, stampX, signY - 25, {
                width: 70,
                height: 70
            });
        } else {
            // Draw stamp circle
            doc.save();
            doc.circle(stampX + 35, signY + 10, 30)
                .lineWidth(2)
                .strokeColor('#e74c3c')
                .stroke();

            doc.fontSize(7)
                .font('Helvetica-Bold')
                .fillColor('#e74c3c')
                .text('VERIFIED', stampX + 5, signY + 5, {
                    width: 60,
                    align: 'center'
                });

            doc.restore();
        }
    }

    private addFooter(
        doc: any,
        pageWidth: number,
        pageHeight: number,
        safe: number
    ) {
        const footerY = pageHeight - safe + 20;

        doc.fontSize(8)
            .font('Helvetica')
            .fillColor('#888')
            .text(
                'This certificate validates successful completion of the simulator examination on KrossCheck.',
                safe,
                footerY,
                {
                    width: pageWidth - safe * 2,
                    align: 'center'
                }
            );
    }

    private formatUserName(user: any): string {
        const parts = [
            user.firstName,
            user.otherName,
            user.lastName
        ].filter(Boolean);

        return parts.join(' ') || user.email || 'Student';
    }

    private getGrade(score: number): string {
        if (score >= 90) return 'A+';
        if (score >= 85) return 'A';
        if (score >= 80) return 'B+';
        if (score >= 75) return 'B';
        if (score >= 70) return 'C+';
        if (score >= 65) return 'C';
        if (score >= 60) return 'D';
        return 'F';
    }

    private getGradeColor(grade: string): string {
        if (grade.startsWith('A')) return '#27ae60';
        if (grade.startsWith('B')) return '#3498db';
        if (grade.startsWith('C')) return '#f39c12';
        return '#e74c3c';
    }
}