import { EnrollmentStatus, Prisma } from '../../generated/prisma';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { generateTrackingCode } from '../utils/token';
import { registerAuditLog } from './audit.service';
import { createNotification } from './notification.service';

export async function enrollInWorkshop(params: { workshopId: string; userId: string }) {
  const workshop = await prisma.workshop.findUnique({
    where: { id: params.workshopId },
    include: { _count: { select: { enrollments: true } }, waitlist: { orderBy: { position: 'asc' } } },
  });

  if (!workshop) {
    throw new ApiError(404, 'Taller no encontrado');
  }

  const existingEnrollment = await prisma.enrollment.findFirst({
    where: {
      userId: params.userId,
      workshopId: params.workshopId,
      status: { notIn: [EnrollmentStatus.CANCELLED, EnrollmentStatus.REJECTED] },
    },
  });

  if (existingEnrollment) {
    throw new ApiError(400, 'Ya estás inscrito o pendiente de este taller');
  }

  const trackingCode = generateTrackingCode();
  const isFull = workshop._count.enrollments >= workshop.capacity;

  if (isFull) {
    const waitlistPosition = workshop.waitlist.length + 1;

    const waitlistEntry = await prisma.waitlistEntry.create({
      data: {
        workshopId: params.workshopId,
        userId: params.userId,
        position: waitlistPosition,
      },
    });

    await registerAuditLog({
      userId: params.userId,
      action: 'WAITLIST_JOIN',
      entity: 'Workshop',
      entityId: params.workshopId,
      metadata: { position: waitlistPosition },
    });

    return { type: 'WAITLIST', waitlistEntry } as const;
  }

  const enrollment = await prisma.enrollment.create({
    data: {
      trackingCode,
      userId: params.userId,
      workshopId: params.workshopId,
      status: 'PENDING',
    },
  });

  await createNotification({
    userId: params.userId,
    type: 'ENROLLMENT_CREATED',
    title: 'Inscripción creada',
    message: `Tu inscripción al taller "${workshop.title}" fue creada. Usa el código ${trackingCode} para seguimiento.`,
    metadata: { workshopId: workshop.id },
  });

  await registerAuditLog({
    userId: params.userId,
    action: 'ENROLLMENT_CREATED',
    entity: 'Enrollment',
    entityId: enrollment.id,
  });

  return { type: 'ENROLLMENT', enrollment } as const;
}

export async function listWaitlist(workshopId: string) {
  return prisma.waitlistEntry.findMany({
    where: { workshopId },
    orderBy: { position: 'asc' },
    include: { user: true },
  });
}

export async function promoteFromWaitlist(params: { workshopId: string; reviewerId: string }) {
  const workshop = await prisma.workshop.findUnique({
    where: { id: params.workshopId },
    include: { waitlist: { orderBy: { position: 'asc' }, take: 1 }, _count: { select: { enrollments: true } } },
  });

  if (!workshop) {
    throw new ApiError(404, 'Taller no encontrado');
  }

  if (workshop._count.enrollments >= workshop.capacity) {
    throw new ApiError(400, 'El taller sigue lleno');
  }

  const waitlistEntry = workshop.waitlist[0];
  if (!waitlistEntry) {
    throw new ApiError(400, 'No hay personas en la lista de espera');
  }

  const trackingCode = generateTrackingCode();

  const enrollment = await prisma.$transaction(async (tx) => {
    const createdEnrollment = await tx.enrollment.create({
      data: {
        trackingCode,
        userId: waitlistEntry.userId,
        workshopId: workshop.id,
        status: 'PENDING',
      },
    });

    await tx.waitlistEntry.delete({ where: { id: waitlistEntry.id } });

    await tx.waitlistEntry.updateMany({
      where: { workshopId: workshop.id },
      data: { position: { decrement: 1 } },
    });

    return createdEnrollment;
  });

  await createNotification({
    userId: waitlistEntry.userId,
    type: 'WAITLIST_PROMOTION',
    title: '¡Hay un cupo disponible!',
    message: 'Has sido promovido desde la lista de espera. Completa el pago para asegurar tu lugar.',
    metadata: { workshopId: workshop.id },
  });

  await registerAuditLog({
    userId: params.reviewerId,
    action: 'WAITLIST_PROMOTE',
    entity: 'Workshop',
    entityId: workshop.id,
    metadata: { promotedUserId: waitlistEntry.userId },
  });

  return enrollment;
}

export async function updateEnrollmentStatus(params: {
  enrollmentId: string;
  status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'WAITLISTED' | 'CANCELLED';
  reviewerId: string;
  reason?: string;
}) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: params.enrollmentId },
    include: { user: true, workshop: true },
  });

  if (!enrollment) {
    throw new ApiError(404, 'Inscripción no encontrada');
  }

  const updatedEnrollment = await prisma.enrollment.update({
    where: { id: params.enrollmentId },
    data: {
      status: params.status,
    },
  });

  await createNotification({
    userId: enrollment.userId,
    type: 'ENROLLMENT_STATUS_UPDATE',
    title: 'Estado de inscripción actualizado',
    message: `Tu inscripción al taller "${enrollment.workshop.title}" ahora está en estado ${params.status}.`,
    metadata: { status: params.status },
  });

  await registerAuditLog({
    userId: params.reviewerId,
    action: 'ENROLLMENT_STATUS_UPDATE',
    entity: 'Enrollment',
    entityId: enrollment.id,
    metadata: { status: params.status, reason: params.reason },
  });

  return updatedEnrollment;
}

export async function cancelEnrollment(params: { enrollmentId: string; userId: string; reason?: string }) {
  const enrollment = await prisma.enrollment.findUnique({ where: { id: params.enrollmentId } });
  if (!enrollment) {
    throw new ApiError(404, 'Inscripción no encontrada');
  }

  if (enrollment.userId !== params.userId) {
    throw new ApiError(403, 'Solo puedes cancelar tus inscripciones');
  }

  await prisma.enrollment.update({
    where: { id: params.enrollmentId },
    data: {
      status: 'CANCELLED',
      cancelledByUser: true,
    },
  });

  await registerAuditLog({
    userId: params.userId,
    action: 'ENROLLMENT_CANCELLED',
    entity: 'Enrollment',
    entityId: enrollment.id,
    metadata: { reason: params.reason },
  });
}

export async function listEnrollments(filter: Partial<{ status: string; workshopId: string; userId: string; search: string }>) {
  const where: Prisma.EnrollmentWhereInput = {};

  if (filter.status) {
    where.status = filter.status as Prisma.Enums<Prisma.EnrollmentScalarFieldEnum>;
  }

  if (filter.workshopId) {
    where.workshopId = filter.workshopId;
  }

  if (filter.userId) {
    where.userId = filter.userId;
  }

  if (filter.search) {
    const contains = filter.search;
    where.OR = [
      { trackingCode: { contains } },
      { user: { email: { contains, mode: Prisma.QueryMode.insensitive } } },
    ];
  }

  return prisma.enrollment.findMany({
    where,
    include: {
      user: true,
      workshop: true,
      payment: true,
    },
    orderBy: { enrolledAt: 'desc' },
  });
}