import { Test } from '@nestjs/testing';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { migrate } from 'drizzle-orm/node-sqlite/migrator';
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite';
import { PaymentEventsModule } from '@infrastructure/payment-events/payment-events.module.js';
import { PaymentEventsRepository } from '@infrastructure/payment-events/payment-events.repository.js';
import { PaymentEventsListService } from '@application/payment-events/services/payment-events-list.service.js';
import { GetPeriodBalanceUseCase } from './get-period-balance.use-case.js';

describe('GetPeriodBalanceUseCase', () => {
  let useCase: GetPeriodBalanceUseCase;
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
      providers: [PaymentEventsListService, GetPeriodBalanceUseCase],
    }).compile();

    migrate(moduleRef.get<NodeSQLiteDatabase>(getDrizzleToken()), {
      migrationsFolder: 'drizzle',
    });

    useCase = moduleRef.get(GetPeriodBalanceUseCase);
    repository = moduleRef.get(PaymentEventsRepository);
  });

  it('sums revenues and expenses inside the requested period', () => {
    repository.createOne({
      date: '2026-03-05',
      name: 'salary',
      amount: 10_000,
      isPeriodic: false,
    });
    repository.createOne({
      date: '2026-03-10',
      name: 'rent',
      amount: -3_000,
      isPeriodic: false,
    });
    repository.createOne({
      date: '2026-04-01',
      name: 'later',
      amount: 500,
      isPeriodic: false,
    });

    const result = useCase.execute({
      from: new Date(2026, 2, 1),
      to: new Date(2026, 2, 31),
    });

    expect(result.revenues).toBe(10_000);
    expect(result.expenses).toBe(-3_000);
  });

  it('builds cumulative balance by day from the first event', () => {
    repository.createOne({
      date: '2026-03-05',
      name: 'salary',
      amount: 1_000,
      isPeriodic: false,
    });
    repository.createOne({
      date: '2026-03-07',
      name: 'rent',
      amount: -400,
      isPeriodic: false,
    });

    const result = useCase.execute({
      from: new Date(2026, 2, 5),
      to: new Date(2026, 2, 8),
    });

    expect(result.byDays).toEqual([
      { date: '2026-03-05', balance: 1_000 },
      { date: '2026-03-06', balance: 1_000 },
      { date: '2026-03-07', balance: 600 },
      { date: '2026-03-08', balance: 600 },
    ]);
  });

  it('includes events before the period start in the running balance', () => {
    repository.createOne({
      date: '2026-02-28',
      name: 'opening',
      amount: 200,
      isPeriodic: false,
    });
    repository.createOne({
      date: '2026-03-02',
      name: 'spend',
      amount: -50,
      isPeriodic: false,
    });

    const result = useCase.execute({
      from: new Date(2026, 2, 1),
      to: new Date(2026, 2, 2),
    });

    expect(result.byDays).toEqual([
      { date: '2026-03-01', balance: 200 },
      { date: '2026-03-02', balance: 150 },
    ]);
  });
});