// src/services/pdf-generator.service.ts
import { Injectable } from '@nestjs/common';
import PDFDocument = require('pdfkit');


type PDFKitDocument = PDFKit.PDFDocument; // if you have @types/pdfkit installed


@Injectable()
export class PdfGeneratorService {
  async generateBulkUploadGuide(): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 50, bottom: 50, left: 50, right: 50 },
          info: {
            Title: 'Bulk Question Upload Guide - KrossCheck',
            Author: 'KrossCheck Education Technology',
            Subject: 'Comprehensive guide for bulk question uploads',
            Keywords: 'bulk upload, questions, template, guide, KrossCheck',
          },
        });

        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // ===== COVER PAGE =====
        this.createCoverPage(doc);

        // ===== TABLE OF CONTENTS =====
        doc.addPage();
        this.createTableOfContents(doc);

        // ===== INTRODUCTION =====
        doc.addPage();
        this.createIntroduction(doc);

        // ===== FOLDER STRUCTURE =====
        doc.addPage();
        this.createFolderStructure(doc);

        // ===== CSV FORMAT GUIDE =====
        doc.addPage();
        this.createCsvFormatGuide(doc);

        // ===== EXCEL FORMAT GUIDE =====
        doc.addPage();
        this.createExcelFormatGuide(doc);

        // ===== MEDIA REQUIREMENTS =====
        doc.addPage();
        this.createMediaRequirements(doc);

        // ===== STEP-BY-STEP GUIDE =====
        doc.addPage();
        this.createStepByStepGuide(doc);

        // ===== TROUBLESHOOTING =====
        doc.addPage();
        this.createTroubleshooting(doc);

        // ===== CONTACT INFORMATION =====
        doc.addPage();
        this.createContactInfo(doc);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  // ================= COVER PAGE =================
  private createCoverPage(doc: PDFKitDocument) {
    doc.rect(0, 0, doc.page.width, doc.page.height).fill('#1a365d');
    doc.fillColor('#ffffff')
       .fontSize(24)
       .text('KROSSCHECK', 50, 100, { align: 'center' });

    doc.fontSize(36)
       .text('Bulk Question Upload', 50, 200, { align: 'center' })
       .text('Guide & Template', 50, 250, { align: 'center' });

    doc.fontSize(18)
       .text('Professional Template for Mass Question Creation', 50, 320, { align: 'center' });

    doc.fontSize(12)
       .text('Version 2.0 • September 2025', 50, doc.page.height - 100, { align: 'center' });
  }

  // ================= TABLE OF CONTENTS =================
  private createTableOfContents(doc: PDFKitDocument) {
    doc.fillColor('#000000')
       .fontSize(24)
       .text('Table of Contents', 50, 50);

    doc.moveDown(2);
    const contents = [
      '1. Introduction.......................................3',
      '2. Folder Structure...................................4',
      '3. CSV Format Guide...................................5',
      '4. Excel Format Guide.................................6',
      '5. Media Requirements.................................7',
      '6. Step-by-Step Instructions..........................8',
      '7. Troubleshooting....................................9',
      '8. Contact Information...............................10'
    ];

    doc.fontSize(12);
    contents.forEach((item, index) => {
      doc.text(item, 50, 120 + (index * 25));
    });
  }

  // ================= INTRODUCTION =================
  private createIntroduction(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('1. Introduction', 50, 50);

    doc.moveDown();
    doc.fillColor('#000000')
       .fontSize(11)
       .text('Welcome to KrossCheck\'s Bulk Question Upload System. This guide provides comprehensive instructions for uploading large sets of questions with media files efficiently. Our system supports multiple question types, various media formats, and flexible organization options.', {
         align: 'justify',
         lineGap: 5
       });

    doc.moveDown();
    doc.fillColor('#2d3748')
       .fontSize(14)
       .text('Key Features:');

    const features = [
      '• Support for multiple question types (Multiple Choice, True/False, etc.)',
      '• Embedded media files (images, audio, video)',
      '• CSV and Excel template formats',
      '• Batch processing with progress tracking',
      '• Duplicate detection and handling',
      '• Comprehensive error reporting'
    ];

    doc.fontSize(11).fillColor('#000000');
    features.forEach(feature => {
      doc.text(feature, 70, doc.y + 5);
      doc.moveDown(0.5);
    });
  }

  // ================= FOLDER STRUCTURE =================
  private createFolderStructure(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('2. Folder Structure', 50, 50);

    doc.moveDown();
    doc.fillColor('#000000')
       .fontSize(11)
       .text('Your ZIP file must follow this exact structure:', { lineGap: 5 });

    const structureY = doc.y + 20;
    doc.fillColor('#e2e8f0')
       .rect(50, structureY, 300, 200)
       .fill();

    doc.fillColor('#000000')
       .font('Helvetica-Bold')
       .text('📦 questions-bulk-upload.zip', 60, structureY + 15);

    doc.font('Helvetica')
       .text('├── 📄 questions.csv', 70, structureY + 40);
    doc.text('├── 📄 questions.xlsx', 70, structureY + 60);
    doc.text('├── 📄 README.txt', 70, structureY + 80);
    doc.text('└── 📁 media/', 70, structureY + 100);
    doc.text('    ├── 🖼️  image1.png', 90, structureY + 120);
    doc.text('    ├── 🖼️  image2.jpg', 90, structureY + 140);
    doc.text('    ├── 🔊 audio1.mp3', 90, structureY + 160);
    doc.text('    └── 📹 video1.mp4', 90, structureY + 180);
  }

  // ================= CSV FORMAT GUIDE =================
  private createCsvFormatGuide(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('3. CSV Format Guide', 50, 50);

    doc.moveDown();
    doc.fillColor('#000000')
       .fontSize(11)
       .text('The CSV template must include the following columns:');

    const columns = [
      'QuestionText',
      'QuestionImage',
      'Type',
      'OptionA',
      'OptionAImage',
      'OptionB',
      'OptionBImage',
      'OptionC',
      'OptionCImage',
      'OptionD',
      'OptionDImage',
      'CorrectAnswer',
      'Explanation',
      'Difficulty',
      'Tags'
    ];

    doc.moveDown();
    columns.forEach(col => {
      doc.text(`• ${col}`, 70, doc.y + 5);
      doc.moveDown(0.3);
    });
  }

  // ================= EXCEL FORMAT GUIDE =================
  private createExcelFormatGuide(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('4. Excel Format Guide', 50, 50);

    doc.moveDown();
    doc.fillColor('#000000')
       .fontSize(11)
       .text('The Excel (.xlsx) format contains the same columns as the CSV. Each row represents a question, with optional media references placed in the "media" folder.');
  }

  // ================= MEDIA REQUIREMENTS =================
  private createMediaRequirements(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('5. Media Requirements', 50, 50);

    doc.moveDown();
    const requirements = [
      '• Images: JPG, PNG (max 2MB each)',
      '• Audio: MP3, WAV (max 5MB each)',
      '• Video: MP4 (max 20MB each)',
      '• File names must match exactly as referenced in the CSV/Excel',
      '• Store all media files in the "media" folder'
    ];

    doc.fontSize(11).fillColor('#000000');
    requirements.forEach(r => {
      doc.text(r, 70, doc.y + 5);
      doc.moveDown(0.5);
    });
  }

  // ================= STEP-BY-STEP GUIDE =================
  private createStepByStepGuide(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('6. Step-by-Step Instructions', 50, 50);

    doc.moveDown();
    const steps = [
      '1. Download the provided CSV/Excel template.',
      '2. Fill in your questions, options, answers, and explanations.',
      '3. Place all referenced media files inside the "media" folder.',
      '4. Compress everything into a single ZIP file.',
      '5. Upload the ZIP file through the dashboard bulk upload option.',
      '6. Monitor the processing status and fix any reported errors.'
    ];

    doc.fontSize(11).fillColor('#000000');
    steps.forEach(s => {
      doc.text(s, 70, doc.y + 5);
      doc.moveDown(0.5);
    });
  }

  // ================= TROUBLESHOOTING =================
  private createTroubleshooting(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('7. Troubleshooting', 50, 50);

    doc.moveDown();
    const issues = [
      '❌ Missing media file → Ensure file exists in "media" folder.',
      '❌ Invalid column → Match exactly with template column names.',
      '❌ Wrong file format → Only CSV or Excel files are supported.',
      '❌ Large file size → Compress images or split uploads.'
    ];

    doc.fontSize(11).fillColor('#000000');
    issues.forEach(i => {
      doc.text(i, 70, doc.y + 5);
      doc.moveDown(0.5);
    });
  }

  // ================= CONTACT INFO =================
  private createContactInfo(doc: PDFKitDocument) {
    doc.fillColor('#1a365d')
       .fontSize(20)
       .text('8. Contact Information', 50, 50);

    doc.moveDown();
    doc.fillColor('#000000')
       .fontSize(11)
       .text('For technical support or questions about bulk uploads:', { lineGap: 5 });

    doc.moveDown();
    const contacts = [
      '📧 Email: support@krosscheck.com',
      '🌐 Website: www.krosscheck.com',
      '📞 Phone: +1-555-0123',
      '💬 Live Chat: Available on dashboard'
    ];

    doc.fontSize(11).fillColor('#000000');
    contacts.forEach(c => {
      doc.text(c, 70, doc.y + 5);
      doc.moveDown(0.5);
    });

    doc.moveDown(2);
    doc.fillColor('#718096')
       .fontSize(10)
       .text('© 2025 KrossCheck Education Technology. All rights reserved.', { align: 'center' });
  }
}
