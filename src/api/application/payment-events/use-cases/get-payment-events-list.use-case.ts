import { UseCase } from '@api/types/use-case.js';
import { parseIsoDateString, toIsoDateString } from '@api/utils/dates.js';
import { Injectable } from '@nestjs/common';
import { PaymentEventEntity } from '@infrastructure/payment-events/payment-event.entity.js';
import { PaymentEventsRepository } from '@infrastructure/payment-events/payment-events.repository.js';
import {
  addDays,
  eachMonthOfInterval,
  getDaysInMonth,
  isFriday,
  isSaturday,
  isSunday,
  isWeekend,
  setDate,
  startOfDay,
  startOfMonth,
  subDays,
} from 'date-fns';

export type GetPaymentEventsListParams = {
  from?: Date;
  to?: Date;
};

function weekendShiftDays(day: Date): number {
  day = startOfDay(day);
  if (isFriday(day)) {
    return 2;
  }
  if (isSaturday(day)) {
    return 1;
  }
  if (isSunday(day)) {
    return 0;
  }
  return 0;
}

function expandPeriodicOccurrences(
  template: PaymentEventEntity,
  from: Date,
  to: Date,
): PaymentEventEntity[] {
  const templateStart = parseIsoDateString(template.date);
  const dayOfMonth = templateStart.getDate();
  const rangeStart = startOfDay(from);
  const rangeEnd = startOfDay(to);
  const occurrences: PaymentEventEntity[] = [];

  for (const month of eachMonthOfInterval({
    start: startOfMonth(rangeStart),
    end: rangeEnd,
  })) {
    const occurrence = setDate(month, Math.min(dayOfMonth, getDaysInMonth(month)));

    if (occurrence >= templateStart && occurrence >= rangeStart && occurrence <= rangeEnd) {
      occurrences.push({
        ...template,
        date: toIsoDateString(occurrence),
      });
    }
  }

  return occurrences;
}

function applyMoveToWorkday(event: PaymentEventEntity): PaymentEventEntity {
  if (!event.moveToWorkday) {
    return event;
  }

  let occurrence = parseIsoDateString(event.date);
  if (!isWeekend(occurrence)) {
    return event;
  }

  while (isWeekend(occurrence)) {
    occurrence = subDays(occurrence, 1);
  }

  return {
    ...event,
    date: toIsoDateString(occurrence),
  };
}

function isInPeriod(
  date: string,
  from: Date | undefined,
  to: Date | undefined,
): boolean {
  if (from && date < toIsoDateString(from)) {
    return false;
  }
  if (to && date > toIsoDateString(to)) {
    return false;
  }
  return true;
}

@Injectable()
export class GetPaymentEventsListUseCase
  implements UseCase<GetPaymentEventsListParams, PaymentEventEntity[]>
{
  constructor(private readonly repository: PaymentEventsRepository) {}

  public execute({
    from,
    to,
  }: GetPaymentEventsListParams): PaymentEventEntity[] {
    // 1. Если конец периода — пятница, суббота или воскресенье, расширяем окно
    //    выборки до конца ближайших выходных (weekendShift).
    const shiftDays = to ? weekendShiftDays(to) : 0;
    const extendedTo = to ? addDays(to, shiftDays) : undefined;

    // 2. Разовые события за [from, extendedTo].
    const nonPeriodicEvents = this.repository.getList({
      from,
      to: extendedTo,
      isPeriodic: false,
    });

    // 3. Шаблоны периодических событий, у которых дата не позже extendedTo.
    const periodicTemplates = this.repository.getList({
      to: extendedTo,
      isPeriodic: true,
    });

    const expansionTo = startOfDay(extendedTo ?? to ?? from ?? new Date());
    const expansionFrom = startOfDay(
      from ?? startOfMonth(expansionTo),
    );

    // 4. Из шаблонов строим вхождения на каждый месяц внутри периода расширения.
    const periodicOccurrences = periodicTemplates.flatMap((template) =>
      expandPeriodicOccurrences(template, expansionFrom, expansionTo),
    );

    // 5. Объединяем разовые и сгенерированные периодические.
    const merged = [...nonPeriodicEvents, ...periodicOccurrences];

    // 6. События с moveToWorkday на выходных переносим на ближайший рабочий день назад.
    const withWorkdayShift = merged.map(applyMoveToWorkday);

    // 7. Оставляем только те, чья итоговая дата попадает в исходный [from, to].
    return withWorkdayShift.filter((event) =>
      isInPeriod(event.date, from, to),
    );
  }
}