import { z } from 'zod';

export const paymentFiltersSchema = z.object({
  status: z.string().optional(),
  workshopId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  search: z.string().optional(),
});