import { Test } from '@nestjs/testing';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { migrate } from 'drizzle-orm/node-sqlite/migrator';
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite';
import { PaymentEventsModule } from './payment-events.module.js';
import { PaymentEventsRepository } from './payment-events.repository.js';

describe('PaymentEventsRepository', () => {
  let repository: PaymentEventsRepository;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        DrizzleModule.forRoot({
          drizzle,
          connection: ':memory:',
        }),
        PaymentEventsModule,
      ],
    }).compile();

    migrate(moduleRef.get<NodeSQLiteDatabase>(getDrizzleToken()), {
      migrationsFolder: 'drizzle',
    });
    repository = moduleRef.get(PaymentEventsRepository);
  });

  it('creates, reads, lists by date and updates a payment event', () => {
    const created = repository.createOne({
      date: '2026-12-12',
      name: 'rent',
      amount: 1200,
      isPeriodic: true,
    });

    expect(created.id).toBe(1);
    expect(created.date).toBe('2026-12-12');
    expect(created.name).toBe('rent');
    expect(created.amount).toBe(1200);
    expect(created.isPeriodic).toBe(true);
    expect(created.moveToWorkday).toBe(false);
    expect(created.description).toBeNull();
    expect(created.meta).toEqual({});
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(created.updatedAt).toBeInstanceOf(Date);

    expect(repository.getOne(created.id)).toEqual(created);

    const listed = repository.getList({
      from: new Date(2026, 11, 12),
      to: new Date(2026, 11, 12),
    });
    expect(listed).toEqual([created]);
    expect(
      repository.getList({
        from: new Date(2026, 11, 13),
      }),
    ).toEqual([]);

    const updated = repository.updateOne(created.id, { name: 'rent updated' });
    expect(updated?.name).toBe('rent updated');
    expect(updated?.date).toBe('2026-12-12');

    const withDateChange = repository.updateOne(created.id, {
      name: 'rent',
      date: '2026-12-20',
    });
    expect(withDateChange?.date).toBe('2026-12-12');
    expect(updated?.updatedAt.getTime()).toBeGreaterThanOrEqual(
      created.updatedAt.getTime(),
    );

    expect(repository.deleteOne(created.id).id).toBe(created.id);
    expect(repository.getOne(created.id)).toBeUndefined();
  });
});
