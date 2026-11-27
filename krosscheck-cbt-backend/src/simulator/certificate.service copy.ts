// src/simulator/certificate.service.ts - Complete redesign

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import PDFDocument = require('pdfkit');
import * as QRCode from 'qrcode';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class CertificateService {
    constructor(private prisma: PrismaService) {}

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
                    size: [842, 595], // A4 landscape in points (297mm x 210mm)
                    layout: 'landscape',
                    margins: {
                        top: 40,
                        bottom: 40,
                        left: 50,
                        right: 50
                    }
                });

                const chunks: Buffer[] = [];

                doc.on('data', (chunk) => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Generate QR code
                const verificationUrl = `${process.env.APP_URL || 'https://krosscheckapp.com'}/verify-certificate/${session.id}`;
                const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
                    width: 100,
                    margin: 1,
                    color: {
                        dark: '#2c3e50',
                        light: '#ffffff'
                    }
                });

                // Certificate design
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
        const pageWidth = 842;   // A4 landscape width
        const pageHeight = 595;  // A4 landscape height
        const centerX = pageWidth / 2;
        const margin = 50;

        // Background watermark
        this.addWatermark(doc, pageWidth, pageHeight);

        // Decorative border
        this.addDecorativeBorder(doc, pageWidth, pageHeight, margin);

        // Header with logos
        await this.addHeader(doc, session, pageWidth, margin);

        // Certificate Title
        doc.fontSize(36)
           .font('Helvetica-Bold')
           .fillColor('#1a1a1a')
           .text('CERTIFICATE OF ACHIEVEMENT', margin, 120, {
               width: pageWidth - (margin * 2),
               align: 'center'
           });

        // Decorative line under title
        doc.moveTo(centerX - 120, 165)
           .lineTo(centerX + 120, 165)
           .lineWidth(2)
           .strokeColor('#3498db')
           .stroke();

        // "This is to certify that"
        doc.fontSize(12)
           .font('Helvetica')
           .fillColor('#666666')
           .text('This is to certify that', margin, 185, {
               width: pageWidth - (margin * 2),
               align: 'center'
           });

        // Student name
        const userName = this.formatUserName(session.user);
        doc.fontSize(28)
           .font('Helvetica-Bold')
           .fillColor('#000000')
           .text(userName.toUpperCase(), margin, 210, {
               width: pageWidth - (margin * 2),
               align: 'center'
           });

        // Decorative line under name
        doc.moveTo(centerX - 180, 248)
           .lineTo(centerX + 180, 248)
           .lineWidth(0.5)
           .strokeColor('#cccccc')
           .stroke();

        // Achievement text
        doc.fontSize(11)
           .font('Helvetica')
           .fillColor('#333333')
           .text('has successfully completed the Computer-Based Simulator Examination in', margin, 265, {
               width: pageWidth - (margin * 2),
               align: 'center'
           });

        // Sector name in styled box
        this.addSectorBox(doc, session.sector.name, pageWidth, margin);

        // Performance metrics
        this.addPerformanceMetrics(doc, session, result, metadata, pageWidth, margin);

        // QR Code and verification
        this.addQRCodeSection(doc, qrCodeDataUrl, session, pageWidth, pageHeight, margin);

        // Signature section
        this.addSignatureSection(doc, session, pageWidth, pageHeight, margin);

        // Footer
        this.addFooter(doc, pageWidth, pageHeight, margin);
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

    private addDecorativeBorder(doc: any, pageWidth: number, pageHeight: number, margin: number) {
        // Outer border
        doc.lineWidth(3);
        doc.roundedRect(margin - 30, margin - 30, pageWidth - (margin - 30) * 2, pageHeight - (margin - 30) * 2, 5)
           .stroke('#2c3e50');

        // Inner border
        doc.lineWidth(0.5);
        doc.roundedRect(margin - 25, margin - 25, pageWidth - (margin - 25) * 2, pageHeight - (margin - 25) * 2, 3)
           .stroke('#95a5a6');

        // Corner accents
        const cornerSize = 15;
        const corners = [
            { x: margin - 20, y: margin - 20 },
            { x: pageWidth - margin + 5, y: margin - 20 },
            { x: margin - 20, y: pageHeight - margin + 5 },
            { x: pageWidth - margin + 5, y: pageHeight - margin + 5 }
        ];

        corners.forEach(corner => {
            doc.save();
            doc.lineWidth(2);
            
            // Horizontal line
            doc.moveTo(corner.x, corner.y)
               .lineTo(corner.x + cornerSize, corner.y)
               .stroke('#3498db');
            
            // Vertical line
            doc.moveTo(corner.x, corner.y)
               .lineTo(corner.x, corner.y + cornerSize)
               .stroke('#3498db');
            
            doc.restore();
        });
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
        margin: number
    ) {
        const qrSize = 90;
        const qrX = pageWidth - margin - qrSize - 10;
        const qrY = pageHeight - margin - qrSize - 50;

        // QR Code background
        doc.roundedRect(qrX - 5, qrY - 5, qrSize + 10, qrSize + 10, 3)
           .fill('#ffffff')
           .stroke('#e0e0e0');

        // QR Code image
        const qrImage = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');
        doc.image(qrImage, qrX, qrY, {
            width: qrSize,
            height: qrSize
        });

        // Verification text
        doc.fontSize(7)
           .font('Helvetica')
           .fillColor('#7f8c8d')
           .text('Scan to verify', qrX - 5, qrY + qrSize + 8, {
               width: qrSize + 10,
               align: 'center'
           });

        // Certificate ID
        doc.fontSize(7)
           .font('Helvetica-Bold')
           .fillColor('#34495e')
           .text(`ID: ${session.id.substring(0, 12).toUpperCase()}`, qrX - 10, qrY + qrSize + 20, {
               width: qrSize + 20,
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

    private addFooter(doc: any, pageWidth: number, pageHeight: number, margin: number) {
        const footerY = pageHeight - margin + 10;

        doc.fontSize(7)
           .font('Helvetica')
           .fillColor('#999999')
           .text(
               'This certificate validates successful completion of the simulator examination on KrossCheck CBT Platform. Visit www.krosscheck.com to verify.',
               margin,
               footerY,
               {
                   width: pageWidth - (margin * 2),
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