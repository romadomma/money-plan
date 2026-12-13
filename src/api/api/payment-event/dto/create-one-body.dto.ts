import { z } from 'zod';

export const createOneBodySchema = z.object({
  date: z.iso.date(),
  name: z.string().min(1),
  amount: z.number().optional(),
  isPeriodic: z.boolean().optional(),
  moveToWorkday: z.boolean().optional(),
  description: z.string().nullable().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export type CreateOneBodyDto = z.infer<typeof createOneBodySchema>;
