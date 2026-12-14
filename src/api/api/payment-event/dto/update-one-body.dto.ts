import { z } from 'zod';
import { createOneBodySchema } from './create-one-body.dto.js';

export const updateOneBodySchema = createOneBodySchema.omit({ date: true });

export type UpdateOneBodyDto = z.infer<typeof updateOneBodySchema>;