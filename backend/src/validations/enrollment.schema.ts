import { z } from 'zod';

export const enrollSchema = z.object({
  workshopId: z.string().uuid(),
});

export const enrollmentStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CANCELLED']),
  reason: z.string().optional(),
});

export const cancelEnrollmentSchema = z.object({
  reason: z.string().optional(),
});

export const paymentSubmissionSchema = z.object({
  method: z.enum(['TRANSFER', 'DEPOSIT']),
  bank: z.string().min(3),
  authorizationCode: z.string().min(5),
  amount: z.coerce.number().positive(),
  receiptUrl: z.string().url(),
});

export const paymentReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().optional(),
});