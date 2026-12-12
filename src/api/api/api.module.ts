import { Module } from '@nestjs/common';
import { PaymentEventsApiModule } from './payment-event/payment-events-api.module.js';

@Module({
  imports: [PaymentEventsApiModule],
})
export class ApiModule {}