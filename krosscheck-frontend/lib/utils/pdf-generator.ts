// src/lib/utils/pdf-generator.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PinData {
  pin: string;
  serial?: string;
  index: number;
}

interface ReceiptData {
  reference: string;
  serviceName: string;
  variationName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  pins: PinData[];
  customerName?: string;
  phone?: string;
  email?: string;
  profileCode?: string;
  createdAt?: string;
}

export const generateReceiptPDF = (data: ReceiptData): void => {
  // Create new PDF document
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  // Colors
  const primaryColor: [number, number, number] = [26, 86, 219]; // #1a56db
  const successColor: [number, number, number] = [5, 150, 105]; // #059669
  const textColor: [number, number, number] = [31, 41, 55]; // #1f2937
  const grayColor: [number, number, number] = [107, 114, 128]; // #6b7280

  // ========================================
  // HEADER - KrossCheck Branding
  // ========================================
  
  // Logo/Brand Name
  doc.setFontSize(32);
  doc.setTextColor(...primaryColor);
  doc.setFont('helvetica', 'bold');
  doc.text('KrossCheck', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 8;

  // Tagline
  doc.setFontSize(10);
  doc.setTextColor(...grayColor);
  doc.setFont('helvetica', 'normal');
  doc.text('Educational Services Platform', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 12;

  // Success Badge
  doc.setFontSize(14);
  doc.setTextColor(...successColor);
  doc.setFont('helvetica', 'bold');
  doc.text('✓ PURCHASE SUCCESSFUL', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  // Horizontal line
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // ========================================
  // RECEIPT TITLE
  // ========================================
  
  doc.setFontSize(24);
  doc.setTextColor(...primaryColor);
  doc.setFont('helvetica', 'bold');
  doc.text('PURCHASE RECEIPT', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;

  // ========================================
  // TRANSACTION INFO
  // ========================================
  
  const formatDate = (dateString?: string): string => {
    if (!dateString) return new Date().toLocaleString();
    try {
      return new Date(dateString).toLocaleString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return dateString;
    }
  };

  autoTable(doc, {
    startY: yPosition,
    head: [],
    body: [
      ['Reference:', data.reference],
      ['Date:', formatDate(data.createdAt)],
      ['Status:', 'COMPLETED'],
    ],
    theme: 'plain',
    styles: {
      fontSize: 10,
      cellPadding: 3,
    },
    columnStyles: {
      0: { 
        fontStyle: 'bold', 
        textColor: grayColor,
        cellWidth: 40,
      },
      1: { 
        textColor: textColor,
      },
    },
    didParseCell: (data) => {
      if (data.row.index === 2 && data.column.index === 1) {
        data.cell.styles.textColor = successColor;
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 12;

  // ========================================
  // SERVICE DETAILS
  // ========================================
  
  doc.setFontSize(14);
  doc.setTextColor(...textColor);
  doc.setFont('helvetica', 'bold');
  doc.text('SERVICE DETAILS', margin, yPosition);
  yPosition += 2;

  // Line under heading
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 8;

  autoTable(doc, {
    startY: yPosition,
    head: [],
    body: [
      ['Service:', data.serviceName],
      ['Option:', data.variationName],
      ['Quantity:', `${data.quantity} PIN${data.quantity > 1 ? 's' : ''}`],
      ['Unit Price:', `₦${data.unitPrice.toLocaleString()}`],
    ],
    theme: 'plain',
    styles: {
      fontSize: 10,
      cellPadding: 3,
    },
    columnStyles: {
      0: { 
        fontStyle: 'bold', 
        textColor: grayColor,
        cellWidth: 40,
      },
      1: { 
        textColor: textColor,
      },
    },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 8;

  // Total Paid Box
  doc.setFillColor(243, 244, 246);
  doc.setDrawColor(...primaryColor);
  doc.setLineWidth(1);
  const boxHeight = 12;
  doc.rect(margin, yPosition, pageWidth - 2 * margin, boxHeight, 'FD');

  doc.setFontSize(14);
  doc.setTextColor(...textColor);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL PAID:', margin + 5, yPosition + 8);

  doc.setTextColor(...primaryColor);
  doc.text(
    `₦${data.totalPrice.toLocaleString()}`,
    pageWidth - margin - 5,
    yPosition + 8,
    { align: 'right' }
  );

  yPosition += boxHeight + 12;

  // ========================================
  // PIN DETAILS
  // ========================================
  
  doc.setFontSize(14);
  doc.setTextColor(...textColor);
  doc.setFont('helvetica', 'bold');
  doc.text('YOUR PIN DETAILS', margin, yPosition);
  yPosition += 2;

  doc.setDrawColor(229, 231, 235);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 8;

  // Display each PIN
  data.pins.forEach((pinData, index) => {
    // PIN Box
    const pinBoxHeight = pinData.serial ? 20 : 12;
    
    // Check if we need a new page
    if (yPosition + pinBoxHeight > pageHeight - margin) {
      doc.addPage();
      yPosition = margin;
    }

    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(0.8);
    doc.rect(margin, yPosition, pageWidth - 2 * margin, pinBoxHeight, 'FD');

    let pinYPosition = yPosition + 5;

    // PIN label for multiple PINs
    if (data.pins.length > 1) {
      doc.setFontSize(9);
      doc.setTextColor(...grayColor);
      doc.setFont('helvetica', 'normal');
      doc.text(`PIN ${index + 1} of ${data.pins.length}`, margin + 5, pinYPosition);
      pinYPosition += 5;
    }

    // PIN value
    doc.setFontSize(11);
    doc.setTextColor(...textColor);
    doc.setFont('courier', 'bold');
    doc.text(`PIN: ${pinData.pin}`, margin + 5, pinYPosition);
    pinYPosition += 6;

    // Serial number if present
    if (pinData.serial) {
      doc.text(`Serial: ${pinData.serial}`, margin + 5, pinYPosition);
    }

    yPosition += pinBoxHeight + 5;
  });

  yPosition += 5;

  // Important Notice
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.5);
  const noticeHeight = 18;
  doc.rect(margin, yPosition, pageWidth - 2 * margin, noticeHeight, 'FD');

  doc.setFontSize(9);
  doc.setTextColor(146, 64, 14);
  doc.setFont('helvetica', 'bold');
  doc.text('⚠ IMPORTANT:', margin + 5, yPosition + 6);

  doc.setFont('helvetica', 'normal');
  const noticeText = [
    'Keep your PIN(s) secure and do not share. Each PIN can only be used once.',
    'A backup has been sent to your email/phone if provided.',
  ];
  
  doc.text(noticeText[0], margin + 5, yPosition + 11);
  doc.text(noticeText[1], margin + 5, yPosition + 15);

  yPosition += noticeHeight + 12;

  // ========================================
  // CUSTOMER INFORMATION
  // ========================================
  
  if (data.customerName || data.phone || data.email || data.profileCode) {
    // Check if we need a new page
    if (yPosition + 40 > pageHeight - margin) {
      doc.addPage();
      yPosition = margin;
    }

    doc.setFontSize(14);
    doc.setTextColor(...textColor);
    doc.setFont('helvetica', 'bold');
    doc.text('CUSTOMER INFORMATION', margin, yPosition);
    yPosition += 2;

    doc.setDrawColor(229, 231, 235);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;

    const customerData: string[][] = [];
    if (data.customerName) customerData.push(['Name:', data.customerName]);
    if (data.phone) customerData.push(['Phone:', data.phone]);
    if (data.email) customerData.push(['Email:', data.email]);
    if (data.profileCode) customerData.push(['JAMB Profile Code:', data.profileCode]);

    autoTable(doc, {
      startY: yPosition,
      head: [],
      body: customerData,
      theme: 'plain',
      styles: {
        fontSize: 10,
        cellPadding: 3,
      },
      columnStyles: {
        0: { 
          fontStyle: 'bold', 
          textColor: grayColor,
          cellWidth: 50,
        },
        1: { 
          textColor: textColor,
        },
      },
    });

    yPosition = (doc as any).lastAutoTable.finalY + 12;
  }

  // ========================================
  // FOOTER
  // ========================================
  
  // Move to bottom of page for footer
  yPosition = pageHeight - margin - 15;

  doc.setDrawColor(229, 231, 235);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 6;

  doc.setFontSize(9);
  doc.setTextColor(...grayColor);
  doc.setFont('helvetica', 'normal');
  const footerText = 'Thank you for choosing KrossCheck! For support, contact us at support@krosscheck.com';
  doc.text(footerText, pageWidth / 2, yPosition, { align: 'center' });

  // ========================================
  // SAVE PDF
  // ========================================
  
  doc.save(`KrossCheck-Receipt-${data.reference}.pdf`);
};