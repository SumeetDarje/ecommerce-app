import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { uploadImages } from '../middleware/upload.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  categorySchema,
  productSchema,
  productQuerySchema,
} from '../validators/catalog.validators.js';
import * as categories from '../controllers/category.controller.js';
import * as products from '../controllers/product.controller.js';

const router = Router();

// EVERY route in this file requires a logged-in admin. Because this runs
// before multer, unauthenticated users cannot even upload files.
router.use(authenticate, requireAdmin);

router.get('/ping', (req, res) =>
  sendSuccess(res, { admin: req.user.email }, 'Admin access granted')
);

// Categories
router.get('/categories', categories.listAdmin);
router.post('/categories', validate(categorySchema), categories.create);
router.put('/categories/:id', validate(categorySchema), categories.update);
router.delete('/categories/:id', categories.remove);

// Products
router.get('/products', validateQuery(productQuerySchema), products.listAdmin);
router.get('/products/:id', products.getAdmin);
router.post('/products', validate(productSchema), products.create);
router.put('/products/:id', validate(productSchema), products.update);
router.delete('/products/:id', products.remove);

// Product images
router.post('/products/:id/images', uploadImages, products.addImages);
router.delete('/products/:id/images/:imageId', products.removeImage);
router.patch('/products/:id/images/:imageId/primary', products.makePrimary);

export default router;