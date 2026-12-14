import { z } from 'zod';

export const getPeriodBalanceQuerySchema = z.object({
  from: z.coerce.date().nonoptional(),
  to: z.coerce.date().nonoptional(),
});

export type GetPeriodBalanceQueryDto = z.infer<typeof getPeriodBalanceQuerySchema>;
