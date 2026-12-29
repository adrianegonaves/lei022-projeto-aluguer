import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/problem.js';
import { parseId, serializeRental } from '../utils/serializers.js';
import { parsePagination, buildPage } from '../utils/pagination.js';
import { broadcastFleetUpdate } from '../ws.js';

const RENTAL_STATUSES = ['ACTIVE', 'COMPLETED'];

const createRentalSchema = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
}).strict();

export async function createRental(req, res, next) {
  try {
    const vehicleId = parseId(req.params.id);
    const { startDate, endDate } = createRentalSchema.parse(req.body);

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end <= start) {
      throw new AppError(400, 'A data de fim deve ser posterior à data de início.');
    }

    const rental = await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId } });
      if (!vehicle) throw new AppError(404, 'Veículo não encontrado.');
      if (vehicle.status !== 'AVAILABLE') {
        throw new AppError(409, 'Este veículo não está disponível para aluguer.');
      }

      const activeRental = await tx.rental.findFirst({
        where: { vehicleId, status: 'ACTIVE' },
      });
      if (activeRental) {
        throw new AppError(409, 'Este veículo já tem um aluguer ativo.');
      }

      const days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      const totalPrice = Number((days * Number(vehicle.dailyRate)).toFixed(2));

      const created = await tx.rental.create({
        data: {
          vehicleId,
          userId: req.user.id,
          startDate: start,
          endDate: end,
          totalPrice,
          status: 'ACTIVE',
        },
      });

      await tx.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'RENTED' },
      });

      await tx.outboxEvent.create({
        data: {
          type: 'RENTAL_CREATED',
          rentalId: created.id,
          status: 'PENDING',
        },
      });

      return created;
    });

    broadcastFleetUpdate(vehicleId, 'RENTED');
    res.status(201).json(serializeRental(rental));
  } catch (err) {
    next(err);
  }
}

export async function listRentals(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.user.role !== 'ADMIN') where.userId = req.user.id;
    if (req.query.status && RENTAL_STATUSES.includes(req.query.status)) {
      where.status = req.query.status;
    }

    const [total, items] = await Promise.all([
      prisma.rental.count({ where }),
      prisma.rental.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
    ]);

    res.json(buildPage(items.map(serializeRental), total, page, limit));
  } catch (err) {
    next(err);
  }
}

export async function getRental(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const rental = await prisma.rental.findUnique({ where: { id } });

    if (!rental || (req.user.role !== 'ADMIN' && rental.userId !== req.user.id)) {
      throw new AppError(404, 'Aluguer não encontrado.');
    }

    res.json(serializeRental(rental));
  } catch (err) {
    next(err);
  }
}

export async function returnRental(req, res, next) {
  try {
    const id = parseId(req.params.id);

    const { updatedRental, newVehicleStatus } = await prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({
        where: { id },
        include: { vehicle: true },
      });

      if (!rental) throw new AppError(404, 'Aluguer não encontrado.');
      if (req.user.role !== 'ADMIN' && rental.userId !== req.user.id) {
        throw new AppError(403, 'Sem permissão para devolver este aluguer.');
      }
      if (rental.status === 'COMPLETED') {
        throw new AppError(409, 'Este aluguer já foi devolvido.');
      }

      const completed = await tx.rental.update({
        where: { id },
        data: { status: 'COMPLETED', returnedAt: new Date() },
      });

      let statusAfter = rental.vehicle.status;
      if (rental.vehicle.status !== 'MAINTENANCE') {
        statusAfter = 'AVAILABLE';
        await tx.vehicle.update({
          where: { id: rental.vehicleId },
          data: { status: 'AVAILABLE' },
        });
      }

      await tx.outboxEvent.create({
        data: {
          type: 'RENTAL_RETURNED',
          rentalId: rental.id,
          status: 'PENDING',
        },
      });

      return { updatedRental: completed, newVehicleStatus: statusAfter };
    });

    broadcastFleetUpdate(updatedRental.vehicleId, newVehicleStatus);
    res.json(serializeRental(updatedRental));
  } catch (err) {
    next(err);
  }
}