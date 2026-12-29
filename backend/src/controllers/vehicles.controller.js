import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/problem.js';
import { parseId, serializeVehicle } from '../utils/serializers.js';
import { parsePagination, buildPage } from '../utils/pagination.js';

const CATEGORIES = ['ECONOMY', 'COMPACT', 'SUV', 'VAN'];
const STATUSES = ['AVAILABLE', 'RENTED', 'MAINTENANCE'];

const vehicleSchema = z.object({
  brand: z.string().trim().min(1),
  model: z.string().trim().min(1),
  plate: z.string().trim().min(1),
  year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
  category: z.enum(CATEGORIES),
  dailyRate: z.number().positive(),
  status: z.enum(STATUSES).optional(),
}).strict();

export async function listVehicles(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.query.brand) where.brand = { contains: String(req.query.brand), mode: 'insensitive' };
    if (req.query.model) where.model = { contains: String(req.query.model), mode: 'insensitive' };
    if (req.query.category && CATEGORIES.includes(req.query.category)) where.category = req.query.category;
    if (req.query.status && STATUSES.includes(req.query.status)) where.status = req.query.status;

    const [total, items] = await Promise.all([
      prisma.vehicle.count({ where }),
      prisma.vehicle.findMany({ where, skip, take: limit, orderBy: { id: 'asc' } }),
    ]);

    res.json(buildPage(items.map(serializeVehicle), total, page, limit));
  } catch (err) {
    next(err);
  }
}

export async function getVehicle(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const include = req.user
      ? {
          rentals: {
            where: req.user.role === 'ADMIN' ? undefined : { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
          },
        }
      : undefined;

    const vehicle = await prisma.vehicle.findUnique({ where: { id }, include });
    if (!vehicle) throw new AppError(404, 'Veículo não encontrado.');

    res.json(serializeVehicle(vehicle));
  } catch (err) {
    next(err);
  }
}

export async function createVehicle(req, res, next) {
  try {
    const data = vehicleSchema.parse(req.body);
    const vehicle = await prisma.vehicle.create({
      data: { ...data, status: data.status ?? 'AVAILABLE' },
    });
    res.status(201).json(serializeVehicle(vehicle));
  } catch (err) {
    next(err);
  }
}

export async function updateVehicle(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const data = vehicleSchema.parse(req.body);

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Veículo não encontrado.');

    const updated = await prisma.vehicle.update({ where: { id }, data });
    res.json(serializeVehicle(updated));
  } catch (err) {
    next(err);
  }
}

export async function deleteVehicle(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.vehicle.findUnique({
      where: { id },
      include: { _count: { select: { rentals: true } } },
    });

    if (!existing) throw new AppError(404, 'Veículo não encontrado.');
    if (existing._count.rentals > 0) {
      throw new AppError(409, 'Não é possível apagar um veículo com histórico de alugueres.');
    }

    await prisma.vehicle.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function uploadPhoto(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!req.file) throw new AppError(400, 'Ficheiro de imagem (campo "photo") obrigatório.');

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Veículo não encontrado.');

    const photoUrl = `/uploads/${req.file.filename}`;
    const updated = await prisma.vehicle.update({ where: { id }, data: { photoUrl } });

    res.json(serializeVehicle(updated));
  } catch (err) {
    next(err);
  }
}