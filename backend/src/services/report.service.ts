import { prisma } from '../config/prisma';

export async function generateWorkshopSummary() {
  const workshops = await prisma.workshop.findMany({
    include: {
      _count: {
        select: {
          enrollments: true,
          waitlist: true,
          sessions: true,
        },
      },
      payments: {
        select: {
          status: true,
          amount: true,
        },
      },
    },
  });

  return workshops.map((workshop) => {
    const paymentsByStatus = workshop.payments.reduce(
      (acc, payment) => {
        acc[payment.status] = acc[payment.status] + Number(payment.amount);
        return acc;
      },
      {
        PENDING: 0,
        IN_REVIEW: 0,
        APPROVED: 0,
        REJECTED: 0,
      } as Record<string, number>,
    );

    return {
      id: workshop.id,
      title: workshop.title,
      publishedAt: workshop.publishedAt,
      visibility: workshop.visibility,
      stats: {
        enrollments: workshop._count.enrollments,
        waitlist: workshop._count.waitlist,
        sessions: workshop._count.sessions,
      },
      payments: paymentsByStatus,
    };
  });
}

export async function generateEnrollmentReport() {
  const enrollments = await prisma.enrollment.findMany({
    include: {
      user: true,
      workshop: true,
      payment: true,
    },
    orderBy: { enrolledAt: 'desc' },
  });

  return enrollments.map((enrollment) => ({
    trackingCode: enrollment.trackingCode,
    student: `${enrollment.user.firstName} ${enrollment.user.lastName}`,
    email: enrollment.user.email,
    workshop: enrollment.workshop.title,
    enrolledAt: enrollment.enrolledAt,
    status: enrollment.status,
    paymentStatus: enrollment.payment?.status ?? 'N/A',
  }));
}

export async function generatePaymentsReport() {
  const payments = await prisma.payment.findMany({
    include: {
      enrollment: { include: { user: true, workshop: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });

  return payments.map((payment) => ({
    authorizationCode: payment.authorizationCode,
    student: `${payment.enrollment.user.firstName} ${payment.enrollment.user.lastName}`,
    email: payment.enrollment.user.email,
    workshop: payment.enrollment.workshop.title,
    amount: Number(payment.amount),
    method: payment.method,
    status: payment.status,
    reviewedAt: payment.reviewedAt,
  }));
}