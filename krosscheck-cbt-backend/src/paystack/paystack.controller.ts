import {
  Controller,
  Post,
  Req,
  Res,
  Headers,
  HttpCode,
} from '@nestjs/common'
import { Request, Response } from 'express'
import * as crypto from 'crypto'
import { WalletService } from '../wallet/wallet.service'
import { Prisma, TransactionCategory } from '@prisma/client'

@Controller('webhooks/paystack')
export class PaystackWebhookController {
  constructor(private walletService: WalletService) {}

  @Post()
  @HttpCode(200)
  async handleWebhook(
    @Req() req: Request,
    @Res() res: Response,
    @Headers('x-paystack-signature') signature: string,
  ) {
    const secret = process.env.PAYSTACK_SECRET_KEY

    if (!secret) {
      return res.status(500).send('Missing Paystack secret key')
    }

    const hash = crypto
      .createHmac('sha512', secret)
      .update(JSON.stringify(req.body))
      .digest('hex')

    // ❌ Reject fake requests
    if (hash !== signature) {
      return res.status(401).send('Invalid signature')
    }

    const event = req.body

    // ✅ Only handle successful charges
    if (event.event === 'charge.success') {
      const data = event.data

      const reference = data.reference
      const amount = data.amount / 100 // kobo → naira
      const userId = data.metadata?.userId

      if (!userId) return res.send('No user attached')

      try {
        await this.walletService.credit({
          userId,
          amount,
          reference,
          category: TransactionCategory.WALLET_FUNDING,
          narration: 'Wallet funding via Paystack',
          meta: data,
        })
      } catch (err) {
        // 🔁 Duplicate reference or already credited
        return res.send('Already processed')
      }
    }

    return res.send('OK')
  }
}
