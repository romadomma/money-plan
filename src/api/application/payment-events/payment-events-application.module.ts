import { Module } from '@nestjs/common';
import { PaymentEventsModule } from '@infrastructure/payment-events/payment-events.module.js';
import { PaymentEventsListService } from '@application/payment-events/services/payment-events-list.service.js';

@Module({
  imports: [PaymentEventsModule],
  providers: [PaymentEventsListService],
  exports: [PaymentEventsListService],
})
export class PaymentEventsApplicationModule {}