import { Module } from '@nestjs/common';
import { PaymentEventsApplicationModule } from '@application/payment-events/payment-events-application.module.js';
import { GetPeriodBalanceUseCase } from '@application/balance/use-cases/get-period-balance.use-case.js';

@Module({
  imports: [PaymentEventsApplicationModule],
  providers: [GetPeriodBalanceUseCase],
  exports: [GetPeriodBalanceUseCase],
})
export class BalanceApplicationModule {}