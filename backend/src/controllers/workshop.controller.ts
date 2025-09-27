import type { Request, Response } from 'express';
import * as workshopService from '../services/workshop.service';
import * as enrollmentService from '../services/enrollment.service';
import * as paymentService from '../services/payment.service';
import * as reportService from '../services/report.service';

export async function listWorkshops(req: Request, res: Response) {
  const workshops = await workshopService.listWorkshops({
    search: req.query.search as string | undefined,
    visibility: req.query.visibility as 'PUBLIC' | 'HIDDEN' | undefined,
    includeDrafts: req.query.includeDrafts === 'true',
    take: req.query.take ? Number(req.query.take) : undefined,
    skip: req.query.skip ? Number(req.query.skip) : undefined,
  });

  res.json({ data: workshops });
}

export async function getWorkshop(req: Request, res: Response) {
  const workshop = await workshopService.getWorkshopDetail(req.params.id);
  res.json({ data: workshop });
}

export async function createWorkshop(req: Request, res: Response) {
  const workshop = await workshopService.createWorkshop({
    title: req.body.title,
    description: req.body.description,
    topics: req.body.topics,
    modality: req.body.modality,
    location: req.body.location,
    cost: req.body.cost,
    capacity: req.body.capacity,
    teacherId: req.body.teacherId,
    instructorId: req.body.instructorId,
    visibility: req.body.visibility,
    sessions: req.body.sessions,
  });

  res.status(201).json({ data: workshop });
}

export async function updateWorkshop(req: Request, res: Response) {
  const workshop = await workshopService.updateWorkshop(req.params.id, req.body);
  res.json({ data: workshop });
}

export async function deleteWorkshop(req: Request, res: Response) {
  await workshopService.deleteWorkshop(req.params.id);
  res.status(204).send();
}

export async function enroll(req: Request, res: Response) {
  const result = await enrollmentService.enrollInWorkshop({ workshopId: req.params.id, userId: req.user!.id });

  if (result.type === 'WAITLIST') {
    res.status(202).json({ message: 'Taller lleno, quedaste en lista de espera', data: result.waitlistEntry });
  } else {
    res.status(201).json({ message: 'Inscripción creada', data: result.enrollment });
  }
}

export async function listWaitlist(req: Request, res: Response) {
  const waitlist = await enrollmentService.listWaitlist(req.params.id);
  res.json({ data: waitlist });
}

export async function promoteWaitlist(req: Request, res: Response) {
  const enrollment = await enrollmentService.promoteFromWaitlist({ workshopId: req.params.id, reviewerId: req.user!.id });
  res.json({ message: 'Persona movida de lista de espera a inscripción', data: enrollment });
}

export async function listEnrollments(req: Request, res: Response) {
  const enrollments = await enrollmentService.listEnrollments({
    status: req.query.status as string | undefined,
    workshopId: req.query.workshopId as string | undefined,
    userId: req.query.userId as string | undefined,
    search: req.query.search as string | undefined,
  });

  res.json({ data: enrollments });
}

export async function updateEnrollmentStatus(req: Request, res: Response) {
  const enrollment = await enrollmentService.updateEnrollmentStatus({
    enrollmentId: req.params.id,
    status: req.body.status,
    reviewerId: req.user!.id,
    reason: req.body.reason,
  });

  res.json({ data: enrollment });
}

export async function cancelEnrollment(req: Request, res: Response) {
  await enrollmentService.cancelEnrollment({ enrollmentId: req.params.id, userId: req.user!.id, reason: req.body.reason });
  res.json({ message: 'Inscripción cancelada' });
}

export async function submitPayment(req: Request, res: Response) {
  const payment = await paymentService.submitPayment({
    enrollmentId: req.params.id,
    userId: req.user!.id,
    method: req.body.method,
    bank: req.body.bank,
    authorizationCode: req.body.authorizationCode,
    amount: req.body.amount,
    receiptUrl: req.body.receiptUrl,
  });

  res.status(201).json({ data: payment });
}

export async function reviewPayment(req: Request, res: Response) {
  const payment = await paymentService.reviewPayment({
    paymentId: req.params.id,
    reviewerId: req.user!.id,
    status: req.body.status,
    rejectionReason: req.body.rejectionReason,
  });

  res.json({ data: payment });
}

export async function listPayments(req: Request, res: Response) {
  const payments = await paymentService.listPayments({
    status: req.query.status as string | undefined,
    workshopId: req.query.workshopId as string | undefined,
    userId: req.query.userId as string | undefined,
    search: req.query.search as string | undefined,
  });

  res.json({ data: payments });
}

export async function reportWorkshops(_req: Request, res: Response) {
  const report = await reportService.generateWorkshopSummary();
  res.json({ data: report });
}

export async function reportEnrollments(_req: Request, res: Response) {
  const report = await reportService.generateEnrollmentReport();
  res.json({ data: report });
}

export async function reportPayments(_req: Request, res: Response) {
  const report = await reportService.generatePaymentsReport();
  res.json({ data: report });
}