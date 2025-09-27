import { Router } from 'express';
import authRoutes from './auth.routes';
import workshopRoutes from './workshop.routes';
import catalogRoutes from './catalog.routes';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ status: 'API running' });
});

router.use('/auth', authRoutes);
router.use('/workshops', workshopRoutes);
router.use('/catalog', catalogRoutes);

export default router;