import { Module } from '@nestjs/common';
import { PaystackService } from './paystack.service';
import { PaymentsController } from './payments.controller'; // 👈 Import the controller
import { PaymentsService } from './payments.service';       // 👈 Also import the service

@Module({
  controllers: [PaymentsController], // 👈 Register the controller
  providers: [PaystackService, PaymentsService], // 👈 Register the service
  exports: [PaystackService, PaymentsService],
})
export class PaymentsModule {}
