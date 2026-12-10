import { Router } from 'express';
import { analyticsController } from '../controllers/analyticsController.js';

const router = Router();

router.get('/dashboard', analyticsController.getDashboard);
router.get('/district-comparison', analyticsController.getDistrictComparison);
router.get('/sanitation', analyticsController.getSanitation);
router.get('/transportation', analyticsController.getTransportation);

export default router;
