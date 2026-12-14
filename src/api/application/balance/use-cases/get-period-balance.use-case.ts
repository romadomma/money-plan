import { UseCase } from '@api/types/use-case.js';
import { Period } from '@api/types/period.js';
import { toIsoDateString } from '@api/utils/dates.js';
import { Injectable } from '@nestjs/common';
import { PaymentEventsListService } from '@application/payment-events/services/index.js';
import { PaymentEventEntity } from '@infrastructure/payment-events/payment-event.entity.js';
import { eachDayOfInterval, startOfDay } from 'date-fns';

export type PeriodBalanceInfo = {
  revenues: number;
  expenses: number;
  byDays: BalanceInfo[];
};

export type BalanceInfo = {
  date: string;
  balance: number;
};

function isDateInPeriod(date: string, from: Date, to: Date): boolean {
  const fromStr = toIsoDateString(from);
  const toStr = toIsoDateString(to);
  return date >= fromStr && date <= toStr;
}

@Injectable()
export class GetPeriodBalanceUseCase implements UseCase {
  constructor(private readonly paymentEventsList: PaymentEventsListService) {}

  public execute(params: Period): PeriodBalanceInfo {
    const paymentEvents = this.paymentEventsList.getList({
      from: new Date(1900, 0, 1),
      to: params.to,
    });

    return {
      ...this.calculateAmounts(params, paymentEvents),
      byDays: this.calculateByDays(params, paymentEvents),
    };
  }

  private calculateAmounts(
    { from, to }: Period,
    paymentEvents: PaymentEventEntity[],
  ): Pick<PeriodBalanceInfo, 'expenses' | 'revenues'> {
    let revenues = 0;
    let expenses = 0;

    for (const event of paymentEvents) {
      if (!isDateInPeriod(event.date, from, to)) {
        continue;
      }
      if (event.amount > 0) {
        revenues += event.amount;
      } else if (event.amount < 0) {
        expenses += event.amount;
      }
    }

    return { revenues, expenses };
  }

  private calculateByDays(
    { from, to }: Period,
    paymentEvents: PaymentEventEntity[],
  ): BalanceInfo[] {
    const amountsByDate = new Map<string, number>();

    for (const event of paymentEvents) {
      amountsByDate.set(
        event.date,
        (amountsByDate.get(event.date) ?? 0) + event.amount,
      );
    }

    const sortedDates = [...amountsByDate.keys()].sort();
    const periodEnd = toIsoDateString(to);
    let dateIndex = 0;
    let balance = 0;

    return eachDayOfInterval({
      start: startOfDay(from),
      end: startOfDay(to),
    }).map((day) => {
      const dayStr = toIsoDateString(day);
      while (
        dateIndex < sortedDates.length &&
        sortedDates[dateIndex] <= dayStr &&
        sortedDates[dateIndex] <= periodEnd
      ) {
        balance += amountsByDate.get(sortedDates[dateIndex]) ?? 0;
        dateIndex += 1;
      }
      return { date: dayStr, balance };
    });
  }
}