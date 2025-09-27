import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  enrollInWorkshop, 
  listWaitlist, 
  promoteFromWaitlist, 
  updateEnrollmentStatus, 
  cancelEnrollment, 
  listEnrollments 
} from './enrollment.service';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';

// Mock Prisma
vi.mock('../config/prisma', () => ({
  prisma: {
    enrollment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    workshop: {
      findUnique: vi.fn(),
    },
    waitlistEntry: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

// Mock other services
vi.mock('./notification.service', () => ({
  createNotification: vi.fn(),
}));

vi.mock('./audit.service', () => ({
  registerAuditLog: vi.fn(),
}));

describe('Enrollment Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('enrollInWorkshop', () => {
    it('should enroll user successfully when workshop has capacity', async () => {
      const params = { workshopId: 'workshop-1', userId: 'user-1' };

      const mockWorkshop = {
        id: params.workshopId,
        title: 'Test Workshop',
        capacity: 30,
        _count: { enrollments: 10 },
      };

      const mockEnrollment = {
        id: 'enrollment-1',
        trackingCode: 'TRK001',
        userId: params.userId,
        workshopId: params.workshopId,
        status: 'PENDING',
        enrolledAt: new Date(),
        updatedAt: new Date(),
        cancelledByUser: false,
      };

      (prisma.workshop.findUnique as any).mockResolvedValue(mockWorkshop);
      (prisma.enrollment.findFirst as any).mockResolvedValue(null);
      (prisma.enrollment.create as any).mockResolvedValue(mockEnrollment);

      const result = await enrollInWorkshop(params);

      expect(result).toEqual({ type: 'ENROLLMENT', enrollment: mockEnrollment });
      expect(prisma.enrollment.create).toHaveBeenCalledWith({
        data: {
          userId: params.userId,
          workshopId: params.workshopId,
          trackingCode: expect.any(String),
          status: 'PENDING',
        },
      });
    });

    it('should add user to waitlist when workshop is full', async () => {
      const params = { workshopId: 'workshop-1', userId: 'user-1' };

      const mockWorkshop = {
        id: params.workshopId,
        title: 'Test Workshop',
        capacity: 30,
        _count: { enrollments: 30 }, // Workshop is full
      };

      const mockWaitlistEntry = {
        id: 'waitlist-1',
        workshopId: params.workshopId,
        userId: params.userId,
        position: 1,
        createdAt: new Date(),
      };

      (prisma.workshop.findUnique as any).mockResolvedValue({
        ...mockWorkshop,
        waitlist: []
      });
      (prisma.enrollment.findFirst as any).mockResolvedValue(null);
      (prisma.waitlistEntry.create as any).mockResolvedValue(mockWaitlistEntry);

      const result = await enrollInWorkshop(params);

      expect(result).toEqual({ type: 'WAITLIST', waitlistEntry: mockWaitlistEntry });
      expect(prisma.waitlistEntry.create).toHaveBeenCalledWith({
        data: {
          userId: params.userId,
          workshopId: params.workshopId,
          position: 1,
        },
      });
    });

    it('should throw error if workshop not found', async () => {
      const params = { workshopId: 'nonexistent', userId: 'user-1' };

      (prisma.workshop.findUnique as any).mockResolvedValue(null);

      await expect(enrollInWorkshop(params))
        .rejects
        .toThrow(ApiError);
    });

    it('should throw error if user already enrolled', async () => {
      const params = { workshopId: 'workshop-1', userId: 'user-1' };

      const mockWorkshop = {
        id: params.workshopId,
        title: 'Test Workshop',
        capacity: 30,
        _count: { enrollments: 10 },
      };

      const existingEnrollment = {
        id: 'enrollment-1',
        userId: params.userId,
        workshopId: params.workshopId,
        status: 'APPROVED',
      };

      (prisma.workshop.findUnique as any).mockResolvedValue(mockWorkshop);
      (prisma.enrollment.findFirst as any).mockResolvedValue(existingEnrollment);

      await expect(enrollInWorkshop(params))
        .rejects
        .toThrow(ApiError);
    });
  });

  describe('listEnrollments', () => {
    it('should return enrollments with filters', async () => {
      const filter = { status: 'APPROVED', workshopId: 'workshop-1' };
      const mockEnrollments = [
        {
          id: 'enrollment-1',
          trackingCode: 'TRK001',
          userId: 'user-1',
          workshopId: 'workshop-1',
          status: 'APPROVED',
          enrolledAt: new Date(),
          updatedAt: new Date(),
          cancelledByUser: false,
          workshop: {
            id: 'workshop-1',
            title: 'Test Workshop',
            cost: 100,
          },
          user: {
            id: 'user-1',
            name: 'Test User',
            email: 'test@example.com',
          },
        },
      ];

      (prisma.enrollment.findMany as any).mockResolvedValue(mockEnrollments);

      const result = await listEnrollments(filter);

      expect(result).toEqual(mockEnrollments);
      expect(prisma.enrollment.findMany).toHaveBeenCalledWith({
        where: filter,
        include: {
          user: true,
          workshop: true,
          payment: true,
        },
        orderBy: { enrolledAt: 'desc' },
      });
    });

    it('should filter enrollments by search term', async () => {
      const filter = { search: 'test' };

      (prisma.enrollment.findMany as any).mockResolvedValue([]);

      await listEnrollments(filter);

      expect(prisma.enrollment.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { trackingCode: { contains: 'test' } },
            { user: { email: { contains: 'test', mode: 'insensitive' } } },
          ],
        },
        include: {
          user: true,
          workshop: true,
          payment: true,
        },
        orderBy: { enrolledAt: 'desc' },
      });
    });
  });

  describe('updateEnrollmentStatus', () => {
    it('should update enrollment status successfully', async () => {
      const params = {
        enrollmentId: 'enrollment-1',
        status: 'APPROVED' as const,
        reviewerId: 'admin-1',
      };

      const mockUpdatedEnrollment = {
        id: params.enrollmentId,
        status: params.status,
        userId: 'user-1',
        workshopId: 'workshop-1',
        trackingCode: 'TRK001',
        enrolledAt: new Date(),
        updatedAt: new Date(),
        cancelledByUser: false,
        workshop: {
          id: 'workshop-1',
          title: 'Test Workshop',
        },
        user: {
          id: 'user-1',
          name: 'Test User',
        },
      };

      const mockEnrollment = { 
        id: 'enrollment-1', 
        userId: 'user-1',
        workshop: { title: 'Test Workshop' }
      };

      (prisma.enrollment.findUnique as any).mockResolvedValue(mockEnrollment);
      (prisma.enrollment.update as any).mockResolvedValue(mockUpdatedEnrollment);

      const result = await updateEnrollmentStatus(params);

      expect(result).toEqual(mockUpdatedEnrollment);
      expect(prisma.enrollment.update).toHaveBeenCalledWith({
        where: { id: params.enrollmentId },
        data: { status: params.status },
      });
    });
  });

  describe('cancelEnrollment', () => {
    it('should cancel enrollment successfully', async () => {
      const params = { enrollmentId: 'enrollment-1', userId: 'user-1' };

      const mockEnrollment = {
        id: params.enrollmentId,
        userId: params.userId,
        status: 'PENDING',
        cancelledByUser: false,
      };

      const mockUpdatedEnrollment = {
        ...mockEnrollment,
        status: 'CANCELLED',
        cancelledByUser: true,
      };

      (prisma.enrollment.findUnique as any).mockResolvedValue(mockEnrollment);
      (prisma.enrollment.update as any).mockResolvedValue(mockUpdatedEnrollment);

      await cancelEnrollment(params);

      // cancelEnrollment doesn't return anything
      expect(prisma.enrollment.update).toHaveBeenCalledWith({
        where: { id: params.enrollmentId },
        data: {
          status: 'CANCELLED',
          cancelledByUser: true,
        },
      });
    });

    it('should throw error if enrollment not found', async () => {
      const params = { enrollmentId: 'nonexistent', userId: 'user-1' };

      (prisma.enrollment.findUnique as any).mockResolvedValue(null);

      await expect(cancelEnrollment(params))
        .rejects
        .toThrow(ApiError);
    });

    it('should throw error if user is not the owner', async () => {
      const params = { enrollmentId: 'enrollment-1', userId: 'user-1' };

      const mockEnrollment = {
        id: params.enrollmentId,
        userId: 'different-user',
        status: 'PENDING',
        cancelledByUser: false,
      };

      (prisma.enrollment.findUnique as any).mockResolvedValue(mockEnrollment);

      await expect(cancelEnrollment(params))
        .rejects
        .toThrow(ApiError);
    });
  });

  describe('listWaitlist', () => {
    it('should return waitlist entries for a workshop', async () => {
      const workshopId = 'workshop-1';
      const mockWaitlistEntries = [
        {
          id: 'waitlist-1',
          workshopId,
          userId: 'user-1',
          position: 1,
          createdAt: new Date(),
          user: {
            id: 'user-1',
            name: 'Test User',
            email: 'test@example.com',
          },
        },
      ];

      (prisma.waitlistEntry.findMany as any).mockResolvedValue(mockWaitlistEntries);

      const result = await listWaitlist(workshopId);

      expect(result).toEqual(mockWaitlistEntries);
      expect(prisma.waitlistEntry.findMany).toHaveBeenCalledWith({
        where: { workshopId },
        include: { user: true },
        orderBy: { position: 'asc' },
      });
    });
  });

  describe('promoteFromWaitlist', () => {
    it('should promote user from waitlist successfully', async () => {
      const params = { workshopId: 'workshop-1', reviewerId: 'admin-1' };

      const mockWaitlistEntry = {
        id: 'waitlist-1',
        workshopId: params.workshopId,
        userId: 'user-1',
        position: 1,
      };

      const mockWorkshop = {
        id: params.workshopId,
        title: 'Test Workshop',
        capacity: 30,
        _count: { enrollments: 10 },
        waitlist: [mockWaitlistEntry],
      };

      const mockEnrollment = {
        id: 'enrollment-1',
        trackingCode: 'TRK001',
        userId: 'user-1',
        workshopId: params.workshopId,
        status: 'PENDING',
        enrolledAt: new Date(),
        updatedAt: new Date(),
        cancelledByUser: false,
      };

      (prisma.workshop.findUnique as any).mockResolvedValue(mockWorkshop);
      (prisma.$transaction as any).mockImplementation(async (callback) => {
        return await callback({
          enrollment: { create: vi.fn().mockResolvedValue(mockEnrollment) },
          waitlistEntry: { 
            delete: vi.fn().mockResolvedValue(mockWaitlistEntry),
            updateMany: vi.fn().mockResolvedValue({ count: 0 })
          }
        });
      });

      const result = await promoteFromWaitlist(params);

      expect(result).toEqual(mockEnrollment);
      expect(prisma.workshop.findUnique).toHaveBeenCalledWith({
        where: { id: params.workshopId },
        include: { 
          waitlist: { orderBy: { position: 'asc' }, take: 1 }, 
          _count: { select: { enrollments: true } } 
        },
      });
    });

    it('should throw error if no waitlist entries found', async () => {
      const params = { workshopId: 'workshop-1', reviewerId: 'admin-1' };

      const mockWorkshop = {
        id: params.workshopId,
        title: 'Test Workshop',
        capacity: 30,
        _count: { enrollments: 10 },
        waitlist: [],
      };

      (prisma.workshop.findUnique as any).mockResolvedValue(mockWorkshop);

      await expect(promoteFromWaitlist(params))
        .rejects
        .toThrow(ApiError);
    });
  });
});