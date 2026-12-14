import { Module } from '@nestjs/common';
import { BalanceController } from '@api/balance/balance.controller.js';
import { BalanceApplicationModule } from '@application/balance/balance-application.module.js';

@Module({
  imports: [BalanceApplicationModule],
  controllers: [BalanceController],
})
export class BalanceApiModule {}