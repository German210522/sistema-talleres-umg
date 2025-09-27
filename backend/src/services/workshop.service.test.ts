import { describe, it, expect, beforeEach, vi } from 'vitest';
import { listWorkshops, createWorkshop, getWorkshopDetail } from './workshop.service';
import { prisma } from '../config/prisma';

// Mock Prisma
vi.mock('../config/prisma', () => ({
  prisma: {
    workshop: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    workshopSession: {
      createMany: vi.fn(),
    },
  },
}));

describe('Workshop Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listWorkshops', () => {
    it('should return workshops with default parameters', async () => {
      const mockWorkshops = [
        {
          id: '1',
          code: 'WS001',
          title: 'Test Workshop',
          description: 'Test Description',
          topics: 'Test Topics',
          modality: 'Presencial',
          location: 'Aula 101',
          cost: 100,
          capacity: 30,
          visibility: 'PUBLIC',
          publishedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
          teacherId: null,
          instructorId: null,
          teacher: null,
          instructor: null,
          sessions: [],
          _count: { enrollments: 0, waitlist: 0 },
        },
      ];

      (prisma.workshop.findMany as any).mockResolvedValue(mockWorkshops);

      const result = await listWorkshops({});

      expect(result).toEqual(mockWorkshops);
      expect(prisma.workshop.findMany).toHaveBeenCalledWith({
        where: { visibility: 'PUBLIC' },
        include: {
          teacher: { include: { user: true } },
          instructor: true,
          sessions: true,
          _count: { select: { enrollments: true, waitlist: true } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 20,
        skip: 0,
      });
    });

    it('should filter workshops by search term', async () => {
      const searchTerm = 'React';
      
      (prisma.workshop.findMany as any).mockResolvedValue([]);

      await listWorkshops({ search: searchTerm });

      expect(prisma.workshop.findMany).toHaveBeenCalledWith({
        where: {
          visibility: 'PUBLIC',
          OR: [
            { title: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
            { topics: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        include: {
          teacher: { include: { user: true } },
          instructor: true,
          sessions: true,
          _count: { select: { enrollments: true, waitlist: true } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 20,
        skip: 0,
      });
    });

    it('should include drafts when specified', async () => {
      (prisma.workshop.findMany as any).mockResolvedValue([]);

      await listWorkshops({ includeDrafts: true, visibility: 'HIDDEN' });

      expect(prisma.workshop.findMany).toHaveBeenCalledWith({
        where: { visibility: 'HIDDEN' },
        include: {
          teacher: { include: { user: true } },
          instructor: true,
          sessions: true,
          _count: { select: { enrollments: true, waitlist: true } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 20,
        skip: 0,
      });
    });
  });

  describe('getWorkshopDetail', () => {
    it('should return workshop by id', async () => {
      const mockWorkshop = {
        id: '1',
        code: 'WS001',
        title: 'Test Workshop',
        description: 'Test Description',
        topics: 'Test Topics',
        modality: 'Presencial',
        location: 'Aula 101',
        cost: 100,
        capacity: 30,
        visibility: 'PUBLIC',
        publishedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        teacherId: null,
        instructorId: null,
        teacher: null,
        instructor: null,
        sessions: [],
        _count: { enrollments: 0, waitlist: 0 },
      };

      (prisma.workshop.findUnique as any).mockResolvedValue(mockWorkshop);

      const result = await getWorkshopDetail('1');

      expect(result).toEqual(mockWorkshop);
      expect(prisma.workshop.findUnique).toHaveBeenCalledWith({
        where: { id: '1' },
        include: {
          teacher: { include: { user: true } },
          instructor: true,
          sessions: true,
          _count: { select: { enrollments: true, waitlist: true } },
        },
      });
    });

    it('should throw error if workshop not found', async () => {
      (prisma.workshop.findUnique as any).mockResolvedValue(null);

      await expect(getWorkshopDetail('999')).rejects.toThrow(
        'Taller no encontrado'
      );
    });
  });

  describe('createWorkshop', () => {
    it('should create workshop with sessions', async () => {
      const workshopData = {
        title: 'New Workshop',
        description: 'New Description',
        topics: 'New Topics',
        modality: 'Virtual',
        location: 'Online',
        cost: 150,
        capacity: 25,
        teacherId: 'teacher-1',
        sessions: [
          {
            title: 'Session 1',
            startTime: new Date('2024-02-01T10:00:00Z'),
            endTime: new Date('2024-02-01T12:00:00Z'),
            location: 'Online',
          },
        ],
      };

      const mockCreatedWorkshop = {
        id: 'new-workshop-id',
        code: 'WS002',
        ...workshopData,
        visibility: 'PUBLIC',
        publishedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        instructorId: null,
      };

      (prisma.workshop.create as any).mockResolvedValue(mockCreatedWorkshop);
      (prisma.workshopSession.createMany as any).mockResolvedValue({ count: 1 });

      const result = await createWorkshop(workshopData);

      expect(result).toEqual(mockCreatedWorkshop);
      expect(prisma.workshop.create).toHaveBeenCalled();
    });
  });
});