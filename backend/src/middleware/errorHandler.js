import { ZodError } from 'zod';
import { AppError, sendProblem } from '../utils/problem.js';

export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return sendProblem(res, err.status, err.detail, err.title);
  }

  if (err instanceof ZodError) {
    const detail = err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
    return sendProblem(res, 400, detail);
  }

  if (err?.code === 'P2002') {
    return sendProblem(res, 409, 'Já existe um registo com esse valor único.');
  }

  if (err?.code === 'P2025') {
    return sendProblem(res, 404, 'Recurso não encontrado.');
  }

  if (err?.name === 'MulterError') {
    return sendProblem(res, 400, err.message);
  }

  console.error(err);
  return sendProblem(res, 500, 'Erro interno do servidor.');
}