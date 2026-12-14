import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, gte, lte, type SQL } from 'drizzle-orm';
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite';
import { toIsoDateString } from '../../common/utils/dates.js';
import {
  paymentEvents,
  type NewPaymentEvent,
  type PaymentEventEntity,
} from './payment-event.entity.js';

export type PaymentEventListQuery = {
  from?: Date;
  to?: Date;
  isPeriodic?: boolean;
};

@Injectable()
export class PaymentEventsRepository {
  constructor(@InjectDrizzle() private readonly db: NodeSQLiteDatabase) {}

  public getList({
    from,
    to,
    isPeriodic,
  }: PaymentEventListQuery): PaymentEventEntity[] {
    const filters: SQL[] = [];

    if (from) {
      filters.push(gte(paymentEvents.date, toIsoDateString(from)));
    }

    if (to) {
      filters.push(lte(paymentEvents.date, toIsoDateString(to)));
    }

    if (typeof isPeriodic === 'boolean') {
      filters.push(eq(paymentEvents.isPeriodic, isPeriodic));
    }

    const query = this.db
      .select()
      .from(paymentEvents)
      .orderBy(desc(paymentEvents.createdAt), desc(paymentEvents.id));

    if (filters.length === 0) {
      return query.all();
    }

    return query.where(and(...filters)).all();
  }

  public getOne(id: number): PaymentEventEntity | undefined {
    return this.db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.id, id))
      .get();
  }

  public createOne(data: NewPaymentEvent): PaymentEventEntity {
    const row = this.db.insert(paymentEvents).values(data).returning().get();
    if (!row) {
      throw new InternalServerErrorException(
        'Не удалось создать платежное событие.',
      );
    }
    return row;
  }

  public updateOne(
    id: number,
    data: Partial<NewPaymentEvent>,
  ): PaymentEventEntity | undefined {
    const { date: _date, ...patch } = data;

    return this.db
      .update(paymentEvents)
      .set(patch)
      .where(eq(paymentEvents.id, id))
      .returning()
      .get();
  }

  public deleteOne(id: number): PaymentEventEntity {
    const row = this.db
      .delete(paymentEvents)
      .where(eq(paymentEvents.id, id))
      .returning()
      .get();
    if (!row) {
      throw new NotFoundException('Платежное событие не найдено.');
    }
    return row;
  }
}
