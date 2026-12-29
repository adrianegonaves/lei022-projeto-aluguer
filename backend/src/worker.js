import 'dotenv/config';
import { prisma } from './config/prisma.js';

async function processPendingEvents() {
  const pending = await prisma.outboxEvent.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  for (const event of pending) {
    await prisma.outboxEvent.update({
      where: { id: event.id },
      data: { status: 'PROCESSED', processedAt: new Date() },
    });
    console.log(`[Worker] Evento #${event.id} (${event.type}, rental ${event.rentalId}) marcado como PROCESSED.`);
  }
}

console.log('Worker iniciado. A aguardar eventos Outbox...');
processPendingEvents().catch(console.error);
setInterval(() => processPendingEvents().catch(console.error), 3000);