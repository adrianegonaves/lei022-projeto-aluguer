import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import { createHandler } from 'graphql-http/lib/use/express';
import { errorHandler } from './middleware/errorHandler.js';
import { sendProblem } from './utils/problem.js';
import authRoutes from './routes/auth.routes.js';
import vehicleRoutes from './routes/vehicles.routes.js';
import rentalRoutes from './routes/rentals.routes.js';
import eventRoutes from './routes/events.routes.js';
import {
  graphqlSchema,
  graphqlRoot,
  getUserFromAuthHeader,
} from './graphql/schema.js';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.use('/api', rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  handler: (req, res) => sendProblem(res, 429, 'Demasiados pedidos. Tenta novamente em breve.'),
}));

app.use('/uploads', express.static(path.resolve('uploads')));

const openapiPath = path.resolve('openapi.yaml');
if (fs.existsSync(openapiPath)) {
  const openapiDoc = YAML.parse(fs.readFileSync(openapiPath, 'utf8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc));
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/rentals', rentalRoutes);
app.use('/api/events', eventRoutes);

app.all(
  '/graphql',
  createHandler({
    schema: graphqlSchema,
    rootValue: graphqlRoot,
    context: (req) => ({
      user: getUserFromAuthHeader(req.headers.authorization),
    }),
  }),
);

app.use((req, res) => sendProblem(res, 404, `Rota não encontrada: ${req.method} ${req.originalUrl}`));
app.use(errorHandler);

export default app;