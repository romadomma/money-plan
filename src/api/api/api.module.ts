import { Module } from '@nestjs/common';
import { PaymentEventsApiModule } from './payment-event/payment-events-api.module.js';
import { BalanceApiModule } from './balance/balance-api.module.js';

@Module({
  imports: [
    PaymentEventsApiModule,
    BalanceApiModule,
  ],
})
export class ApiModule {}