import { Injectable } from '@nestjs/common';
import { WalletService } from '../wallet/wallet.service';
import * as fs from 'fs';
import * as path from 'path';
import * as handlebars from 'handlebars';
import * as puppeteer from 'puppeteer';

@Injectable()
export class ReportsService {
  constructor(private wallet: WalletService) {}

  async generateTransactionReceipt(transactionId: string) {
    const tx = await this.wallet.getTransactionById(transactionId);
    if (!tx) throw new Error('Transaction not found');

    // Load template
    const templatePath = path.join(__dirname, 'templates', 'transaction.hbs');
    const templateHtml = fs.readFileSync(templatePath, 'utf8');
    const template = handlebars.compile(templateHtml);

    // Fill template
    const html = template({
      txId: tx.reference,
      user: tx.wallet.user,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      status: tx.status,
      balanceBefore: tx.balanceBefore,
      balanceAfter: tx.balanceAfter,
      date: tx.createdAt.toISOString(),
    });

    // Launch headless Chrome
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();

    // Load HTML into the page
    await page.setContent(html, { waitUntil: 'networkidle0' });

    // Ensure receipts folder exists
    const receiptsDir = path.join(__dirname, '..', '..', 'receipts');
    if (!fs.existsSync(receiptsDir)) {
      fs.mkdirSync(receiptsDir);
    }

    const pdfPath = path.join(receiptsDir, `${tx.reference}.pdf`);

    // Generate PDF
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        bottom: '20mm',
        left: '10mm',
        right: '10mm',
      },
    });

    await browser.close();

    return pdfPath;
  }
}
