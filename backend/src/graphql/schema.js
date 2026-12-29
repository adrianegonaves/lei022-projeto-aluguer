import { buildSchema, GraphQLError } from 'graphql';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { serializeVehicle } from '../utils/serializers.js';
import { broadcastFleetUpdate } from '../ws.js';

export const graphqlSchema = buildSchema(`
  enum VehicleCategory {
    ECONOMY
    COMPACT
    SUV
    VAN
  }

  enum VehicleStatus {
    AVAILABLE
    RENTED
    MAINTENANCE
  }

  type Vehicle {
    id: Int!
    brand: String!
    model: String!
    plate: String!
    year: Int!
    category: VehicleCategory!
    dailyRate: Float!
    status: VehicleStatus!
    photoUrl: String
    createdAt: String!
  }

  type Query {
    vehicles(status: VehicleStatus, category: VehicleCategory): [Vehicle!]!
    vehicle(id: Int!): Vehicle
  }

  type Mutation {
    createVehicle(
      brand: String!
      model: String!
      plate: String!
      year: Int!
      category: VehicleCategory!
      dailyRate: Float!
    ): Vehicle!

    updateVehicleStatus(id: Int!, status: VehicleStatus!): Vehicle!
  }
`);

const createVehicleSchema = z.object({
  brand: z.string().trim().min(1),
  model: z.string().trim().min(1),
  plate: z.string().trim().min(1),
  year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
  category: z.enum(['ECONOMY', 'COMPACT', 'SUV', 'VAN']),
  dailyRate: z.number().positive(),
});

export function getUserFromAuthHeader(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    return { id: Number(payload.sub), role: payload.role };
  } catch {
    return null;
  }
}

function requireAdminGql(context) {
  if (!context.user) {
    throw new GraphQLError('Token de autenticação em falta ou inválido.', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  if (context.user.role !== 'ADMIN') {
    throw new GraphQLError('Acesso reservado a administradores.', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
}

function toGraphQLVehicle(vehicle) {
  const serialized = serializeVehicle(vehicle);
  return {
    ...serialized,
    createdAt:
      serialized.createdAt instanceof Date
        ? serialized.createdAt.toISOString()
        : serialized.createdAt,
  };
}

export const graphqlRoot = {
  // Queries públicas
  async vehicles({ status, category }) {
    const where = {};
    if (status) where.status = status;
    if (category) where.category = category;

    const items = await prisma.vehicle.findMany({
      where,
      orderBy: { id: 'asc' },
    });

    return items.map(toGraphQLVehicle);
  },

  async vehicle({ id }) {
    const item = await prisma.vehicle.findUnique({ where: { id } });
    return item ? toGraphQLVehicle(item) : null;
  },

  // Mutations ADMIN
  async createVehicle(args, context) {
    requireAdminGql(context);

    const parsed = createVehicleSchema.safeParse(args);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new GraphQLError(msg, { extensions: { code: 'BAD_USER_INPUT' } });
    }

    try {
      const created = await prisma.vehicle.create({
        data: { ...parsed.data, status: 'AVAILABLE' },
      });
      return toGraphQLVehicle(created);
    } catch (err) {
      if (err?.code === 'P2002') {
        throw new GraphQLError('Já existe um veículo com essa matrícula.', {
          extensions: { code: 'CONFLICT' },
        });
      }
      throw err;
    }
  },

  async updateVehicleStatus({ id, status }, context) {
    requireAdminGql(context);

    try {
      const updated = await prisma.vehicle.update({
        where: { id },
        data: { status },
      });
      broadcastFleetUpdate(updated.id, updated.status);
      return toGraphQLVehicle(updated);
    } catch (err) {
      if (err?.code === 'P2025') {
        throw new GraphQLError('Veículo não encontrado.', {
          extensions: { code: 'NOT_FOUND' },
        });
      }
      throw err;
    }
  },
};