import { Router } from 'express';
import * as controller from '../controllers/product.controller.js';
import { validateQuery } from '../middleware/validate.js';
import { productQuerySchema } from '../validators/catalog.validators.js';

const router = Router();
router.get('/', validateQuery(productQuerySchema), controller.listPublic);
router.get('/:slug/related', controller.related);
router.get('/:slug', controller.getBySlug);
export default router;