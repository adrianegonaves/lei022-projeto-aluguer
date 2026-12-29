import { AppError } from './problem.js';

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'ID inválido.');
  }
  return id;
}

export function serializeUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function serializeRental(rental) {
  return {
    id: rental.id,
    vehicleId: rental.vehicleId,
    userId: rental.userId,
    startDate: rental.startDate,
    endDate: rental.endDate,
    returnedAt: rental.returnedAt,
    totalPrice: Number(rental.totalPrice),
    status: rental.status,
    createdAt: rental.createdAt,
  };
}

const BASE_URL = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}`;

export function serializeVehicle(vehicle) {
  const photoUrl =
    vehicle.photoUrl && vehicle.photoUrl.startsWith('/')
      ? `${BASE_URL}${vehicle.photoUrl}`
      : vehicle.photoUrl;

  const base = {
    id: vehicle.id,
    brand: vehicle.brand,
    model: vehicle.model,
    plate: vehicle.plate,
    year: vehicle.year,
    category: vehicle.category,
    dailyRate: Number(vehicle.dailyRate),
    status: vehicle.status,
    photoUrl,
    createdAt: vehicle.createdAt,
  };

  if (vehicle.rentals) {
    base.rentals = vehicle.rentals.map(serializeRental);
  }

  return base;
}