import { Prisma } from '../../generated/prisma';
import { prisma } from '../config/prisma';
import { generateTrackingCode } from '../utils/token';
import { ApiError } from '../utils/apiError';

export async function listWorkshops(params: { search?: string; visibility?: 'PUBLIC' | 'HIDDEN'; includeDrafts?: boolean; take?: number; skip?: number }) {
  const where: Prisma.WorkshopWhereInput = {};

  if (params.search) {
    const contains = params.search;
    where.OR = [
      { title: { contains, mode: Prisma.QueryMode.insensitive } },
      { description: { contains, mode: Prisma.QueryMode.insensitive } },
      { topics: { contains, mode: Prisma.QueryMode.insensitive } },
    ];
  }

  if (!params.includeDrafts) {
    where.visibility = 'PUBLIC';
  } else if (params.visibility) {
    where.visibility = params.visibility;
  }

  return prisma.workshop.findMany({
    where,
    include: {
      teacher: { include: { user: true } },
      instructor: true,
      sessions: true,
      _count: { select: { enrollments: true, waitlist: true } },
    },
    orderBy: { publishedAt: 'desc' },
    take: params.take ?? 20,
    skip: params.skip ?? 0,
  });
}

export async function createWorkshop(data: {
  title: string;
  description: string;
  topics: string;
  modality: string;
  location?: string | null;
  cost: Prisma.Decimal | number;
  capacity: number;
  teacherId?: string | null;
  instructorId?: string | null;
  visibility?: 'PUBLIC' | 'HIDDEN';
  sessions: { title: string; startTime: Date; endTime: Date; location?: string | null }[];
}) {
  const code = generateTrackingCode();

  return prisma.workshop.create({
    data: {
      code,
      title: data.title,
      description: data.description,
      topics: data.topics,
      modality: data.modality,
      location: data.location ?? null,
      cost: new Prisma.Decimal(data.cost),
      capacity: data.capacity,
      teacherId: data.teacherId ?? null,
      instructorId: data.instructorId ?? null,
      visibility: data.visibility ?? 'PUBLIC',
      publishedAt: data.visibility === 'PUBLIC' ? new Date() : null,
      sessions: {
        create: data.sessions.map((session) => ({
          title: session.title,
          startTime: session.startTime,
          endTime: session.endTime,
          location: session.location ?? null,
        })),
      },
    },
    include: { sessions: true },
  });
}

export async function updateWorkshop(id: string, data: Partial<{
  title: string;
  description: string;
  topics: string;
  modality: string;
  location?: string | null;
  cost: Prisma.Decimal | number;
  capacity: number;
  teacherId?: string | null;
  instructorId?: string | null;
  visibility?: 'PUBLIC' | 'HIDDEN';
  sessions: { id?: string; title: string; startTime: Date; endTime: Date; location?: string | null; isDeleted?: boolean }[];
}>) {
  const workshop = await prisma.workshop.findUnique({ where: { id }, include: { sessions: true } });
  if (!workshop) {
    throw new ApiError(404, 'Taller no encontrado');
  }

  const updateData: Prisma.WorkshopUpdateInput = {
    title: data.title,
    description: data.description,
    topics: data.topics,
    modality: data.modality,
    location: data.location ?? undefined,
    cost: data.cost ? new Prisma.Decimal(data.cost) : undefined,
    capacity: data.capacity,
    teacherId: data.teacherId ?? undefined,
    instructorId: data.instructorId ?? undefined,
    visibility: data.visibility,
  };

  if (data.visibility === 'PUBLIC' && !workshop.publishedAt) {
    updateData.publishedAt = new Date();
  }

  if (data.sessions) {
    updateData.sessions = {
      upsert: data.sessions
        .filter((session) => session.id && !session.isDeleted)
        .map((session) => ({
          where: { id: session.id! },
          create: {
            title: session.title,
            startTime: session.startTime,
            endTime: session.endTime,
            location: session.location ?? null,
          },
          update: {
            title: session.title,
            startTime: session.startTime,
            endTime: session.endTime,
            location: session.location ?? null,
          },
        })),
      deleteMany: data.sessions
        .filter((session) => session.id && session.isDeleted)
        .map((session) => ({ id: session.id! })),
      create: data.sessions
        .filter((session) => !session.id)
        .map((session) => ({
          title: session.title,
          startTime: session.startTime,
          endTime: session.endTime,
          location: session.location ?? null,
        })),
    };
  }

  return prisma.workshop.update({ where: { id }, data: updateData, include: { sessions: true } });
}

export async function deleteWorkshop(id: string) {
  await prisma.workshop.delete({ where: { id } });
}

export async function getWorkshopDetail(id: string) {
  const workshop = await prisma.workshop.findUnique({
    where: { id },
    include: {
      sessions: true,
      teacher: { include: { user: true } },
      instructor: true,
      _count: { select: { enrollments: true, waitlist: true } },
    },
  });

  if (!workshop) {
    throw new ApiError(404, 'Taller no encontrado');
  }

  return workshop;
}