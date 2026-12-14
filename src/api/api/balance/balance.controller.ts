import { Controller, Get, Query } from '@nestjs/common';
import {
  type GetPeriodBalanceQueryDto,
  getPeriodBalanceQuerySchema,
} from '@api/balance/dto/index.js';
import {
  GetPeriodBalanceUseCase,
  type PeriodBalanceInfo,
} from '@application/balance/use-cases/get-period-balance.use-case.js';

@Controller('balance')
export class BalanceController {
  constructor(
    private readonly getPeriodBalance: GetPeriodBalanceUseCase,
  ) {
  }

  @Get('details')
  public getBalance(
    @Query({ schema: getPeriodBalanceQuerySchema }) period: GetPeriodBalanceQueryDto
  ): PeriodBalanceInfo {
    return this.getPeriodBalance.execute(period);
  }
}