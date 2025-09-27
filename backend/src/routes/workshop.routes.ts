import { Router } from 'express';
import * as workshopController from '../controllers/workshop.controller';
import { authenticate } from '../middlewares/auth';
import { requireRole } from '../middlewares/requireRole';
import { validate } from '../middlewares/validate';
import { withPagination } from '../middlewares/pagination';
import { Role } from '../../generated/prisma';
import {
  listWorkshopsQuerySchema,
  createWorkshopSchema,
  updateWorkshopSchema,
} from '../validations/workshop.schema';
import {
  paymentSubmissionSchema,
  paymentReviewSchema,
  cancelEnrollmentSchema,
  enrollmentStatusSchema,
} from '../validations/enrollment.schema';
import { paymentFiltersSchema } from '../validations/payment.schema';

const router = Router();

router.get(
  '/',
  authenticate,
  withPagination(),
  (req, _res, next) => {
    req.query = {
      ...req.query,
      take: req.pagination?.take?.toString() ?? req.query.take,
      skip: req.pagination?.skip?.toString() ?? req.query.skip,
    };
    next();
  },
  validate(listWorkshopsQuerySchema.partial()),
  workshopController.listWorkshops,
);

router.get('/:id', authenticate, workshopController.getWorkshop);

router.post(
  '/',
  authenticate,
  requireRole([Role.ADMIN, Role.STAFF]),
  validate(createWorkshopSchema),
  workshopController.createWorkshop,
);

router.put(
  '/:id',
  authenticate,
  requireRole([Role.ADMIN, Role.STAFF]),
  validate(updateWorkshopSchema),
  workshopController.updateWorkshop,
);

router.delete(
  '/:id',
  authenticate,
  requireRole([Role.ADMIN, Role.STAFF]),
  workshopController.deleteWorkshop,
);

router.post('/:id/enroll', authenticate, workshopController.enroll);
router.get('/:id/waitlist', authenticate, requireRole([Role.ADMIN, Role.STAFF]), workshopController.listWaitlist);
router.post('/:id/waitlist/promote', authenticate, requireRole([Role.ADMIN, Role.STAFF]), workshopController.promoteWaitlist);

router.get('/enrollments/all', authenticate, requireRole([Role.ADMIN, Role.STAFF]), workshopController.listEnrollments);
router.patch(
  '/enrollments/:id/status',
  authenticate,
  requireRole([Role.ADMIN, Role.STAFF]),
  validate(enrollmentStatusSchema),
  workshopController.updateEnrollmentStatus,
);
router.post(
  '/enrollments/:id/cancel',
  authenticate,
  validate(cancelEnrollmentSchema),
  workshopController.cancelEnrollment,
);

router.post(
  '/enrollments/:id/payment',
  authenticate,
  validate(paymentSubmissionSchema),
  workshopController.submitPayment,
);
router.patch(
  '/payments/:id/review',
  authenticate,
  requireRole([Role.ADMIN, Role.STAFF]),
  validate(paymentReviewSchema),
  workshopController.reviewPayment,
);
router.get(
  '/payments',
  authenticate,
  requireRole([Role.ADMIN, Role.STAFF]),
  validate(paymentFiltersSchema.partial()),
  workshopController.listPayments,
);

router.get('/reports/workshops', authenticate, requireRole([Role.ADMIN, Role.STAFF]), workshopController.reportWorkshops);
router.get('/reports/enrollments', authenticate, requireRole([Role.ADMIN, Role.STAFF]), workshopController.reportEnrollments);
router.get('/reports/payments', authenticate, requireRole([Role.ADMIN, Role.STAFF]), workshopController.reportPayments);

export default router;