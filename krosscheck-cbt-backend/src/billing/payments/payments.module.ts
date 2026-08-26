import { Module } from '@nestjs/common';
import { PaystackService } from './paystack.service';
import { PaymentsController } from './payments.controller'; // 👈 Import the controller
import { PaymentsService } from './payments.service';       // 👈 Also import the service
import { ReferralModule } from 'src/referral/referral.module';


@Module({
  imports: [ReferralModule],
  controllers: [PaymentsController], // 👈 Register the controller
  providers: [PaystackService, PaymentsService], // 👈 Register the service
  exports: [PaystackService, PaymentsService],
})
export class PaymentsModule {}
