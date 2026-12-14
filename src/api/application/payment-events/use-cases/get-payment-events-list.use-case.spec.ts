import { Test } from '@nestjs/testing';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { migrate } from 'drizzle-orm/node-sqlite/migrator';
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite';
import { PaymentEventsModule } from '@infrastructure/payment-events/payment-events.module.js';
import { PaymentEventsRepository } from '@infrastructure/payment-events/payment-events.repository.js';
import { GetPaymentEventsListUseCase } from './get-payment-events-list.use-case.js';

describe('GetPaymentEventsListUseCase', () => {
  let useCase: GetPaymentEventsListUseCase;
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
      providers: [GetPaymentEventsListUseCase],
    }).compile();

    migrate(moduleRef.get<NodeSQLiteDatabase>(getDrizzleToken()), {
      migrationsFolder: 'drizzle',
    });

    useCase = moduleRef.get(GetPaymentEventsListUseCase);
    repository = moduleRef.get(PaymentEventsRepository);
  });

  it('returns a one-off event inside the requested period', () => {
    const created = repository.createOne({
      date: '2026-03-10',
      name: 'lunch',
      amount: -500,
      isPeriodic: false,
    });

    const result = useCase.execute({
      from: new Date(2026, 2, 1),
      to: new Date(2026, 2, 31),
    });

    expect(result).toEqual([created]);
  });

  it('expands periodic templates for each month in the period', () => {
    repository.createOne({
      date: '2026-01-15',
      name: 'rent',
      amount: -1200,
      isPeriodic: true,
    });

    const result = useCase.execute({
      from: new Date(2026, 2, 1),
      to: new Date(2026, 3, 30),
    });

    expect(result.map((event) => event.date).sort()).toEqual([
      '2026-03-15',
      '2026-04-15',
    ]);
  });

  it('extends the fetch window through the weekend when the period ends on Friday', () => {
    repository.createOne({
      date: '2026-03-14',
      name: 'weekend spend',
      amount: -100,
      isPeriodic: false,
      moveToWorkday: true,
    });

    const result = useCase.execute({
      from: new Date(2026, 2, 1),
      to: new Date(2026, 2, 13),
    });

    expect(result.map((event) => event.date)).toEqual(['2026-03-13']);
  });

  it('moves weekend periodic events to the preceding workday when enabled', () => {
    repository.createOne({
      date: '2026-01-10',
      name: 'salary',
      amount: 100_000,
      isPeriodic: true,
      moveToWorkday: true,
    });

    const result = useCase.execute({
      from: new Date(2026, 4, 1),
      to: new Date(2026, 4, 31),
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.date).toBe('2026-05-08');
  });

  it('drops moved events that fall before the period start', () => {
    repository.createOne({
      date: '2026-01-03',
      name: 'fee',
      amount: -50,
      isPeriodic: true,
      moveToWorkday: true,
    });

    const result = useCase.execute({
      from: new Date(2026, 4, 2),
      to: new Date(2026, 4, 10),
    });

    expect(result).toEqual([]);
  });
});