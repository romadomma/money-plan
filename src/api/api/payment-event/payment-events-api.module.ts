import { Module } from '@nestjs/common';
import { PaymentEventsModule } from '../../domains/payment-events/payment-events.module.js';
import { PaymentEventsController } from './payment-events.controller.js';

@Module({
  imports: [PaymentEventsModule],
  controllers: [PaymentEventsController],
})
export class PaymentEventsApiModule {}