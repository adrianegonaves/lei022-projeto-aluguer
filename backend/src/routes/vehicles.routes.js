import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { AppError } from '../utils/problem.js';
import * as vehiclesController from '../controllers/vehicles.controller.js';
import * as rentalsController from '../controllers/rentals.controller.js';

fs.mkdirSync(path.resolve('uploads'), { recursive: true });

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.diskStorage({
    destination: path.resolve('uploads'),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) || '.jpg';
      cb(null, `vehicle-${req.params.id}-${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new AppError(400, 'Formato inválido. Apenas jpeg, png ou webp são permitidos.'));
    }
    cb(null, true);
  },
});

const router = Router();

router.get('/', vehiclesController.listVehicles);
router.get('/:id', optionalAuth, vehiclesController.getVehicle);
router.post('/', requireAuth, requireAdmin, vehiclesController.createVehicle);
router.put('/:id', requireAuth, requireAdmin, vehiclesController.updateVehicle);
router.delete('/:id', requireAuth, requireAdmin, vehiclesController.deleteVehicle);
router.post('/:id/photo', requireAuth, requireAdmin, upload.single('photo'), vehiclesController.uploadPhoto);

// Criar aluguer para um veículo
router.post('/:id/rentals', requireAuth, rentalsController.createRental);

export default router;