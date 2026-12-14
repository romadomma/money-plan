import { Module } from '@nestjs/common';
import { PaymentEventsApplicationModule } from '@application/payment-events/payment-events-application.module.js';
import { PaymentEventsModule } from '@infrastructure/payment-events/payment-events.module.js';
import { PaymentEventsController } from './payment-events.controller.js';

@Module({
  imports: [PaymentEventsModule, PaymentEventsApplicationModule],
  controllers: [PaymentEventsController],
})
export class PaymentEventsApiModule {}