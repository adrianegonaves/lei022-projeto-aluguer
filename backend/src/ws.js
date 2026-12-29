import { WebSocketServer } from 'ws';

let wss;
const subscribers = new Set();

export function initWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket) => {
    socket.send(JSON.stringify({
      type: 'server:welcome',
      msg: 'Ligado ao canal da frota.',
    }));

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'fleet:subscribe') {
          subscribers.add(socket);
        }
      } catch {
        // Ignora mensagens malformadas
      }
    });

    socket.on('close', () => {
      subscribers.delete(socket);
    });
  });
}

export function broadcastFleetUpdate(vehicleId, status) {
  const payload = JSON.stringify({
    type: 'fleet:updated',
    vehicleId,
    status,
    at: new Date().toISOString(),
  });

  for (const client of subscribers) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}