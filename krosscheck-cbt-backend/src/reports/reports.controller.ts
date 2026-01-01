import { Controller, Get, Param, UseGuards, Res } from '@nestjs/common'
import { ReportsService } from './reports.service'
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard'
import { Response } from 'express'
import * as fs from 'fs'

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('transaction/:id')
  async transactionPdf(@Param('id') transactionId: string, @Res() res: Response) {
    const pdfPath = await this.reportsService.generateTransactionReceipt(transactionId)
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `inline; filename=${transactionId}.pdf`)
    fs.createReadStream(pdfPath).pipe(res)
  }
}
