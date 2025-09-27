import { z } from 'zod';

export const listWorkshopsQuerySchema = z.object({
  search: z.string().optional(),
  visibility: z.enum(['PUBLIC', 'HIDDEN']).optional(),
  includeDrafts: z.coerce.boolean().optional(),
  take: z.coerce.number().min(1).max(100).optional(),
  skip: z.coerce.number().min(0).optional(),
});

export const listPublicWorkshopsSchema = z.object({
  search: z.string().optional(),
  take: z.coerce.number().min(1).max(100).optional(),
  skip: z.coerce.number().min(0).optional(),
});

export const sessionSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(3),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  location: z.string().optional().nullable(),
  isDeleted: z.coerce.boolean().optional(),
});

export const createWorkshopSchema = z.object({
  title: z.string().min(5),
  description: z.string().min(20),
  topics: z.string().min(5),
  modality: z.string().min(3),
  location: z.string().optional().nullable(),
  cost: z.coerce.number().nonnegative(),
  capacity: z.coerce.number().int().min(1),
  teacherId: z.string().uuid().optional().nullable(),
  instructorId: z.string().uuid().optional().nullable(),
  visibility: z.enum(['PUBLIC', 'HIDDEN']).optional(),
  sessions: z.array(sessionSchema).min(1),
});

export const updateWorkshopSchema = createWorkshopSchema.partial().extend({
  sessions: z.array(sessionSchema).optional(),
});