import { Router } from 'express';
import * as controller from '../controllers/category.controller.js';

const router = Router();
router.get('/', controller.listPublic);
export default router;