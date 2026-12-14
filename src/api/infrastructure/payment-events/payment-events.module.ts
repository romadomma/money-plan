import { Module } from '@nestjs/common';
import { PaymentEventsRepository } from './payment-events.repository.js';

@Module({
  providers: [PaymentEventsRepository],
  exports: [PaymentEventsRepository],
})
export class PaymentEventsModule {}
