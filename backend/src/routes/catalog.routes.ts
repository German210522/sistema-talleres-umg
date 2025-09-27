import { Router } from 'express';
import * as catalogController from '../controllers/catalog.controller';
import { validateQuery } from '../middlewares/validateQuery';
import { listPublicWorkshopsSchema } from '../validations/workshop.schema';

const router = Router();

router.get('/', validateQuery(listPublicWorkshopsSchema.partial()), catalogController.listPublicWorkshops);
router.get('/:id', catalogController.getPublicWorkshop);

export default router;