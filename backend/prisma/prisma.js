import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = [
    { email: 'admin@rentacar.pt', password: 'Admin123!', role: 'ADMIN' },
    { email: 'adriane@rentacar.pt', password: 'UserA123!', role: 'USER' },
    { email: 'bruno@rentacar.pt', password: 'UserB123!', role: 'USER' },
  ];

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { email: u.email, passwordHash, role: u.role },
    });
  }

  const vehicles = [
    { brand: 'Toyota', model: 'Yaris', plate: 'AA-00-BB', year: 2022, category: 'ECONOMY', dailyRate: 35.5 },
    { brand: 'Volkswagen', model: 'Golf', plate: 'CC-11-DD', year: 2023, category: 'COMPACT', dailyRate: 49.0 },
    { brand: 'Nissan', model: 'Qashqai', plate: 'EE-22-FF', year: 2024, category: 'SUV', dailyRate: 68.0 },
  ];

  for (const v of vehicles) {
    await prisma.vehicle.upsert({
      where: { plate: v.plate },
      update: {},
      create: v,
    });
  }

  console.log('Seed concluído com sucesso.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());