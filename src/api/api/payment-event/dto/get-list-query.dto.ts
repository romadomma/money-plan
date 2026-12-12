import { z } from 'zod';

export const getListQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type GetListQueryDto = z.infer<typeof getListQuerySchema>;
