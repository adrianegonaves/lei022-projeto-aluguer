import 'dotenv/config';
import http from 'node:http';
import app from './app.js';
import { initWebSocket } from './ws.js';

const PORT = Number(process.env.PORT) || 3000;
const server = http.createServer(app);

initWebSocket(server);

server.listen(PORT, () => {
  console.log(`API REST:  http://localhost:${PORT}/api`);
  console.log(`Swagger:   http://localhost:${PORT}/docs`);
  console.log(`WebSocket: ws://localhost:${PORT}/ws`);
  console.log(`GraphQL:   http://localhost:${PORT}/graphql`);
});