import { Module } from '@nestjs/common';
import { PaymentEventsModule } from '@infrastructure/payment-events/payment-events.module.js';
import { GetPaymentEventsListUseCase } from './use-cases/get-payment-events-list.use-case.js';

@Module({
  imports: [PaymentEventsModule],
  providers: [GetPaymentEventsListUseCase],
  exports: [GetPaymentEventsListUseCase],
})
export class PaymentEventsApplicationModule {}