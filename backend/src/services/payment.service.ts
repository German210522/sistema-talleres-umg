import { Prisma } from '../../generated/prisma';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { registerAuditLog } from './audit.service';
import { createNotification } from './notification.service';

export async function submitPayment(params: {
  enrollmentId: string;
  userId: string;
  method: 'TRANSFER' | 'DEPOSIT';
  bank: string;
  authorizationCode: string;
  amount: Prisma.Decimal | number;
  receiptUrl: string;
}) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: params.enrollmentId },
    include: { workshop: true },
  });

  if (!enrollment) {
    throw new ApiError(404, 'Inscripción no encontrada');
  }

  if (enrollment.userId !== params.userId) {
    throw new ApiError(403, 'No puedes reportar pagos de otros usuarios');
  }

  const payment = await prisma.payment.upsert({
    where: { enrollmentId: params.enrollmentId },
    update: {
      method: params.method,
      bank: params.bank,
      authorizationCode: params.authorizationCode,
      amount: new Prisma.Decimal(params.amount),
      receiptUrl: params.receiptUrl,
      status: 'IN_REVIEW',
      reviewedAt: null,
      reviewedById: null,
      rejectionReason: null,
    },
    create: {
      enrollmentId: params.enrollmentId,
      workshopId: enrollment.workshopId,
      method: params.method,
      bank: params.bank,
      authorizationCode: params.authorizationCode,
      amount: new Prisma.Decimal(params.amount),
      receiptUrl: params.receiptUrl,
    },
  });

  await prisma.enrollment.update({
    where: { id: params.enrollmentId },
    data: { status: 'IN_REVIEW' },
  });

  await createNotification({
    userId: params.userId,
    type: 'PAYMENT_SUBMITTED',
    title: 'Pago enviado',
    message: `Tu comprobante de pago para el taller "${enrollment.workshop.title}" ha sido enviado para revisión`,
    metadata: { workshopId: enrollment.workshopId },
  });

  await registerAuditLog({
    userId: params.userId,
    action: 'PAYMENT_SUBMITTED',
    entity: 'Payment',
    entityId: payment.id,
  });

  return payment;
}

export async function reviewPayment(params: {
  paymentId: string;
  reviewerId: string;
  status: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: params.paymentId },
    include: { enrollment: { include: { user: true, workshop: true } } },
  });

  if (!payment) {
    throw new ApiError(404, 'Pago no encontrado');
  }

  if (params.status === 'REJECTED' && !params.rejectionReason) {
    throw new ApiError(400, 'Debes indicar un motivo de rechazo');
  }

  const updatedPayment = await prisma.payment.update({
    where: { id: params.paymentId },
    data: {
      status: params.status,
      reviewedById: params.reviewerId,
      reviewedAt: new Date(),
      rejectionReason: params.rejectionReason ?? null,
    },
  });

  await prisma.enrollment.update({
    where: { id: payment.enrollmentId },
    data: { status: params.status === 'APPROVED' ? 'APPROVED' : 'PENDING' },
  });

  await createNotification({
    userId: payment.enrollment.userId,
    type: 'PAYMENT_REVIEW',
    title: 'Resultado de revisión de pago',
    message:
      params.status === 'APPROVED'
        ? `Tu pago para el taller "${payment.enrollment.workshop.title}" fue aprobado.`
        : `Tu pago para el taller "${payment.enrollment.workshop.title}" fue rechazado: ${params.rejectionReason}`,
    metadata: { status: params.status },
  });

  await registerAuditLog({
    userId: params.reviewerId,
    action: 'PAYMENT_REVIEW',
    entity: 'Payment',
    entityId: payment.id,
    metadata: { status: params.status },
  });

  return updatedPayment;
}

export async function listPayments(filter: Partial<{ status: string; workshopId: string; userId: string; search: string }>) {
  const where: Prisma.PaymentWhereInput = {};

  if (filter.status) {
    where.status = filter.status as Prisma.Enums<Prisma.PaymentScalarFieldEnum>;
  }

  if (filter.workshopId) {
    where.workshopId = filter.workshopId;
  }

  if (filter.userId) {
    where.enrollment = { userId: filter.userId };
  }

  if (filter.search) {
    const contains = filter.search;
    where.OR = [
      { authorizationCode: { contains, mode: Prisma.QueryMode.insensitive } },
      { enrollment: { user: { email: { contains, mode: Prisma.QueryMode.insensitive } } } },
    ];
  }

  return prisma.payment.findMany({
    where,
    include: {
      enrollment: { include: { user: true, workshop: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });
}